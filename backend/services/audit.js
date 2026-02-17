const AuditLog = require('../models/AuditLog');
const logger = require('./logger');

const AuditService = {
  async logAuth(userId, action, { email, success, ipAddress, userAgent }) {
    return AuditLog.create({
      userId,
      action: `auth.${action}`,
      resourceType: 'auth',
      details: { email, success },
      ipAddress,
      userAgent,
      severity: success ? 'info' : 'warning',
    });
  },

  async logInspection(userId, action, { inspectionId, details, previousState, newState }) {
    return AuditLog.create({
      userId,
      action: `inspection.${action}`,
      resourceType: 'inspection',
      resourceId: inspectionId,
      details,
      previousState,
      newState,
      severity: action === 'flagged_unsafe' ? 'critical' : 'info',
    });
  },

  async logUserManagement(adminId, action, { targetUserId, details, previousState, newState, ipAddress, userAgent }) {
    return AuditLog.create({
      userId: adminId,
      action: `user.${action}`,
      resourceType: 'user',
      resourceId: targetUserId,
      details,
      previousState,
      newState,
      ipAddress,
      userAgent,
      severity: ['deactivate', 'role_change', 'unlock'].includes(action) ? 'warning' : 'info',
    });
  },

  async logCompliance(userId, action, { resourceType, resourceId, details }) {
    return AuditLog.create({
      userId,
      action: `compliance.${action}`,
      resourceType: resourceType || 'compliance',
      resourceId,
      details,
      severity: action.includes('violation') ? 'critical' : 'info',
    });
  },

  async logLegalAcceptance(userId, { documentId, documentTitle, version, ipAddress, userAgent }) {
    return AuditLog.create({
      userId,
      action: 'legal.acceptance',
      resourceType: 'legal_document',
      resourceId: documentId,
      details: { documentTitle, version },
      ipAddress,
      userAgent,
      severity: 'info',
    });
  },

  async logDataRetention(userId, { resourceType, recordsDeleted, recordsArchived, retentionPolicy }) {
    return AuditLog.create({
      userId,
      action: 'compliance.data_retention',
      resourceType: 'data_retention',
      details: { resourceType, recordsDeleted, recordsArchived, retentionPolicy },
      severity: 'warning',
    });
  },

  async logSecurityEvent(action, { userId, details, ipAddress, userAgent }) {
    logger.warn('Security event', { action, userId, details, ipAddress });
    return AuditLog.create({
      userId,
      action: `security.${action}`,
      resourceType: 'security',
      details,
      ipAddress,
      userAgent,
      severity: 'critical',
    });
  },

  async getComplianceReport({ startDate, endDate }) {
    const [authEvents, inspectionEvents, securityEvents, legalEvents] = await Promise.all([
      AuditLog.findAll({ startDate, endDate, resourceType: 'auth' }),
      AuditLog.findAll({ startDate, endDate, resourceType: 'inspection' }),
      AuditLog.findAll({ startDate, endDate, severity: 'critical' }),
      AuditLog.findAll({ startDate, endDate, resourceType: 'legal_document' }),
    ]);

    return {
      period: { startDate, endDate },
      summary: {
        totalAuthEvents: authEvents.total,
        totalInspectionEvents: inspectionEvents.total,
        criticalSecurityEvents: securityEvents.total,
        legalAcceptances: legalEvents.total,
      },
      generatedAt: new Date().toISOString(),
    };
  },
};

module.exports = AuditService;
