const { validationResult, body, param, query } = require('express-validator');

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: errors.array().map((e) => ({
        field: e.path,
        message: e.msg,
        value: e.value,
      })),
    });
  }
  next();
}

const rules = {
  register: [
    body('employeeId').trim().notEmpty().withMessage('Employee ID is required'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password')
      .isLength({ min: 12 })
      .withMessage('Password must be at least 12 characters')
      .matches(/[A-Z]/)
      .withMessage('Password must contain an uppercase letter')
      .matches(/[a-z]/)
      .withMessage('Password must contain a lowercase letter')
      .matches(/[0-9]/)
      .withMessage('Password must contain a number')
      .matches(/[^A-Za-z0-9]/)
      .withMessage('Password must contain a special character'),
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('role').optional().isIn(['driver', 'supervisor', 'fleet_manager', 'admin']),
    body('district').optional().trim(),
    body('facility').optional().trim(),
    body('phone').optional().trim(),
  ],

  login: [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],

  passwordReset: [
    body('token').notEmpty().withMessage('Reset token is required'),
    body('password')
      .isLength({ min: 12 })
      .withMessage('Password must be at least 12 characters')
      .matches(/[A-Z]/)
      .withMessage('Password must contain an uppercase letter')
      .matches(/[a-z]/)
      .withMessage('Password must contain a lowercase letter')
      .matches(/[0-9]/)
      .withMessage('Password must contain a number')
      .matches(/[^A-Za-z0-9]/)
      .withMessage('Password must contain a special character'),
  ],

  createInspection: [
    body('vehicleId').trim().notEmpty().withMessage('Vehicle ID is required'),
    body('status').isIn(['PASS', 'ATTENTION', 'UNSAFE']).withMessage('Status must be PASS, ATTENTION, or UNSAFE'),
    body('issues').optional().isArray(),
    body('issues.*.issue').optional().trim().notEmpty(),
    body('issues.*.location').optional().trim(),
    body('issues.*.severity').optional().isIn(['LOW', 'MEDIUM', 'HIGH']),
    body('summary').optional().trim(),
    body('vehicleType').optional().trim(),
    body('licensePlate').optional().trim(),
    body('odometer').optional().trim(),
    body('routeNumber').optional().trim(),
  ],

  supervisorReview: [
    body('review').isIn(['approved', 'rejected']).withMessage('Review must be approved or rejected'),
    body('notes').optional().trim(),
  ],

  pagination: [
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  ],

  uuid: [
    param('id').isUUID(4).withMessage('Invalid ID format'),
  ],

  legalAcceptance: [
    body('documentId').isUUID(4).withMessage('Valid document ID is required'),
    body('acceptanceMethod').optional().isIn(['click', 'signature', 'checkbox']),
  ],

  notificationPreference: [
    body('notificationType').trim().notEmpty().withMessage('Notification type is required'),
    body('emailEnabled').optional().isBoolean(),
    body('pushEnabled').optional().isBoolean(),
    body('inAppEnabled').optional().isBoolean(),
  ],

  pushToken: [
    body('token').trim().notEmpty().withMessage('Push token is required'),
    body('platform').isIn(['ios', 'android', 'web']).withMessage('Platform must be ios, android, or web'),
    body('deviceId').optional().trim(),
  ],
};

module.exports = { validate, rules };
