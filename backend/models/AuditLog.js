const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

const TABLE = 'audit_logs';

const AuditLog = {
  async create({ userId, action, resourceType, resourceId, details, previousState, newState, ipAddress, userAgent, severity = 'info' }) {
    const id = uuidv4();
    await db(TABLE).insert({
      id,
      user_id: userId || null,
      action,
      resource_type: resourceType,
      resource_id: resourceId || null,
      details: details ? JSON.stringify(details) : null,
      previous_state: previousState ? JSON.stringify(previousState) : null,
      new_state: newState ? JSON.stringify(newState) : null,
      ip_address: ipAddress || null,
      user_agent: userAgent || null,
      severity,
    });
    return id;
  },

  async findAll({ page = 1, limit = 50, userId, action, resourceType, severity, startDate, endDate } = {}) {
    let query = db(TABLE);
    if (userId) query = query.where({ user_id: userId });
    if (action) query = query.where({ action });
    if (resourceType) query = query.where({ resource_type: resourceType });
    if (severity) query = query.where({ severity });
    if (startDate) query = query.where('created_at', '>=', startDate);
    if (endDate) query = query.where('created_at', '<=', endDate);

    const offset = (page - 1) * limit;
    const [logs, [{ count }]] = await Promise.all([
      query.clone().orderBy('created_at', 'desc').limit(limit).offset(offset),
      query.clone().count('* as count'),
    ]);

    return {
      logs: logs.map((log) => ({
        ...log,
        details: log.details ? JSON.parse(log.details) : null,
        previous_state: log.previous_state ? JSON.parse(log.previous_state) : null,
        new_state: log.new_state ? JSON.parse(log.new_state) : null,
      })),
      total: parseInt(count, 10),
      page,
      limit,
    };
  },

  async findByResource(resourceType, resourceId) {
    const logs = await db(TABLE)
      .where({ resource_type: resourceType, resource_id: resourceId })
      .orderBy('created_at', 'desc');

    return logs.map((log) => ({
      ...log,
      details: log.details ? JSON.parse(log.details) : null,
      previous_state: log.previous_state ? JSON.parse(log.previous_state) : null,
      new_state: log.new_state ? JSON.parse(log.new_state) : null,
    }));
  },

  async deleteOlderThan(date) {
    return db(TABLE).where('created_at', '<', date).del();
  },

  async getActivitySummary({ startDate, endDate, userId } = {}) {
    let query = db(TABLE).select('action').count('* as count');
    if (userId) query = query.where({ user_id: userId });
    if (startDate) query = query.where('created_at', '>=', startDate);
    if (endDate) query = query.where('created_at', '<=', endDate);

    const results = await query.groupBy('action').orderBy('count', 'desc');
    return results;
  },
};

module.exports = AuditLog;
