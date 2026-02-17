const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

const Notification = {
  async create({ userId, type, title, body, data, channel }) {
    const id = uuidv4();
    await db('notifications').insert({
      id,
      user_id: userId,
      type,
      title,
      body,
      data: data ? JSON.stringify(data) : null,
      channel,
      status: 'pending',
    });
    return id;
  },

  async markSent(id) {
    return db('notifications').where({ id }).update({
      status: 'sent',
      sent_at: new Date().toISOString(),
    });
  },

  async markDelivered(id) {
    return db('notifications').where({ id }).update({ status: 'delivered' });
  },

  async markFailed(id, errorMessage) {
    const notification = await db('notifications').where({ id }).first();
    return db('notifications').where({ id }).update({
      status: 'failed',
      error_message: errorMessage,
      retry_count: (notification?.retry_count || 0) + 1,
    });
  },

  async markRead(id, userId) {
    return db('notifications').where({ id, user_id: userId }).update({
      status: 'read',
      read_at: new Date().toISOString(),
    });
  },

  async markAllRead(userId) {
    return db('notifications')
      .where({ user_id: userId })
      .whereNot({ status: 'read' })
      .update({ status: 'read', read_at: new Date().toISOString() });
  },

  async findByUser(userId, { page = 1, limit = 20, channel, status, unreadOnly } = {}) {
    let query = db('notifications').where({ user_id: userId });
    if (channel) query = query.where({ channel });
    if (status) query = query.where({ status });
    if (unreadOnly) query = query.whereNot({ status: 'read' });

    const offset = (page - 1) * limit;
    const [notifications, [{ count }]] = await Promise.all([
      query.clone().orderBy('created_at', 'desc').limit(limit).offset(offset),
      query.clone().count('* as count'),
    ]);

    return {
      notifications: notifications.map((n) => ({
        ...n,
        data: n.data ? JSON.parse(n.data) : null,
      })),
      total: parseInt(count, 10),
      page,
      limit,
    };
  },

  async getUnreadCount(userId) {
    const [{ count }] = await db('notifications')
      .where({ user_id: userId })
      .whereNot({ status: 'read' })
      .count('* as count');
    return parseInt(count, 10);
  },

  async getPendingForRetry(maxRetries = 3) {
    return db('notifications')
      .where({ status: 'failed' })
      .where('retry_count', '<', maxRetries)
      .orderBy('created_at', 'asc')
      .limit(100);
  },

  // Preferences
  async getPreferences(userId) {
    return db('notification_preferences').where({ user_id: userId });
  },

  async upsertPreference(userId, { notificationType, emailEnabled, pushEnabled, inAppEnabled }) {
    const existing = await db('notification_preferences')
      .where({ user_id: userId, notification_type: notificationType })
      .first();

    if (existing) {
      return db('notification_preferences')
        .where({ id: existing.id })
        .update({
          email_enabled: emailEnabled ?? existing.email_enabled,
          push_enabled: pushEnabled ?? existing.push_enabled,
          in_app_enabled: inAppEnabled ?? existing.in_app_enabled,
          updated_at: new Date().toISOString(),
        });
    }

    return db('notification_preferences').insert({
      id: uuidv4(),
      user_id: userId,
      notification_type: notificationType,
      email_enabled: emailEnabled ?? true,
      push_enabled: pushEnabled ?? true,
      in_app_enabled: inAppEnabled ?? true,
    });
  },

  // Push tokens
  async registerPushToken(userId, { token, platform, deviceId }) {
    const existing = await db('push_tokens').where({ user_id: userId, token }).first();
    if (existing) {
      return db('push_tokens').where({ id: existing.id }).update({
        is_active: true,
        updated_at: new Date().toISOString(),
      });
    }

    return db('push_tokens').insert({
      id: uuidv4(),
      user_id: userId,
      token,
      platform,
      device_id: deviceId || null,
    });
  },

  async deactivatePushToken(token) {
    return db('push_tokens').where({ token }).update({
      is_active: false,
      updated_at: new Date().toISOString(),
    });
  },

  async getActivePushTokens(userId) {
    return db('push_tokens').where({ user_id: userId, is_active: true });
  },
};

module.exports = Notification;
