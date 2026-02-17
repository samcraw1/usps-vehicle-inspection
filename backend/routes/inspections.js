const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const Inspection = require('../models/Inspection');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');
const { validate, rules } = require('../middleware/validation');
const { uploadLimiter } = require('../middleware/rateLimiter');
const { auditAction } = require('../middleware/audit');
const AuditService = require('../services/audit');
const emailService = require('../services/email');
const pushService = require('../services/push');
const cryptoService = require('../services/crypto');
const Notification = require('../models/Notification');
const config = require('../config');

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, config.upload.dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `inspection-${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: config.upload.maxSizeMb * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
    }
  },
});

// POST /api/inspections - Create inspection
router.post('/',
  authenticate,
  requirePermission('inspection:create'),
  uploadLimiter,
  upload.single('image'),
  rules.createInspection,
  validate,
  auditAction('create', 'inspection'),
  async (req, res, next) => {
    try {
      const data = {
        inspectorId: req.userId,
        vehicleId: req.body.vehicleId,
        vehicleType: req.body.vehicleType,
        vehicleMake: req.body.vehicleMake,
        vehicleModel: req.body.vehicleModel,
        vehicleYear: req.body.vehicleYear,
        licensePlate: req.body.licensePlate,
        odometer: req.body.odometer,
        routeNumber: req.body.routeNumber,
        status: req.body.status,
        issues: req.body.issues ? (typeof req.body.issues === 'string' ? JSON.parse(req.body.issues) : req.body.issues) : [],
        summary: req.body.summary,
        aiRawResponse: req.body.aiRawResponse,
        latitude: req.body.latitude,
        longitude: req.body.longitude,
        locationAddress: req.body.locationAddress,
      };

      if (req.file) {
        data.imagePath = req.file.path;
        const fs = require('fs');
        const fileBuffer = fs.readFileSync(req.file.path);
        data.imageHash = cryptoService.hashFile(fileBuffer);
      }

      const inspection = await Inspection.create(data);

      await AuditService.logInspection(req.userId, 'created', {
        inspectionId: inspection.id,
        details: { vehicleId: data.vehicleId, status: data.status },
      });

      // Send notifications for UNSAFE inspections
      if (data.status === 'UNSAFE') {
        await AuditService.logInspection(req.userId, 'flagged_unsafe', {
          inspectionId: inspection.id,
          details: { vehicleId: data.vehicleId, issueCount: data.issues.length },
        });

        // Notify supervisors in the same district
        const inspector = await User.findById(req.userId);
        if (inspector.district) {
          const { users: supervisors } = await User.findAll({
            role: 'supervisor',
            district: inspector.district,
          });

          for (const supervisor of supervisors) {
            await emailService.sendInspectionAlert(supervisor, { ...inspection, ...data });
            await pushService.sendInspectionUnsafeAlert(supervisor.id, inspection);

            await Notification.create({
              userId: supervisor.id,
              type: 'inspection_unsafe',
              title: 'UNSAFE Vehicle Alert',
              body: `Vehicle ${data.vehicleId} flagged UNSAFE by ${inspector.first_name} ${inspector.last_name}`,
              data: { inspectionId: inspection.id },
              channel: 'in_app',
            });
          }
        }
      }

      res.status(201).json({ inspection: await Inspection.findById(inspection.id) });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/inspections - List inspections
router.get('/', authenticate, rules.pagination, validate, async (req, res, next) => {
  try {
    const { page, limit, status, vehicleId, startDate, endDate, supervisorReview } = req.query;
    const isOwnOnly = !['supervisor', 'fleet_manager', 'admin'].includes(req.user.role);

    let result;
    if (isOwnOnly) {
      result = await Inspection.findByInspector(req.userId, {
        page: parseInt(page, 10) || 1,
        limit: parseInt(limit, 10) || 20,
        status,
      });
    } else {
      result = await Inspection.findAll({
        page: parseInt(page, 10) || 1,
        limit: parseInt(limit, 10) || 20,
        status,
        vehicleId,
        startDate,
        endDate,
        supervisorReview,
      });
    }

    res.json({
      inspections: result.inspections,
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

// GET /api/inspections/stats
router.get('/stats', authenticate, requirePermission('inspection:stats'), async (req, res, next) => {
  try {
    const { startDate, endDate, inspectorId } = req.query;
    const stats = await Inspection.getStats({ startDate, endDate, inspectorId });
    res.json({ stats });
  } catch (err) {
    next(err);
  }
});

// GET /api/inspections/:id
router.get('/:id', authenticate, rules.uuid, validate, async (req, res, next) => {
  try {
    const inspection = await Inspection.findById(req.params.id);
    if (!inspection) {
      return res.status(404).json({ error: 'Inspection not found', code: 'INSPECTION_NOT_FOUND' });
    }

    // Drivers can only see their own inspections
    if (req.user.role === 'driver' && inspection.inspector_id !== req.userId) {
      return res.status(403).json({ error: 'Insufficient permissions', code: 'FORBIDDEN' });
    }

    res.json({ inspection });
  } catch (err) {
    next(err);
  }
});

// POST /api/inspections/:id/submit
router.post('/:id/submit', authenticate, rules.uuid, validate, async (req, res, next) => {
  try {
    const inspection = await Inspection.findById(req.params.id);
    if (!inspection) {
      return res.status(404).json({ error: 'Inspection not found', code: 'INSPECTION_NOT_FOUND' });
    }

    if (inspection.inspector_id !== req.userId) {
      return res.status(403).json({ error: 'Only the inspector can submit', code: 'FORBIDDEN' });
    }

    if (inspection.is_submitted) {
      return res.status(400).json({ error: 'Inspection already submitted', code: 'ALREADY_SUBMITTED' });
    }

    await Inspection.submit(req.params.id, {
      digitalSignature: req.body.digitalSignature || cryptoService.hashData(JSON.stringify({
        inspectionId: inspection.id,
        inspectorId: req.userId,
        timestamp: new Date().toISOString(),
      })),
    });

    await AuditService.logInspection(req.userId, 'submitted', {
      inspectionId: inspection.id,
      details: { vehicleId: inspection.vehicle_id, status: inspection.status },
    });

    // Notify supervisor for review
    if (inspection.status !== 'PASS') {
      const inspector = await User.findById(req.userId);
      if (inspector.district) {
        const { users: supervisors } = await User.findAll({
          role: 'supervisor',
          district: inspector.district,
        });

        for (const supervisor of supervisors) {
          await emailService.sendSupervisorReviewRequired(supervisor, inspection, inspector);
          await pushService.sendReviewRequiredNotification(supervisor.id, inspection);

          await Notification.create({
            userId: supervisor.id,
            type: 'supervisor_review_required',
            title: 'Review Required',
            body: `Inspection for vehicle ${inspection.vehicle_id} needs review`,
            data: { inspectionId: inspection.id },
            channel: 'in_app',
          });
        }
      }
    }

    res.json({ message: 'Inspection submitted successfully' });
  } catch (err) {
    next(err);
  }
});

// POST /api/inspections/:id/review - Supervisor review
router.post('/:id/review',
  authenticate,
  requirePermission('inspection:review'),
  rules.uuid,
  rules.supervisorReview,
  validate,
  async (req, res, next) => {
    try {
      const inspection = await Inspection.findById(req.params.id);
      if (!inspection) {
        return res.status(404).json({ error: 'Inspection not found', code: 'INSPECTION_NOT_FOUND' });
      }

      if (!inspection.is_submitted) {
        return res.status(400).json({ error: 'Inspection not yet submitted', code: 'NOT_SUBMITTED' });
      }

      const { review, notes } = req.body;

      await Inspection.supervisorReview(req.params.id, {
        supervisorId: req.userId,
        review,
        notes,
      });

      await AuditService.logInspection(req.userId, 'reviewed', {
        inspectionId: inspection.id,
        details: { review, notes, vehicleId: inspection.vehicle_id },
      });

      // Notify driver of review outcome
      await pushService.sendReviewCompleteNotification(inspection.inspector_id, inspection, review);

      await Notification.create({
        userId: inspection.inspector_id,
        type: 'supervisor_review_complete',
        title: `Inspection ${review === 'approved' ? 'Approved' : 'Rejected'}`,
        body: `Your inspection for vehicle ${inspection.vehicle_id} has been ${review}${notes ? ': ' + notes : ''}`,
        data: { inspectionId: inspection.id, review },
        channel: 'in_app',
      });

      res.json({ message: `Inspection ${review}`, inspection: await Inspection.findById(req.params.id) });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
