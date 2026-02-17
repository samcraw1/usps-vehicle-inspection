const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const { authenticate } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');
const { validate, rules } = require('../middleware/validation');

// GET /api/notifications - Get user's notifications
router.get('/', authenticate, rules.pagination, validate, async (req, res, next) => {
  try {
    const { page, limit, channel, status, unreadOnly } = req.query;
    const result = await Notification.findByUser(req.userId, {
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 20,
      channel,
      status,
      unreadOnly: unreadOnly === 'true',
    });

    const unreadCount = await Notification.getUnreadCount(req.userId);

    res.json({
      notifications: result.notifications,
      unreadCount,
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

// GET /api/notifications/unread-count
router.get('/unread-count', authenticate, async (req, res, next) => {
  try {
    const count = await Notification.getUnreadCount(req.userId);
    res.json({ unreadCount: count });
  } catch (err) {
    next(err);
  }
});

// PUT /api/notifications/:id/read
router.put('/:id/read', authenticate, rules.uuid, validate, async (req, res, next) => {
  try {
    await Notification.markRead(req.params.id, req.userId);
    res.json({ message: 'Notification marked as read' });
  } catch (err) {
    next(err);
  }
});

// PUT /api/notifications/read-all
router.put('/read-all', authenticate, async (req, res, next) => {
  try {
    await Notification.markAllRead(req.userId);
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
});

// GET /api/notifications/preferences
router.get('/preferences', authenticate, async (req, res, next) => {
  try {
    const preferences = await Notification.getPreferences(req.userId);
    res.json({ preferences });
  } catch (err) {
    next(err);
  }
});

// PUT /api/notifications/preferences
router.put('/preferences', authenticate, rules.notificationPreference, validate, async (req, res, next) => {
  try {
    const { notificationType, emailEnabled, pushEnabled, inAppEnabled } = req.body;
    await Notification.upsertPreference(req.userId, {
      notificationType,
      emailEnabled,
      pushEnabled,
      inAppEnabled,
    });

    const preferences = await Notification.getPreferences(req.userId);
    res.json({ preferences });
  } catch (err) {
    next(err);
  }
});

// POST /api/notifications/push-token
router.post('/push-token', authenticate, rules.pushToken, validate, async (req, res, next) => {
  try {
    const { token, platform, deviceId } = req.body;
    await Notification.registerPushToken(req.userId, { token, platform, deviceId });
    res.json({ message: 'Push token registered' });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/notifications/push-token
router.delete('/push-token', authenticate, async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ error: 'Token is required', code: 'TOKEN_REQUIRED' });
    }
    await Notification.deactivatePushToken(token);
    res.json({ message: 'Push token removed' });
  } catch (err) {
    next(err);
  }
});

// POST /api/notifications/send - Send notification (supervisor+)
router.post('/send', authenticate, requirePermission('notification:send'), async (req, res, next) => {
  try {
    const { userId, type, title, body, channel } = req.body;
    if (!userId || !title || !body) {
      return res.status(400).json({ error: 'userId, title, and body are required', code: 'VALIDATION_ERROR' });
    }

    const id = await Notification.create({
      userId,
      type: type || 'system_announcement',
      title,
      body,
      data: req.body.data,
      channel: channel || 'in_app',
    });

    if (channel === 'push' || channel === 'email') {
      const pushService = require('../services/push');
      const emailService = require('../services/email');
      const User = require('../models/User');
      const user = await User.findById(userId);

      if (channel === 'push' && user) {
        await pushService.sendPushNotification(userId, { title, body });
        await Notification.markSent(id);
      }
      if (channel === 'email' && user) {
        await emailService.sendEmail({ to: user.email, subject: title, html: `<p>${body}</p>` });
        await Notification.markSent(id);
      }
    }

    res.status(201).json({ message: 'Notification sent', id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
