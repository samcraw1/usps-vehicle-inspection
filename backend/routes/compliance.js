const express = require('express');
const router = express.Router();
const LegalAcceptance = require('../models/LegalAcceptance');
const AuditLog = require('../models/AuditLog');
const Inspection = require('../models/Inspection');
const { authenticate } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');
const { validate, rules } = require('../middleware/validation');
const AuditService = require('../services/audit');
const config = require('../config');

// ========== Legal Documents ==========

// GET /api/compliance/legal - Get active legal documents
router.get('/legal', authenticate, async (req, res, next) => {
  try {
    const documents = await LegalAcceptance.getActiveDocuments();
    res.json({ documents });
  } catch (err) {
    next(err);
  }
});

// GET /api/compliance/legal/:slug - Get specific legal document
router.get('/legal/:slug', authenticate, async (req, res, next) => {
  try {
    const document = await LegalAcceptance.getDocumentBySlug(req.params.slug);
    if (!document) {
      return res.status(404).json({ error: 'Document not found', code: 'DOCUMENT_NOT_FOUND' });
    }
    res.json({ document });
  } catch (err) {
    next(err);
  }
});

// POST /api/compliance/legal - Create legal document (admin only)
router.post('/legal', authenticate, requirePermission('compliance:legal_manage'), async (req, res, next) => {
  try {
    const { slug, title, content, version, type, effectiveDate, requiresAcceptance } = req.body;

    if (!slug || !title || !content || !version || !type || !effectiveDate) {
      return res.status(400).json({
        error: 'slug, title, content, version, type, and effectiveDate are required',
        code: 'VALIDATION_ERROR',
      });
    }

    const id = await LegalAcceptance.createDocument({
      slug, title, content, version, type, effectiveDate, requiresAcceptance,
    });

    await AuditService.logCompliance(req.userId, 'document_created', {
      resourceType: 'legal_document',
      resourceId: id,
      details: { slug, title, version, type },
    });

    res.status(201).json({ message: 'Legal document created', id });
  } catch (err) {
    next(err);
  }
});

// PUT /api/compliance/legal/:id - Update legal document (admin only)
router.put('/legal/:id', authenticate, requirePermission('compliance:legal_manage'), rules.uuid, validate, async (req, res, next) => {
  try {
    const document = await LegalAcceptance.getDocumentById(req.params.id);
    if (!document) {
      return res.status(404).json({ error: 'Document not found', code: 'DOCUMENT_NOT_FOUND' });
    }

    await LegalAcceptance.updateDocument(req.params.id, req.body);

    await AuditService.logCompliance(req.userId, 'document_updated', {
      resourceType: 'legal_document',
      resourceId: req.params.id,
      details: req.body,
    });

    res.json({ message: 'Document updated' });
  } catch (err) {
    next(err);
  }
});

// ========== Legal Acceptances ==========

// POST /api/compliance/accept - Accept a legal document
router.post('/accept', authenticate, rules.legalAcceptance, validate, async (req, res, next) => {
  try {
    const { documentId, acceptanceMethod } = req.body;

    const document = await LegalAcceptance.getDocumentById(documentId);
    if (!document) {
      return res.status(404).json({ error: 'Document not found', code: 'DOCUMENT_NOT_FOUND' });
    }

    if (!document.is_active) {
      return res.status(400).json({ error: 'Document is no longer active', code: 'DOCUMENT_INACTIVE' });
    }

    const id = await LegalAcceptance.accept({
      userId: req.userId,
      documentId,
      documentVersion: document.version,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      acceptanceMethod: acceptanceMethod || 'click',
    });

    await AuditService.logLegalAcceptance(req.userId, {
      documentId,
      documentTitle: document.title,
      version: document.version,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    res.json({ message: 'Legal document accepted', id });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE' || err.code === '23505') {
      return res.status(409).json({ error: 'Already accepted this version', code: 'ALREADY_ACCEPTED' });
    }
    next(err);
  }
});

// GET /api/compliance/acceptances - Get user's acceptances
router.get('/acceptances', authenticate, async (req, res, next) => {
  try {
    const acceptances = await LegalAcceptance.getUserAcceptances(req.userId);
    res.json({ acceptances });
  } catch (err) {
    next(err);
  }
});

// GET /api/compliance/pending - Get user's pending acceptances
router.get('/pending', authenticate, async (req, res, next) => {
  try {
    const pending = await LegalAcceptance.getPendingAcceptances(req.userId);
    res.json({ pending });
  } catch (err) {
    next(err);
  }
});

// GET /api/compliance/acceptances/:documentId/audit - Audit trail for a document
router.get('/acceptances/:documentId/audit', authenticate, requirePermission('compliance:audit_read'), rules.uuid, validate, async (req, res, next) => {
  try {
    const trail = await LegalAcceptance.getAcceptanceAuditTrail(req.params.documentId);
    res.json({ auditTrail: trail });
  } catch (err) {
    next(err);
  }
});

// ========== Audit Logs ==========

// GET /api/compliance/audit-logs
router.get('/audit-logs', authenticate, requirePermission('compliance:audit_read'), rules.pagination, validate, async (req, res, next) => {
  try {
    const { page, limit, userId, action, resourceType, severity, startDate, endDate } = req.query;
    const result = await AuditLog.findAll({
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 50,
      userId,
      action,
      resourceType,
      severity,
      startDate,
      endDate,
    });

    res.json({
      logs: result.logs,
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

// GET /api/compliance/report
router.get('/report', authenticate, requirePermission('compliance:audit_read'), async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const report = await AuditService.getComplianceReport({ startDate, endDate });
    res.json({ report });
  } catch (err) {
    next(err);
  }
});

// ========== Data Retention ==========

// POST /api/compliance/data-retention/run - Execute data retention policy (admin only)
router.post('/data-retention/run', authenticate, requirePermission('compliance:manage'), async (req, res, next) => {
  try {
    const retentionDays = config.compliance.dataRetentionDays;
    const auditRetentionDays = config.compliance.auditLogRetentionDays;
    const cutoffDate = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString();
    const auditCutoffDate = new Date(Date.now() - auditRetentionDays * 24 * 60 * 60 * 1000).toISOString();

    const results = {};

    // Retention run for inspections
    const inspRunId = await LegalAcceptance.logRetentionRun({
      resourceType: 'inspections',
      retentionPolicy: `${retentionDays} days`,
    });

    try {
      const deletedInspections = await Inspection.deleteOlderThan(cutoffDate);
      results.inspections = { deleted: deletedInspections };
      await LegalAcceptance.completeRetentionRun(inspRunId, {
        recordsDeleted: deletedInspections,
        status: 'completed',
      });
    } catch (err) {
      await LegalAcceptance.completeRetentionRun(inspRunId, {
        status: 'failed',
        errorMessage: err.message,
      });
      results.inspections = { error: err.message };
    }

    // Retention run for audit logs
    const auditRunId = await LegalAcceptance.logRetentionRun({
      resourceType: 'audit_logs',
      retentionPolicy: `${auditRetentionDays} days`,
    });

    try {
      const deletedLogs = await AuditLog.deleteOlderThan(auditCutoffDate);
      results.auditLogs = { deleted: deletedLogs };
      await LegalAcceptance.completeRetentionRun(auditRunId, {
        recordsDeleted: deletedLogs,
        status: 'completed',
      });
    } catch (err) {
      await LegalAcceptance.completeRetentionRun(auditRunId, {
        status: 'failed',
        errorMessage: err.message,
      });
      results.auditLogs = { error: err.message };
    }

    await AuditService.logDataRetention(req.userId, {
      resourceType: 'all',
      recordsDeleted: (results.inspections.deleted || 0) + (results.auditLogs.deleted || 0),
      retentionPolicy: `inspections: ${retentionDays}d, audit: ${auditRetentionDays}d`,
    });

    res.json({ message: 'Data retention policy executed', results });
  } catch (err) {
    next(err);
  }
});

// GET /api/compliance/data-retention/history
router.get('/data-retention/history', authenticate, requirePermission('compliance:manage'), rules.pagination, validate, async (req, res, next) => {
  try {
    const { page, limit } = req.query;
    const result = await LegalAcceptance.getRetentionHistory({
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 20,
    });

    res.json({
      logs: result.logs,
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

module.exports = router;
