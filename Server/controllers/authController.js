const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const logAction = require("../utils/logger");
const { normalizeIndianPhone } = require("../utils/sendSMS");
const otpManager = require("../utils/otpManager");

// Register User
const registerUser = async (req, res) => {
  try {
    const {
      fullName,
      email,
      phone,
      password,
      district,
      state,
      role,
      adminSecretKey,
      gender,
      dateOfBirth,
    } = req.body;

    // Normalize phone and email
    let normalizedPhone = "";
    if (phone) {
      const phoneValidation = normalizeIndianPhone(phone);
      if (phoneValidation.isValid) {
        normalizedPhone = phoneValidation.normalized;
      } else {
        normalizedPhone = phone.trim();
      }
    }

    let finalEmail = (email || "").trim().toLowerCase();
    // If no email provided or placeholder, use collision-resistant synthetic email
    if (!finalEmail || !finalEmail.includes("@")) {
      if (normalizedPhone) {
        finalEmail = `${normalizedPhone}@temp.prepmark.com`;
      }
    }

    if (!finalEmail && !normalizedPhone) {
      return res.status(400).json({
        success: false,
        message: "Email or mobile number is required.",
      });
    }

    // Build duplicate account query
    const duplicateQuery = [];
    if (finalEmail) duplicateQuery.push({ email: finalEmail });
    if (normalizedPhone) {
      duplicateQuery.push({ phone: normalizedPhone });
      duplicateQuery.push({ email: `${normalizedPhone}@temp.prepmark.com` });
    }

    const userExists = await User.findOne({ $or: duplicateQuery });

    // Check existing user
    if (userExists) {
      if (userExists.isDeleted) {
        return res.status(400).json({
          success: false,
          message: "This account has been deleted. Please contact support to restore it.",
        });
      }
      return res.status(400).json({
        success: false,
        message: normalizedPhone && userExists.phone === normalizedPhone
          ? "An account with this mobile number already exists."
          : "User already exists with this email address.",
      });
    }

    // Verify OTP Authorization before account creation
    const { registrationToken } = req.body;
    let isAuthorized = false;

    // Check 1: In-memory OTP verified state
    if (normalizedPhone && otpManager.isVerified("registration", normalizedPhone)) {
      isAuthorized = true;
    } else if (finalEmail && otpManager.isVerified("registration", finalEmail)) {
      isAuthorized = true;
    }

    // Check 2: Signed registration verification token (stateless fallback)
    if (!isAuthorized && registrationToken) {
      try {
        const decoded = jwt.verify(registrationToken, process.env.JWT_SECRET || "prepmark_jwt_secret_dev");
        if (
          decoded &&
          decoded.purpose === "registration" &&
          (decoded.identifier === normalizedPhone || decoded.identifier === finalEmail)
        ) {
          isAuthorized = true;
        }
      } catch (_) {}
    }

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: "Account creation requires prior OTP verification. Please request and verify an OTP first.",
      });
    }

    // Determine Role: Only "admin" is allowed via registration, and only with a non-empty, strictly matched secret
    let finalRole = "user";
    if (role === "admin") {
      const serverSecret = process.env.ADMIN_SECRET_KEY ? process.env.ADMIN_SECRET_KEY.trim() : "";
      if (!serverSecret || !adminSecretKey || adminSecretKey !== serverSecret) {
        return res.status(400).json({
          success: false,
          message: "Invalid Admin Registration Key",
        });
      }
      finalRole = "admin";
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await User.create({
      fullName: fullName || (normalizedPhone ? `Student ${normalizedPhone.slice(-4)}` : "Student"),
      email: finalEmail,
      phone: normalizedPhone,
      password: hashedPassword,
      district,
      state,
      gender,
      dateOfBirth,
      role: finalRole,
    });

    // Invalidate OTP verification state upon successful account creation
    if (normalizedPhone) otpManager.consumeOtp("registration", normalizedPhone);
    if (finalEmail) otpManager.consumeOtp("registration", finalEmail);

    res.status(201).json({
      success: true,
      message: "Registration Successful",
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        district: user.district,
        state: user.state,
        role: user.role,
        onboardingCompleted: user.onboardingCompleted,
      },
    });
    await logAction("REGISTER_USER", user.fullName, `User registered account: ${user.email}`, "Auth", req.ip);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const loginUser = async (req, res) => {
  try {
    const rawIdentifier = (req.body.email || req.body.phone || req.body.identifier || "").trim();
    const { password } = req.body;

    if (!rawIdentifier || !password) {
      return res.status(400).json({
        success: false,
        message: "Email or phone number, and password are required.",
      });
    }

    // Build multi-channel login lookup (Email or Mobile Number)
    const lookupConditions = [];
    if (rawIdentifier.includes("@")) {
      lookupConditions.push({ email: rawIdentifier.toLowerCase() });
    } else {
      const phoneValidation = normalizeIndianPhone(rawIdentifier);
      if (phoneValidation.isValid) {
        lookupConditions.push({ phone: phoneValidation.normalized });
        lookupConditions.push({ email: `${phoneValidation.normalized}@temp.prepmark.com` });
      } else {
        lookupConditions.push({ phone: rawIdentifier });
        lookupConditions.push({ email: rawIdentifier.toLowerCase() });
      }
    }

    // Find user across email and phone
    const user = await User.findOne({ $or: lookupConditions });

    if (!user || user.isDeleted) {
      return res.status(400).json({
        success: false,
        message: "Invalid Email, Phone Number, or Password.",
      });
    }

    // Check password
    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Invalid Email, Phone Number, or Password.",
      });
    }

    // Generate JWT
    const token = jwt.sign(
      {
        id: user._id,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );

    // Calculate Permissions
    let userPermissions = [];
    if (user.role === "superadmin") {
      userPermissions = ["full_access"];
    } else if (user.role === "user") {
      userPermissions = ["student_dashboard", "my_exams", "practice_tests", "results", "leaderboard", "help_support"];
    } else if (user.role === "admin") {
      userPermissions = [...(user.permissions || [])];
      if (user.department) {
        const Department = require("../models/Department");
        const dept = await Department.findOne({ name: user.department });
        if (dept && dept.permissions) {
          userPermissions = [...new Set([...userPermissions, ...dept.permissions])];
        }
      }
    }

    // Success Response
    res.status(200).json({
      success: true,
      message: "Login Successful",
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        onboardingCompleted: user.onboardingCompleted,
        department: user.department,
        permissions: userPermissions,
        avatar: user.avatar,
      },
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
module.exports = {
  registerUser,
  loginUser,
};
