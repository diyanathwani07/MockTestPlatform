/**
 * PrepMark SMS Utility for Indian Mobile Numbers (+91)
 * 
 * Supports:
 * - Safe phone number normalization for Indian standard (10 digits starting with 6-9)
 * - Safe Development / Mock Mode (no real SMS sent, zero cost, testable OTP)
 * - Production-ready Fast2SMS HTTP REST dispatch using Node.js native fetch (no extra SDK required)
 */

/**
 * Normalizes Indian phone numbers to 10 digits
 * Accepts: "+91 98765 43210", "+919876543210", "09876543210", "9876543210"
 * Returns: { isValid: boolean, normalized: string (10 digits), e164: string, error?: string }
 */
function normalizeIndianPhone(input) {
  if (!input || typeof input !== "string") {
    return { isValid: false, normalized: "", error: "Phone number is required." };
  }

  // Strip all non-digit characters
  let digits = input.replace(/\D/g, "");

  // If prefixed with 91 and total length is 12 (e.g. 919876543210)
  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    // If prefixed with 0 (e.g. 09876543210)
    digits = digits.slice(1);
  }

  // Must be exactly 10 digits and begin with 6, 7, 8, or 9
  if (digits.length !== 10) {
    return {
      isValid: false,
      normalized: digits,
      error: "Phone number must be exactly 10 digits."
    };
  }

  if (!/^[6-9]/.test(digits)) {
    return {
      isValid: false,
      normalized: digits,
      error: "Invalid Indian mobile number. Mobile numbers must start with 6, 7, 8, or 9."
    };
  }

  return {
    isValid: true,
    normalized: digits,
    e164: `+91${digits}`
  };
}

/**
 * Sends an OTP via SMS or mock simulation depending on environment configuration.
 * 
 * @param {Object} options
 * @param {string} options.phone - Recipient mobile number
 * @param {string} options.otp - 6-digit OTP code
 * @returns {Promise<{ success: boolean, isMock: boolean, normalizedPhone?: string, error?: string }>}
 */
async function sendSMS({ phone, otp }) {
  const validation = normalizeIndianPhone(phone);
  if (!validation.isValid) {
    return {
      success: false,
      isMock: false,
      error: validation.error
    };
  }

  const normalized = validation.normalized;
  const isEnabled = process.env.ENABLE_SMS_DISPATCH === "true";
  const apiKey = process.env.FAST2SMS_API_KEY ? process.env.FAST2SMS_API_KEY.trim() : "";

  // 1. MOCK MODE (Only permitted in non-production environments when SMS dispatch is not configured)
  if (!isEnabled || !apiKey) {
    const isProduction = process.env.NODE_ENV === "production";
    if (isProduction) {
      console.warn(`[SMS Service] Blocked mock dispatch in production (ENABLE_SMS_DISPATCH=${isEnabled}, API_KEY_SET=${Boolean(apiKey)})`);
      return {
        success: false,
        isMock: false,
        error: "SMS delivery service is currently unavailable. Please register with your email or contact support."
      };
    }

    // In development / testing environments, simulate mock dispatch
    console.log(`\n======================================================`);
    console.log(`[MOCK SMS] To: +91 ${normalized}`);
    console.log(`[MOCK SMS] OTP: ${otp}`);
    console.log(`[MOCK SMS] Message: Your PrepMark registration OTP is ${otp}. Valid for 5 minutes.`);
    console.log(`[MOCK SMS] (Development Mock Mode - No SMS billed or sent)`);
    console.log(`======================================================\n`);

    return {
      success: true,
      isMock: true,
      normalizedPhone: normalized,
      message: "Mock SMS OTP generated successfully."
    };
  }

  // 2. REAL SMS DISPATCH (Only runs when explicitly enabled with valid API key)
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

    const response = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      headers: {
        "authorization": apiKey,
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        route: "otp",
        variables_values: otp,
        numbers: normalized
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);
    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.return === false) {
      console.error("[SMS Service] Fast2SMS dispatch failed:", data.message || response.statusText);
      return {
        success: false,
        isMock: false,
        error: data.message || "Failed to send SMS OTP via carrier."
      };
    }

    console.log(`[SMS Service] Real SMS dispatched to +91 ${normalized}. Request ID: ${data.request_id || "ok"}`);
    return {
      success: true,
      isMock: false,
      normalizedPhone: normalized,
      message: "SMS sent successfully to mobile number."
    };
  } catch (err) {
    const errorMsg = err.name === "AbortError" ? "SMS gateway connection timed out." : err.message;
    console.error("[SMS Service] Exception during dispatch:", errorMsg);
    return {
      success: false,
      isMock: false,
      error: errorMsg
    };
  }
}

module.exports = {
  sendSMS,
  normalizeIndianPhone
};
