const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { authenticate, generateTokens, verifyRefreshToken } = require('../middleware/auth');
const { validate, rules } = require('../middleware/validation');
const { authLimiter, passwordResetLimiter } = require('../middleware/rateLimiter');
const { auditAuth } = require('../middleware/audit');
const emailService = require('../services/email');
const AuditService = require('../services/audit');
const LegalAcceptance = require('../models/LegalAcceptance');
const config = require('../config');

// POST /api/auth/register
router.post('/register', authLimiter, rules.register, validate, auditAuth('register'), async (req, res, next) => {
  try {
    const { employeeId, email, password, firstName, lastName, role, district, facility, phone } = req.body;

    const existingEmail = await User.findByEmail(email);
    if (existingEmail) {
      return res.status(409).json({ error: 'Email already registered', code: 'EMAIL_EXISTS' });
    }

    const existingEmployee = await User.findByEmployeeId(employeeId);
    if (existingEmployee) {
      return res.status(409).json({ error: 'Employee ID already registered', code: 'EMPLOYEE_ID_EXISTS' });
    }

    const { id, emailVerificationToken } = await User.create({
      employeeId, email, password, firstName, lastName,
      role: role || 'driver', district, facility, phone,
    });

    const user = await User.findById(id);

    // Send welcome/verification email
    await emailService.sendWelcomeEmail(user, emailVerificationToken);

    await AuditService.logAuth(id, 'register', {
      email,
      success: true,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.status(201).json({
      message: 'Registration successful. Please check your email to verify your account.',
      user: User.sanitize(user),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', authLimiter, rules.login, validate, auditAuth('login'), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findByEmail(email);

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials', code: 'INVALID_CREDENTIALS' });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: 'Account deactivated', code: 'ACCOUNT_DEACTIVATED' });
    }

    if (user.is_locked && user.locked_until && new Date(user.locked_until) > new Date()) {
      return res.status(403).json({ error: 'Account temporarily locked', code: 'ACCOUNT_LOCKED' });
    }

    const validPassword = await User.verifyPassword(user, password);
    if (!validPassword) {
      const result = await User.recordFailedLogin(user.id);

      if (result.locked) {
        await emailService.sendEmail({
          to: user.email,
          ...require('../templates/email').accountLocked({ user }),
        });
      }

      await AuditService.logAuth(user.id, 'login_failed', {
        email,
        success: false,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      return res.status(401).json({ error: 'Invalid credentials', code: 'INVALID_CREDENTIALS' });
    }

    await User.clearFailedLogins(user.id);

    const tokens = generateTokens(user);
    await User.update(user.id, { refresh_token: tokens.refreshToken });

    // Check for pending legal acceptances
    let pendingLegal = [];
    if (config.compliance.requireLegalAcceptance) {
      pendingLegal = await LegalAcceptance.getPendingAcceptances(user.id);
    }

    await AuditService.logAuth(user.id, 'login', {
      email,
      success: true,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({
      user: User.sanitize(user),
      tokens,
      pendingLegalAcceptances: pendingLegal,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/refresh
router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required', code: 'REFRESH_TOKEN_REQUIRED' });
    }

    const decoded = verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded.sub);

    if (!user || !user.is_active || user.refresh_token !== refreshToken) {
      return res.status(401).json({ error: 'Invalid refresh token', code: 'INVALID_REFRESH_TOKEN' });
    }

    const tokens = generateTokens(user);
    await User.update(user.id, { refresh_token: tokens.refreshToken });

    res.json({ tokens });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Refresh token expired', code: 'REFRESH_TOKEN_EXPIRED' });
    }
    next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', authenticate, async (req, res, next) => {
  try {
    await User.update(req.userId, { refresh_token: null });

    await AuditService.logAuth(req.userId, 'logout', {
      email: req.user.email,
      success: true,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', passwordResetLimiter, async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required', code: 'EMAIL_REQUIRED' });
    }

    const user = await User.findByEmail(email);

    // Always return success to prevent email enumeration
    if (user && user.is_active) {
      const token = await User.setPasswordResetToken(user.id);
      await emailService.sendPasswordResetEmail(user, token);

      await AuditService.logAuth(user.id, 'password_reset_request', {
        email,
        success: true,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
    }

    res.json({ message: 'If the email exists, a password reset link has been sent.' });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', passwordResetLimiter, rules.passwordReset, validate, async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const user = await User.resetPassword(token, password);

    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired reset token', code: 'INVALID_RESET_TOKEN' });
    }

    await AuditService.logAuth(user.id, 'password_reset_complete', {
      email: user.email,
      success: true,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({ message: 'Password reset successful. Please log in with your new password.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/verify-email
router.get('/verify-email', async (req, res, next) => {
  try {
    const { token } = req.query;
    if (!token) {
      return res.status(400).json({ error: 'Verification token required', code: 'TOKEN_REQUIRED' });
    }

    const db = require('../config/database');
    const user = await db('users')
      .where({ email_verification_token: token })
      .where('email_verification_expires', '>', new Date().toISOString())
      .first();

    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired verification token', code: 'INVALID_VERIFICATION_TOKEN' });
    }

    await User.update(user.id, {
      email_verified: true,
      email_verification_token: null,
      email_verification_expires: null,
    });

    await AuditService.logAuth(user.id, 'email_verified', {
      email: user.email,
      success: true,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({ message: 'Email verified successfully.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  res.json({ user: req.user });
});

// PUT /api/auth/change-password
router.put('/change-password', authenticate, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new passwords required', code: 'PASSWORDS_REQUIRED' });
    }

    if (newPassword.length < 12) {
      return res.status(400).json({ error: 'Password must be at least 12 characters', code: 'PASSWORD_TOO_SHORT' });
    }

    const user = await User.findById(req.userId);
    const valid = await User.verifyPassword(user, currentPassword);

    if (!valid) {
      return res.status(401).json({ error: 'Current password is incorrect', code: 'INVALID_PASSWORD' });
    }

    const bcrypt = require('bcryptjs');
    const passwordHash = await bcrypt.hash(newPassword, config.security.bcryptRounds);
    await User.update(req.userId, {
      password_hash: passwordHash,
      password_changed_at: new Date().toISOString(),
      refresh_token: null,
    });

    const tokens = generateTokens(user);
    await User.update(user.id, { refresh_token: tokens.refreshToken });

    await AuditService.logAuth(req.userId, 'password_changed', {
      email: user.email,
      success: true,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({ message: 'Password changed successfully', tokens });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
