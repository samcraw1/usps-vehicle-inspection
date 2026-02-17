const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');
const { validate, rules } = require('../middleware/validation');
const AuditService = require('../services/audit');

// GET /api/users - List all users (supervisor+)
router.get('/', authenticate, requirePermission('user:read_all'), rules.pagination, validate, async (req, res, next) => {
  try {
    const { page, limit, role, district, isActive } = req.query;
    const result = await User.findAll({
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 20,
      role,
      district,
      isActive: isActive !== undefined ? isActive === 'true' : undefined,
    });

    res.json({
      users: result.users.map(User.sanitize),
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        pages: Math.ceil(result.total / result.limit),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/users/:id - Get user by ID
router.get('/:id', authenticate, rules.uuid, validate, async (req, res, next) => {
  try {
    // Users can read their own profile, supervisors+ can read any
    if (req.params.id !== req.userId && !['supervisor', 'fleet_manager', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions', code: 'FORBIDDEN' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found', code: 'USER_NOT_FOUND' });
    }

    res.json({ user: User.sanitize(user) });
  } catch (err) {
    next(err);
  }
});

// PUT /api/users/:id - Update user
router.put('/:id', authenticate, rules.uuid, validate, async (req, res, next) => {
  try {
    const targetId = req.params.id;

    // Users can update their own basic info, fleet_managers+ can update others
    const isSelf = targetId === req.userId;
    if (!isSelf && !['fleet_manager', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions', code: 'FORBIDDEN' });
    }

    const user = await User.findById(targetId);
    if (!user) {
      return res.status(404).json({ error: 'User not found', code: 'USER_NOT_FOUND' });
    }

    const { firstName, lastName, phone, district, facility, role } = req.body;
    const updates = {};

    // Basic fields anyone can update on themselves
    if (firstName) updates.first_name = firstName;
    if (lastName) updates.last_name = lastName;
    if (phone !== undefined) updates.phone = phone;

    // Admin-only fields
    if (!isSelf && ['fleet_manager', 'admin'].includes(req.user.role)) {
      if (district !== undefined) updates.district = district;
      if (facility !== undefined) updates.facility = facility;
    }

    // Role changes are admin-only
    if (role && req.user.role === 'admin') {
      updates.role = role;
    }

    const previousState = User.sanitize(user);
    await User.update(targetId, updates);
    const updatedUser = await User.findById(targetId);

    await AuditService.logUserManagement(req.userId, 'update', {
      targetUserId: targetId,
      details: updates,
      previousState,
      newState: User.sanitize(updatedUser),
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({ user: User.sanitize(updatedUser) });
  } catch (err) {
    next(err);
  }
});

// POST /api/users/:id/deactivate - Deactivate user (admin only)
router.post('/:id/deactivate', authenticate, requirePermission('user:deactivate'), rules.uuid, validate, async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found', code: 'USER_NOT_FOUND' });
    }

    if (req.params.id === req.userId) {
      return res.status(400).json({ error: 'Cannot deactivate your own account', code: 'SELF_DEACTIVATION' });
    }

    await User.deactivate(req.params.id);

    await AuditService.logUserManagement(req.userId, 'deactivate', {
      targetUserId: req.params.id,
      details: { reason: req.body.reason },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({ message: 'User deactivated successfully' });
  } catch (err) {
    next(err);
  }
});

// POST /api/users/:id/reactivate - Reactivate user (admin only)
router.post('/:id/reactivate', authenticate, requirePermission('user:deactivate'), rules.uuid, validate, async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found', code: 'USER_NOT_FOUND' });
    }

    await User.update(req.params.id, { is_active: true });

    await AuditService.logUserManagement(req.userId, 'reactivate', {
      targetUserId: req.params.id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({ message: 'User reactivated successfully' });
  } catch (err) {
    next(err);
  }
});

// POST /api/users/:id/unlock - Unlock user account (admin/fleet_manager)
router.post('/:id/unlock', authenticate, requirePermission('user:update'), rules.uuid, validate, async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found', code: 'USER_NOT_FOUND' });
    }

    await User.update(req.params.id, {
      is_locked: false,
      locked_until: null,
      failed_login_attempts: 0,
    });

    await AuditService.logUserManagement(req.userId, 'unlock', {
      targetUserId: req.params.id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({ message: 'User account unlocked successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
