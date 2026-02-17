const AuditLog = require('../models/AuditLog');

function auditAction(action, resourceType, { severity = 'info', extractResourceId, extractDetails } = {}) {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res);

    res.json = function (body) {
      const statusCode = res.statusCode;

      // Only audit successful operations
      if (statusCode >= 200 && statusCode < 300) {
        const resourceId = extractResourceId
          ? extractResourceId(req, body)
          : req.params.id || body?.id || null;

        const details = extractDetails
          ? extractDetails(req, body)
          : { method: req.method, path: req.originalUrl };

        AuditLog.create({
          userId: req.userId || null,
          action,
          resourceType,
          resourceId,
          details,
          ipAddress: req.ip,
          userAgent: req.get('user-agent'),
          severity,
        }).catch((err) => {
          console.error('Audit log error:', err.message);
        });
      }

      return originalJson(body);
    };

    next();
  };
}

function auditAuth(action) {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res);

    res.json = function (body) {
      const statusCode = res.statusCode;
      const severity = statusCode >= 400 ? 'warning' : 'info';

      AuditLog.create({
        userId: body?.user?.id || null,
        action,
        resourceType: 'auth',
        details: {
          email: req.body.email,
          success: statusCode < 400,
          statusCode,
        },
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        severity,
      }).catch((err) => {
        console.error('Audit log error:', err.message);
      });

      return originalJson(body);
    };

    next();
  };
}

module.exports = { auditAction, auditAuth };
