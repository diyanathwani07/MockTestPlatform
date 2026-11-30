const crypto = require("crypto");

/**
 * Secure OTP Manager
 * 
 * Features:
 * - Namespace separation: "registration" vs "password_reset"
 * - Cooldown enforcement (60 seconds between resend requests)
 * - Expiry management (5 minutes for phone, 10 minutes for email)
 * - Maximum failed attempt limiting (5 failed attempts maximum)
 * - SHA-256 cryptographic hashing before storage
 * - Secure consumption and lifecycle management
 */

// In-memory OTP registry: Map<key, OTPRecord>
// Key: `${purpose}:${identifier}`
const store = new Map();

/**
 * Hashes an OTP string using SHA-256
 */
function hashOtp(otp) {
  return crypto.createHash("sha256").update(String(otp).trim()).digest("hex");
}

/**
 * Formats standard storage key
 */
function makeKey(purpose, identifier) {
  return `${purpose}:${String(identifier).trim().toLowerCase()}`;
}

/**
 * Checks whether an identifier is currently in the 60s resend cooldown.
 * 
 * @param {string} purpose - "registration" | "password_reset"
 * @param {string} identifier - Normalized phone or email
 * @returns {{ inCooldown: boolean, remainingSeconds: number }}
 */
function checkCooldown(purpose, identifier) {
  const key = makeKey(purpose, identifier);
  const record = store.get(key);
  if (!record || !record.lastSentAt) {
    return { inCooldown: false, remainingSeconds: 0 };
  }

  const elapsed = Date.now() - record.lastSentAt;
  const cooldownPeriod = 60 * 1000; // 60 seconds
  if (elapsed < cooldownPeriod) {
    const remainingSeconds = Math.ceil((cooldownPeriod - elapsed) / 1000);
    return { inCooldown: true, remainingSeconds };
  }

  return { inCooldown: false, remainingSeconds: 0 };
}

/**
 * Generates and stores a new OTP for an identifier.
 * 
 * @param {Object} params
 * @param {string} params.purpose - "registration" | "password_reset"
 * @param {string} params.identifier - Normalized phone or email
 * @param {number} [params.expiryMinutes] - Expiry in minutes (default: 5 for phone, 10 for email)
 * @returns {{ success: boolean, otp?: string, error?: string, remainingCooldown?: number }}
 */
function generateAndStoreOtp({ purpose, identifier, expiryMinutes }) {
  const cooldown = checkCooldown(purpose, identifier);
  if (cooldown.inCooldown) {
    return {
      success: false,
      error: `Please wait ${cooldown.remainingSeconds}s before requesting a new OTP.`,
      remainingCooldown: cooldown.remainingSeconds
    };
  }

  const key = makeKey(purpose, identifier);
  const isPhone = !identifier.includes("@");
  const duration = (expiryMinutes || (isPhone ? 5 : 10)) * 60 * 1000;
  const expiresAt = Date.now() + duration;

  // Generate 6-digit numeric OTP
  const rawOtp = Math.floor(100000 + Math.random() * 900000).toString();
  const hashed = hashOtp(rawOtp);

  store.set(key, {
    hash: hashed,
    rawForDev: process.env.NODE_ENV !== "production" ? rawOtp : null,
    expiresAt,
    lastSentAt: Date.now(),
    attempts: 0,
    maxAttempts: 5,
    verified: false,
    purpose,
    identifier: String(identifier).trim().toLowerCase()
  });

  return {
    success: true,
    otp: rawOtp,
    expiresAt,
    expiryMinutes: duration / 60000
  };
}

/**
 * Verifies an OTP against the stored record.
 * 
 * @param {Object} params
 * @param {string} params.purpose - "registration" | "password_reset"
 * @param {string} params.identifier - Normalized phone or email
 * @param {string} params.submittedOtp - The 6-digit OTP code entered by the user
 * @param {boolean} [params.consumeImmediately=false] - Whether to delete upon verification
 * @returns {{ success: boolean, error?: string, remainingAttempts?: number }}
 */
function verifyOtp({ purpose, identifier, submittedOtp, consumeImmediately = false }) {
  const key = makeKey(purpose, identifier);
  const record = store.get(key);

  if (!record) {
    return {
      success: false,
      error: "No active OTP request found for this account. Please request an OTP first."
    };
  }

  // 1. Check expiration
  if (Date.now() > record.expiresAt) {
    store.delete(key);
    return {
      success: false,
      error: "OTP has expired. Please request a new one."
    };
  }

  // 2. Check maximum attempts lock
  if (record.attempts >= record.maxAttempts) {
    store.delete(key);
    return {
      success: false,
      error: "Maximum verification attempts exceeded. Please request a new OTP."
    };
  }

  // 3. Validate match
  const submittedHash = hashOtp(submittedOtp);
  if (record.hash !== submittedHash) {
    record.attempts += 1;
    const remaining = record.maxAttempts - record.attempts;
    if (remaining <= 0) {
      store.delete(key);
      return {
        success: false,
        error: "Too many incorrect attempts. Please request a new OTP.",
        remainingAttempts: 0
      };
    }
    return {
      success: false,
      error: `Invalid OTP. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
      remainingAttempts: remaining
    };
  }

  // 4. Success: mark verified
  record.verified = true;

  if (consumeImmediately) {
    store.delete(key);
  }

  return {
    success: true
  };
}

/**
 * Checks whether an identifier was verified for a given purpose.
 */
function isVerified(purpose, identifier) {
  const key = makeKey(purpose, identifier);
  const record = store.get(key);
  return Boolean(record && record.verified && Date.now() <= record.expiresAt);
}

/**
 * Explicitly consumes/removes an OTP record after an action is completed (e.g. password reset).
 */
function consumeOtp(purpose, identifier) {
  const key = makeKey(purpose, identifier);
  store.delete(key);
}

/**
 * Safe development helper to inspect the active OTP for testing without exposing it in production.
 */
function getDevMockOtp(purpose, identifier) {
  if (process.env.NODE_ENV === "production") return null;
  const key = makeKey(purpose, identifier);
  const record = store.get(key);
  return record ? record.rawForDev : null;
}

module.exports = {
  generateAndStoreOtp,
  verifyOtp,
  checkCooldown,
  isVerified,
  consumeOtp,
  getDevMockOtp
};
