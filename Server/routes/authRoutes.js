const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const sendEmail = require("../utils/sendEmail");
const { sendSMS, normalizeIndianPhone } = require("../utils/sendSMS");
const otpManager = require("../utils/otpManager");

const {
  registerUser,
  loginUser,
} = require("../controllers/authController");

const router = express.Router();

const { authLimiter, passwordRecoveryLimiter } = require("../middleware/rateLimiter");

// Backward-compatibility legacy in-memory map
const otpStore = new Map();

// REGISTER
router.post("/register", authLimiter, registerUser);

// LOGIN
router.post("/login", authLimiter, loginUser);


// SEND REGISTER OTP (Rate-limited, supports Email & Indian Phone)
router.post("/send-register-otp", authLimiter, async (req, res) => {
  try {
    const rawInput = (req.body.phone || req.body.email || req.body.identifier || "").trim();

    if (!rawInput) {
      return res.status(400).json({
        message: "Email address or 10-digit mobile number is required.",
      });
    }

    const isEmail = rawInput.includes("@");

    // ==========================================
    // 1. EMAIL REGISTRATION OTP FLOW
    // ==========================================
    if (isEmail) {
      const email = rawInput.toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({
          message: "Please enter a valid email address.",
        });
      }

      // Duplicate check in database
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({
          message: "An account with this email already exists.",
        });
      }

      // Cooldown & OTP Generation via Secure OTP Manager
      const otpGen = otpManager.generateAndStoreOtp({
        purpose: "registration",
        identifier: email,
        expiryMinutes: 10,
      });

      if (!otpGen.success) {
        return res.status(429).json({
          message: otpGen.error,
          remainingCooldown: otpGen.remainingCooldown,
        });
      }

      const otp = otpGen.otp;
      console.log(`[REGISTER EMAIL] OTP for ${email}: ${otp}`);

      try {
        const emailPromise = sendEmail({
          email,
          subject: "PrepMark - Verify your email",
          message: `
            <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 20px 16px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 16px;">
              <div style="background: white; border-radius: 12px; padding: 24px 16px; text-align: center;">
                <p style="color: #64748b; font-size: 14px; margin-bottom: 24px;">Your Registration OTP</p>
                <div style="background: #f1f5f9; border-radius: 8px; padding: 20px 8px; margin-bottom: 24px;">
                  <h1 style="color: #6E3FF3; font-size: 32px; letter-spacing: 4px; margin: 0;">${otp}</h1>
                </div>
                <p style="color: #94a3b8; font-size: 12px;">This code is valid for <strong>10 minutes</strong>. Do not share it with anyone.</p>
              </div>
            </div>
          `,
        });

        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("SMTP Connection or Send Timeout")), 15000)
        );

        const emailSuccess = await Promise.race([emailPromise, timeoutPromise]);
        if (!emailSuccess) throw new Error("Email service failed");

        return res.json({
          success: true,
          type: "email",
          message: "OTP sent to your email successfully.",
        });
      } catch (mailError) {
        console.error("Mail Send Failed or Timed Out:", mailError.message);
        return res.status(500).json({
          message: "Failed to send OTP email. Please ensure Brevo configuration is valid.",
        });
      }
    }

    // ==========================================
    // 2. PHONE REGISTRATION OTP FLOW (+91 Indian)
    // ==========================================
    const phoneVal = normalizeIndianPhone(rawInput);
    if (!phoneVal.isValid) {
      return res.status(400).json({
        message: phoneVal.error,
      });
    }

    const normalizedPhone = phoneVal.normalized;

    // Check for existing user with this phone or synthetic email
    const existingPhoneUser = await User.findOne({
      $or: [
        { phone: normalizedPhone },
        { email: `${normalizedPhone}@temp.prepmark.com` },
      ],
    });

    if (existingPhoneUser) {
      return res.status(400).json({
        message: "An account with this mobile number already exists.",
      });
    }

    // Cooldown & OTP Generation via Secure OTP Manager (5 minutes for phone)
    const otpGen = otpManager.generateAndStoreOtp({
      purpose: "registration",
      identifier: normalizedPhone,
      expiryMinutes: 5,
    });

    if (!otpGen.success) {
      return res.status(429).json({
        message: otpGen.error,
        remainingCooldown: otpGen.remainingCooldown,
      });
    }

    const otp = otpGen.otp;

    // Dispatch via SMS service (operates in Mock Mode unless ENABLE_SMS_DISPATCH=true and API key set)
    const smsResult = await sendSMS({
      phone: normalizedPhone,
      otp,
    });

    if (!smsResult.success) {
      return res.status(500).json({
        message: smsResult.error || "Failed to dispatch SMS OTP.",
      });
    }

    return res.json({
      success: true,
      type: "phone",
      phone: normalizedPhone,
      isMock: smsResult.isMock,
      message: smsResult.isMock
        ? `[Mock Mode] OTP sent to +91 ${normalizedPhone}`
        : `OTP sent successfully to +91 ${normalizedPhone}`,
      devOtp: process.env.NODE_ENV !== "production" ? otp : undefined,
    });

  } catch (error) {
    console.error("Send Register OTP Error:", error);
    res.status(500).json({
      message: "Failed to send OTP. Please try again.",
    });
  }
});

// FORGOT PASSWORD (SEND OTP)
router.post("/forgot-password", passwordRecoveryLimiter, async (req, res) => {
  try {
    const rawInput = (req.body.email || req.body.identifier || "").trim();

    if (!rawInput) {
      return res.status(400).json({ message: "Email is required." });
    }

    const user = await User.findOne({ email: rawInput.toLowerCase() });

    if (!user) {
      return res.status(404).json({
        message: "No account found with this email.",
      });
    }

    // Generate OTP via OTP Manager
    const otpGen = otpManager.generateAndStoreOtp({
      purpose: "password_reset",
      identifier: user.email.toLowerCase(),
      expiryMinutes: 10,
    });

    if (!otpGen.success) {
      return res.status(429).json({
        message: otpGen.error,
        remainingCooldown: otpGen.remainingCooldown,
      });
    }

    const otp = otpGen.otp;
    console.log(`[PASSWORD RESET] OTP for ${user.email}: ${otp}`);

    try {
      // Send OTP email with timeout protection
      const emailPromise = sendEmail({
        email: user.email,
        subject: "PrepMark - Password Reset OTP",
        message: `
          <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 20px 16px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 16px;">
            <div style="background: white; border-radius: 12px; padding: 24px 16px; text-align: center;">
              <div style="margin-bottom: 16px; display: flex; align-items: center; justify-content: center;">
                <img src="${req.protocol}://${req.get('host')}/uploads/logo.png" alt="PrepMark Logo" style="height: 36px; width: auto; vertical-align: middle;" />
              </div>
              <p style="color: #64748b; font-size: 14px; margin-bottom: 24px;">Password Reset Request</p>
              <div style="background: #f1f5f9; border-radius: 8px; padding: 20px 8px; margin-bottom: 24px;">
                <p style="color: #64748b; font-size: 12px; margin-bottom: 8px;">Your OTP Code</p>
                <h1 style="color: #6E3FF3; font-size: 32px; letter-spacing: 4px; margin: 0; white-space: nowrap; display: inline-block;">${otp}</h1>
              </div>
              <p style="color: #94a3b8; font-size: 12px;">This code is valid for <strong>10 minutes</strong>. Do not share it with anyone.</p>
            </div>
          </div>
        `
      });

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("SMTP Connection or Send Timeout")), 15000)
      );

      await Promise.race([emailPromise, timeoutPromise]);

      res.json({
        message: "OTP sent to your email.",
      });
    } catch (mailError) {
      console.warn("Mail Send Failed or Timed Out:", mailError.message);
      
      const isProduction = process.env.NODE_ENV === "production";
      if (isProduction) {
        otpManager.consumeOtp("password_reset", user.email.toLowerCase());
        return res.status(500).json({
          message: "We couldn't send the reset email right now. Please try again in a few minutes or contact support."
        });
      } else {
        return res.json({
          message: "OTP generated. (Development Mode: Check server terminal for OTP).",
          devOtp: otp,
        });
      }
    }

  } catch (error) {
    console.error("Forgot Password Error:", error);
    res.status(500).json({
      message: "Failed to send OTP. Please try again.",
    });
  }
});

// VERIFY OTP (Supports both Registration and Password Reset with attempt limits)
router.post("/verify-otp", passwordRecoveryLimiter, async (req, res) => {
  try {
    const rawInput = (req.body.phone || req.body.email || req.body.identifier || "").trim();
    const { otp, purpose } = req.body;

    if (!rawInput || !otp) {
      return res.status(400).json({
        message: "Identifier and 6-digit OTP code are required.",
      });
    }

    // Normalize identifier
    let normalizedId = rawInput.toLowerCase();
    if (!rawInput.includes("@")) {
      const phoneVal = normalizeIndianPhone(rawInput);
      if (phoneVal.isValid) {
        normalizedId = phoneVal.normalized;
      }
    }

    // Determine target purpose (defaults to registration, with fallback to password_reset)
    let targetPurpose = purpose || "registration";
    let verifyResult = otpManager.verifyOtp({
      purpose: targetPurpose,
      identifier: normalizedId,
      submittedOtp: otp,
    });

    // If no explicit purpose was specified and not found under registration, try password_reset
    if (!verifyResult.success && !purpose) {
      const fallbackResult = otpManager.verifyOtp({
        purpose: "password_reset",
        identifier: normalizedId,
        submittedOtp: otp,
      });
      if (fallbackResult.success) {
        verifyResult = fallbackResult;
      }
    }

    if (!verifyResult.success) {
      return res.status(400).json({
        message: verifyResult.error,
        remainingAttempts: verifyResult.remainingAttempts,
      });
    }

    // Issue tamper-proof short-lived verification token for registration
    let registrationToken = undefined;
    if (targetPurpose === "registration") {
      registrationToken = jwt.sign(
        { identifier: normalizedId, purpose: "registration" },
        process.env.JWT_SECRET || "prepmark_jwt_secret_dev",
        { expiresIn: "15m" }
      );
    }

    res.json({
      success: true,
      message: "OTP verified successfully.",
      registrationToken,
    });

  } catch (error) {
    console.error("Verify OTP Error:", error);
    res.status(500).json({
      message: "Something went wrong. Please try again.",
    });
  }
});

// RESET PASSWORD
router.post("/reset-password", passwordRecoveryLimiter, async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        message: "Email, OTP, and new password are required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Verify and consume OTP atomically
    const verifyResult = otpManager.verifyOtp({
      purpose: "password_reset",
      identifier: normalizedEmail,
      submittedOtp: otp,
      consumeImmediately: true,
    });

    if (!verifyResult.success) {
      return res.status(400).json({
        message: verifyResult.error,
      });
    }

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    // Hash the new password before saving
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    user.financialSessionVersion = (user.financialSessionVersion || 1) + 1;
    await user.save();

    res.json({
      success: true,
      message: "Password reset successful! You can now log in.",
    });

  } catch (error) {
    console.error("Reset Password Error:", error);
    res.status(500).json({
      message: "Something went wrong. Please try again.",
    });
  }
});

// PROTECT MIDDLEWARE
const { protect } = require("../middleware/authMiddleware");

// GET PROFILE
router.get("/profile", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const avatarUrl = user.avatar || user.profilePicture || "";
    res.json({
      success: true,
      user: {
        _id: user._id,
        id: user._id,
        fullName: user.fullName || user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        role: user.role,
        department: user.department,
        permissions: user.permissions,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender,
        location: user.location,
        bio: user.bio,
        avatar: avatarUrl,
        profilePicture: avatarUrl,
        createdAt: user.createdAt,
        notificationPreferences: user.notificationPreferences
      }
    });
  } catch (error) {
    console.error("Get Profile Error:", error);
    res.status(500).json({ message: "Failed to fetch profile." });
  }
});

// UPDATE PROFILE
const logAction = require("../utils/logger");

router.put("/profile", protect, async (req, res) => {
  try {
    const { fullName, phone, dateOfBirth, gender, location, bio, avatar, onboardingCompleted, onboardingData, notificationPreferences } = req.body;
    
    // req.user is set by the protect middleware
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const changedFields = [];
    if (fullName !== undefined && fullName !== user.fullName) {
      changedFields.push(`name: "${user.fullName}" -> "${fullName}"`);
      user.fullName = fullName;
    }
    if (phone !== undefined && phone !== user.phone) {
      changedFields.push(`phone: "${user.phone}" -> "${phone}"`);
      user.phone = phone;
    }
    if (dateOfBirth !== undefined && dateOfBirth !== user.dateOfBirth) user.dateOfBirth = dateOfBirth;
    if (gender !== undefined && gender !== user.gender) user.gender = gender;
    if (location !== undefined && location !== user.location) user.location = location;
    if (bio !== undefined && bio !== user.bio) user.bio = bio;
    if (onboardingCompleted !== undefined && onboardingCompleted !== user.onboardingCompleted) { user.onboardingCompleted = onboardingCompleted; changedFields.push('onboardingCompleted'); }
    if (onboardingData !== undefined) { user.onboardingData = onboardingData; changedFields.push('onboardingData'); }
    if (avatar !== undefined && avatar !== user.avatar) {
      changedFields.push("profile picture updated");
      user.avatar = avatar;
      user.profilePicture = avatar;
    }
    if (notificationPreferences !== undefined) {
      user.notificationPreferences = { ...user.notificationPreferences, ...notificationPreferences };
      changedFields.push('notification preferences');
    }

    const updatedUser = await user.save();

    if (changedFields.length > 0) {
      await logAction(
        "UPDATE_PROFILE", 
        updatedUser.fullName, 
        `Updated profile fields: ${changedFields.join(", ")}`, 
        "UserManagement", 
        req.ip
      );
    }
    
    const avatarResult = updatedUser.avatar || updatedUser.profilePicture || "";
    res.json({
      success: true,
      user: {
        _id: updatedUser._id,
        id: updatedUser._id,
        fullName: updatedUser.fullName,
        email: updatedUser.email,
        phone: updatedUser.phone,
        role: updatedUser.role,
        department: updatedUser.department,
        permissions: updatedUser.permissions,
        dateOfBirth: updatedUser.dateOfBirth,
        gender: updatedUser.gender,
        location: updatedUser.location,
        bio: updatedUser.bio,
        avatar: avatarResult,
        profilePicture: avatarResult,
        createdAt: updatedUser.createdAt,
        notificationPreferences: updatedUser.notificationPreferences,
      },
      _id: updatedUser._id,
      fullName: updatedUser.fullName,
      email: updatedUser.email,
      phone: updatedUser.phone,
      role: updatedUser.role,
      dateOfBirth: updatedUser.dateOfBirth,
      gender: updatedUser.gender,
      location: updatedUser.location,
      bio: updatedUser.bio,
      avatar: avatarResult,
      profilePicture: avatarResult,
      notificationPreferences: updatedUser.notificationPreferences,
    });
  } catch (error) {
    console.error("Update Profile Error:", error);
    res.status(500).json({ message: "Failed to update profile." });
  }
});

// CHANGE PASSWORD
router.put("/change-password", protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current and new passwords are required." });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Incorrect current password." });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.financialSessionVersion = (user.financialSessionVersion || 1) + 1;
    await user.save();

    await logAction(
      "CHANGE_PASSWORD", 
      user.fullName, 
      "Updated password successfully. Revoked active financial unlock sessions.", 
      "UserManagement", 
      req.ip
    );

    res.json({ message: "Password updated successfully!" });
  } catch (error) {
    console.error("Change Password Error:", error);
    res.status(500).json({ message: "Failed to change password." });
  }
});

// LOGOUT - Server-side session & financial session revocation
router.post("/logout", protect, async (req, res) => {
  try {
    if (req.user && req.user._id) {
      await User.findByIdAndUpdate(req.user._id, {
        $inc: { financialSessionVersion: 1 }
      });
      await logAction(
        "USER_LOGOUT",
        req.user.fullName || req.user.email,
        "User logged out. Revoked active financial unlock sessions.",
        "Auth",
        req.ip
      );
    }
    return res.json({ success: true, message: "Logged out successfully." });
  } catch (error) {
    console.error("Logout Error:", error);
    return res.status(500).json({ success: false, message: "Failed to logout." });
  }
});

module.exports = router;
