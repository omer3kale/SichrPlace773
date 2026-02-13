const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { sql, getPool } = require('../db.js');
const { parseEnumSafe } = require('../lib/validators.js');

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key-change-in-production';
const EMAIL_VERIFY_EXPIRY = '24h';
const LOGIN_EXPIRY = '7d';

// ============================================
// Validation helpers
// ============================================

function validateEmail(email) {
  // Basic email validation (RFC 5322 simplified)
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function validateUsername(username) {
  // 3-30 chars, alphanumeric + underscore only
  if (!username || typeof username !== 'string') return false;
  if (username.length < 3 || username.length > 30) return false;
  return /^[a-zA-Z0-9_]+$/.test(username);
}

function validatePassword(password) {
  // Min 8 chars, at least one number, at least one uppercase letter
  if (!password || typeof password !== 'string') return false;
  if (password.length < 8) return false;

  const hasNumber = /\d/.test(password);
  const hasUpperCase = /[A-Z]/.test(password);

  return hasNumber && hasUpperCase;
}

// ============================================
// POST /api/auth/register
// ============================================
router.post('/register', async (req, res) => {
  try {
    const { email, username, password, role } = req.body;

    // Validate input presence
    if (!email || !username || !password) {
      return res.status(400).json({
        error: 'Missing required fields',
        details: 'email, username, and password are required',
      });
    }

    // Validate email format
    if (!validateEmail(email)) {
      return res.status(400).json({
        error: 'Invalid email format',
      });
    }

    // Validate username
    if (!validateUsername(username)) {
      return res.status(400).json({
        error: 'Invalid username',
        details: 'Username must be 3-30 characters, alphanumeric + underscore only',
      });
    }

    // Validate password strength
    if (!validatePassword(password)) {
      return res.status(400).json({
        error: 'Password too weak',
        details: 'Password must be at least 8 characters with at least one number and one uppercase letter',
      });
    }

    // Validate and parse role
    const parsedRole = parseEnumSafe(role || 'tenant', ['tenant', 'landlord']);
    if (parsedRole === null && role !== undefined && role !== null) {
      return res.status(400).json({
        error: 'Invalid role',
        details: "Role must be 'tenant' or 'landlord'",
      });
    }
    const finalRole = parsedRole || 'tenant';

    // Get database pool
    const pool = await getPool();

    // Check for duplicate email
    const emailCheckResult = await pool
      .request()
      .input('email', sql.NVarChar(255), email)
      .query('SELECT id FROM [Users] WHERE email = @email');

    if (emailCheckResult.recordset.length > 0) {
      return res.status(409).json({
        error: 'Email already registered',
      });
    }

    // Check for duplicate username
    const usernameCheckResult = await pool
      .request()
      .input('username', sql.NVarChar(100), username)
      .query('SELECT id FROM [Users] WHERE username = @username');

    if (usernameCheckResult.recordset.length > 0) {
      return res.status(409).json({
        error: 'Username already taken',
      });
    }

    // Hash password with bcrypt (10 rounds)
    const passwordHash = await bcrypt.hash(password, 10);

    // Insert new user
    const insertResult = await pool
      .request()
      .input('email', sql.NVarChar(255), email)
      .input('username', sql.NVarChar(100), username)
      .input('password_hash', sql.NVarChar(255), passwordHash)
      .input('role', sql.NVarChar(20), finalRole)
      .query(
        `INSERT INTO [Users] (email, username, password_hash, role, email_verified)
         OUTPUT INSERTED.id
         VALUES (@email, @username, @password_hash, @role, 0)`
      );

    const userId = insertResult.recordset[0].id;

    // Create email verification token (24h expiry)
    const verificationToken = jwt.sign(
      { userId, type: 'email_verify' },
      JWT_SECRET,
      { expiresIn: EMAIL_VERIFY_EXPIRY }
    );

    // Send verification email (integration with email service)
    // For now, we'll skip this and assume it's called separately
    // await emailService.sendVerificationEmail(email, verificationToken);

    console.log(`✓ User registered: ${email} (ID: ${userId})`);
    console.log(`  Verification token: ${verificationToken}`);

    return res.status(201).json({
      message: 'User created successfully. Check your email to verify your account.',
      userId,
      verificationToken, // In production, remove this and only send via email
    });
  } catch (error) {
    console.error('❌ Registration error:', error.message);
    return res.status(500).json({
      error: 'Registration failed',
      details: error.message,
    });
  }
});

// ============================================
// GET /api/auth/verify?token=...
// ============================================
router.get('/verify', async (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({
        error: 'Missing verification token',
      });
    }

    // Verify JWT signature and expiry
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          error: 'Verification token expired',
        });
      }
      return res.status(401).json({
        error: 'Invalid verification token',
      });
    }

    // Check token type
    if (decoded.type !== 'email_verify') {
      return res.status(400).json({
        error: 'Invalid token type',
        details: 'This token is not for email verification',
      });
    }

    const userId = decoded.userId;

    // Get database pool
    const pool = await getPool();

    // Check if user exists
    const userCheck = await pool
      .request()
      .input('userId', sql.UniqueIdentifier, userId)
      .query('SELECT id, email, email_verified FROM [Users] WHERE id = @userId');

    if (userCheck.recordset.length === 0) {
      return res.status(404).json({
        error: 'User not found',
      });
    }

    const user = userCheck.recordset[0];

    // If already verified, return success (idempotent)
    if (user.email_verified) {
      console.log(`ℹ User already verified: ${user.email}`);
      return res.status(200).json({
        message: 'Email already verified',
      });
    }

    // Update email_verified to 1
    await pool
      .request()
      .input('userId', sql.UniqueIdentifier, userId)
      .query('UPDATE [Users] SET email_verified = 1 WHERE id = @userId');

    console.log(`✓ Email verified: ${user.email}`);

    return res.status(200).json({
      message: 'Email verified successfully. You can now log in.',
    });
  } catch (error) {
    console.error('❌ Email verification error:', error.message);
    return res.status(500).json({
      error: 'Verification failed',
      details: error.message,
    });
  }
});

// ============================================
// POST /api/auth/login
// ============================================
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: 'Missing required fields',
        details: 'email and password are required',
      });
    }

    // Get database pool
    const pool = await getPool();

    // Look up user by email
    const userResult = await pool
      .request()
      .input('email', sql.NVarChar(255), email)
      .query('SELECT id, username, password_hash, role, email_verified FROM [Users] WHERE email = @email');

    if (userResult.recordset.length === 0) {
      return res.status(401).json({
        error: 'Invalid credentials',
      });
    }

    const user = userResult.recordset[0];

    // Check if email is verified
    if (!user.email_verified) {
      return res.status(403).json({
        error: 'Email not verified',
        details: 'Please verify your email before logging in',
      });
    }

    // Compare password with bcrypt
    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({
        error: 'Invalid credentials',
      });
    }

    // Create JWT token (7 days expiry)
    const authToken = jwt.sign(
      { userId: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: LOGIN_EXPIRY }
    );

    // Set JWT in HTTP-only cookie
    res.cookie('auth_token', authToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
    });

    console.log(`✓ User logged in: ${email}`);

    return res.status(200).json({
      message: 'Login successful',
      user: {
        id: user.id,
        email,
        username: user.username,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('❌ Login error:', error.message);
    return res.status(500).json({
      error: 'Login failed',
      details: error.message,
    });
  }
});

// ============================================
// POST /api/auth/logout
// ============================================
router.post('/logout', (req, res) => {
  res.clearCookie('auth_token');
  return res.status(200).json({
    message: 'Logged out successfully',
  });
});

module.exports = router;
