const ROLE_HIERARCHY = {
  admin: 4,
  fleet_manager: 3,
  supervisor: 2,
  driver: 1,
};

const PERMISSIONS = {
  // Inspection permissions
  'inspection:create': ['driver', 'supervisor', 'fleet_manager', 'admin'],
  'inspection:read_own': ['driver', 'supervisor', 'fleet_manager', 'admin'],
  'inspection:read_all': ['supervisor', 'fleet_manager', 'admin'],
  'inspection:update_own': ['driver', 'supervisor', 'fleet_manager', 'admin'],
  'inspection:review': ['supervisor', 'fleet_manager', 'admin'],
  'inspection:delete': ['admin'],
  'inspection:stats': ['supervisor', 'fleet_manager', 'admin'],

  // User management
  'user:read_own': ['driver', 'supervisor', 'fleet_manager', 'admin'],
  'user:read_all': ['supervisor', 'fleet_manager', 'admin'],
  'user:create': ['fleet_manager', 'admin'],
  'user:update': ['fleet_manager', 'admin'],
  'user:deactivate': ['admin'],
  'user:change_role': ['admin'],

  // Notifications
  'notification:read_own': ['driver', 'supervisor', 'fleet_manager', 'admin'],
  'notification:send': ['supervisor', 'fleet_manager', 'admin'],
  'notification:manage': ['admin'],

  // Compliance
  'compliance:read': ['supervisor', 'fleet_manager', 'admin'],
  'compliance:manage': ['admin'],
  'compliance:audit_read': ['fleet_manager', 'admin'],
  'compliance:legal_manage': ['admin'],

  // System
  'system:admin': ['admin'],
};

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required', code: 'AUTH_REQUIRED' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        code: 'FORBIDDEN',
        required: roles,
        current: req.user.role,
      });
    }

    next();
  };
}

function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required', code: 'AUTH_REQUIRED' });
    }

    const allowedRoles = PERMISSIONS[permission];
    if (!allowedRoles) {
      return res.status(500).json({ error: 'Unknown permission', code: 'INVALID_PERMISSION' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        code: 'FORBIDDEN',
        permission,
      });
    }

    next();
  };
}

function requireMinRole(minRole) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required', code: 'AUTH_REQUIRED' });
    }

    const userLevel = ROLE_HIERARCHY[req.user.role] || 0;
    const requiredLevel = ROLE_HIERARCHY[minRole] || 0;

    if (userLevel < requiredLevel) {
      return res.status(403).json({
        error: 'Insufficient role level',
        code: 'FORBIDDEN',
        requiredMinRole: minRole,
      });
    }

    next();
  };
}

module.exports = { requireRole, requirePermission, requireMinRole, PERMISSIONS, ROLE_HIERARCHY };
