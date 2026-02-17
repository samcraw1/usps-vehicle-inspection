const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

const LegalAcceptance = {
  // Documents
  async createDocument({ slug, title, content, version, type, effectiveDate, requiresAcceptance = true }) {
    const id = uuidv4();
    await db('legal_documents').insert({
      id,
      slug,
      title,
      content,
      version,
      type,
      requires_acceptance: requiresAcceptance,
      effective_date: effectiveDate,
    });
    return id;
  },

  async getActiveDocuments() {
    return db('legal_documents').where({ is_active: true }).orderBy('type');
  },

  async getDocumentBySlug(slug) {
    return db('legal_documents').where({ slug, is_active: true }).first();
  },

  async getDocumentById(id) {
    return db('legal_documents').where({ id }).first();
  },

  async updateDocument(id, fields) {
    const allowed = ['title', 'content', 'version', 'requires_acceptance', 'is_active', 'effective_date'];
    const updates = { updated_at: new Date().toISOString() };
    for (const key of allowed) {
      if (fields[key] !== undefined) updates[key] = fields[key];
    }
    return db('legal_documents').where({ id }).update(updates);
  },

  // Acceptances
  async accept({ userId, documentId, documentVersion, ipAddress, userAgent, acceptanceMethod = 'click' }) {
    const id = uuidv4();
    await db('legal_acceptances').insert({
      id,
      user_id: userId,
      document_id: documentId,
      document_version: documentVersion,
      ip_address: ipAddress || null,
      user_agent: userAgent || null,
      acceptance_method: acceptanceMethod,
    });
    return id;
  },

  async getUserAcceptances(userId) {
    return db('legal_acceptances')
      .join('legal_documents', 'legal_acceptances.document_id', 'legal_documents.id')
      .where({ 'legal_acceptances.user_id': userId })
      .select(
        'legal_acceptances.*',
        'legal_documents.title as document_title',
        'legal_documents.type as document_type',
        'legal_documents.slug as document_slug'
      )
      .orderBy('legal_acceptances.accepted_at', 'desc');
  },

  async hasAcceptedLatest(userId, documentSlug) {
    const doc = await db('legal_documents').where({ slug: documentSlug, is_active: true }).first();
    if (!doc) return true; // No document means nothing to accept

    const acceptance = await db('legal_acceptances')
      .where({
        user_id: userId,
        document_id: doc.id,
        document_version: doc.version,
      })
      .first();

    return !!acceptance;
  },

  async getPendingAcceptances(userId) {
    const activeDocuments = await db('legal_documents')
      .where({ is_active: true, requires_acceptance: true });

    const acceptances = await db('legal_acceptances').where({ user_id: userId });

    const pending = activeDocuments.filter((doc) => {
      return !acceptances.some(
        (a) => a.document_id === doc.id && a.document_version === doc.version
      );
    });

    return pending;
  },

  async getAcceptanceAuditTrail(documentId) {
    return db('legal_acceptances')
      .join('users', 'legal_acceptances.user_id', 'users.id')
      .where({ 'legal_acceptances.document_id': documentId })
      .select(
        'legal_acceptances.*',
        'users.email',
        'users.employee_id',
        'users.first_name',
        'users.last_name'
      )
      .orderBy('legal_acceptances.accepted_at', 'desc');
  },

  // Data retention
  async logRetentionRun({ resourceType, recordsProcessed, recordsDeleted, recordsArchived, retentionPolicy, details }) {
    const id = uuidv4();
    await db('data_retention_logs').insert({
      id,
      resource_type: resourceType,
      records_processed: recordsProcessed || 0,
      records_deleted: recordsDeleted || 0,
      records_archived: recordsArchived || 0,
      retention_policy: retentionPolicy,
      details: details ? JSON.stringify(details) : null,
      status: 'started',
    });
    return id;
  },

  async completeRetentionRun(id, { recordsProcessed, recordsDeleted, recordsArchived, status = 'completed', errorMessage }) {
    const updates = {
      status,
      completed_at: new Date().toISOString(),
    };
    if (recordsProcessed !== undefined) updates.records_processed = recordsProcessed;
    if (recordsDeleted !== undefined) updates.records_deleted = recordsDeleted;
    if (recordsArchived !== undefined) updates.records_archived = recordsArchived;
    if (errorMessage) updates.error_message = errorMessage;

    return db('data_retention_logs').where({ id }).update(updates);
  },

  async getRetentionHistory({ page = 1, limit = 20 } = {}) {
    const offset = (page - 1) * limit;
    const [logs, [{ count }]] = await Promise.all([
      db('data_retention_logs').orderBy('started_at', 'desc').limit(limit).offset(offset),
      db('data_retention_logs').count('* as count'),
    ]);

    return {
      logs: logs.map((l) => ({ ...l, details: l.details ? JSON.parse(l.details) : null })),
      total: parseInt(count, 10),
      page,
      limit,
    };
  },
};

module.exports = LegalAcceptance;
