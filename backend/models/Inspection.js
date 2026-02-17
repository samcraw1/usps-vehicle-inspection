const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

const TABLE = 'inspections';

const Inspection = {
  async create(data) {
    const id = uuidv4();
    const record = {
      id,
      inspector_id: data.inspectorId,
      vehicle_id: data.vehicleId,
      vehicle_type: data.vehicleType || null,
      vehicle_make: data.vehicleMake || null,
      vehicle_model: data.vehicleModel || null,
      vehicle_year: data.vehicleYear || null,
      license_plate: data.licensePlate || null,
      odometer: data.odometer || null,
      route_number: data.routeNumber || null,
      status: data.status,
      issues: JSON.stringify(data.issues || []),
      summary: data.summary || null,
      ai_raw_response: data.aiRawResponse || null,
      image_path: data.imagePath || null,
      image_hash: data.imageHash || null,
      latitude: data.latitude || null,
      longitude: data.longitude || null,
      location_address: data.locationAddress || null,
    };

    await db(TABLE).insert(record);
    return { id, ...record };
  },

  async findById(id) {
    const row = await db(TABLE).where({ id }).first();
    if (row && typeof row.issues === 'string') {
      row.issues = JSON.parse(row.issues);
    }
    return row;
  },

  async findByInspector(inspectorId, { page = 1, limit = 20, status } = {}) {
    let query = db(TABLE).where({ inspector_id: inspectorId });
    if (status) query = query.where({ status });

    const offset = (page - 1) * limit;
    const [inspections, [{ count }]] = await Promise.all([
      query.clone().orderBy('created_at', 'desc').limit(limit).offset(offset),
      query.clone().count('* as count'),
    ]);

    return {
      inspections: inspections.map((r) => ({ ...r, issues: typeof r.issues === 'string' ? JSON.parse(r.issues) : r.issues })),
      total: parseInt(count, 10),
      page,
      limit,
    };
  },

  async findAll({ page = 1, limit = 20, status, vehicleId, startDate, endDate, supervisorReview } = {}) {
    let query = db(TABLE);
    if (status) query = query.where({ status });
    if (vehicleId) query = query.where({ vehicle_id: vehicleId });
    if (supervisorReview) query = query.where({ supervisor_review: supervisorReview });
    if (startDate) query = query.where('created_at', '>=', startDate);
    if (endDate) query = query.where('created_at', '<=', endDate);

    const offset = (page - 1) * limit;
    const countQuery = query.clone().count('* as count');
    const dataQuery = query.clone().orderBy('created_at', 'desc').limit(limit).offset(offset);

    const [inspections, [{ count }]] = await Promise.all([dataQuery, countQuery]);

    return {
      inspections: inspections.map((r) => ({ ...r, issues: typeof r.issues === 'string' ? JSON.parse(r.issues) : r.issues })),
      total: parseInt(count, 10),
      page,
      limit,
    };
  },

  async update(id, fields) {
    const allowed = [
      'status', 'issues', 'summary', 'image_path', 'image_hash',
      'supervisor_id', 'supervisor_review', 'supervisor_notes', 'supervisor_reviewed_at',
      'digital_signature', 'is_submitted', 'submitted_at',
    ];
    const updates = { updated_at: new Date().toISOString() };
    for (const key of allowed) {
      if (fields[key] !== undefined) {
        updates[key] = key === 'issues' ? JSON.stringify(fields[key]) : fields[key];
      }
    }
    return db(TABLE).where({ id }).update(updates);
  },

  async submit(id, { digitalSignature }) {
    return db(TABLE).where({ id }).update({
      is_submitted: true,
      submitted_at: new Date().toISOString(),
      digital_signature: digitalSignature,
      updated_at: new Date().toISOString(),
    });
  },

  async supervisorReview(id, { supervisorId, review, notes }) {
    return db(TABLE).where({ id }).update({
      supervisor_id: supervisorId,
      supervisor_review: review,
      supervisor_notes: notes || null,
      supervisor_reviewed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  },

  async getStats({ startDate, endDate, inspectorId } = {}) {
    let query = db(TABLE);
    if (inspectorId) query = query.where({ inspector_id: inspectorId });
    if (startDate) query = query.where('created_at', '>=', startDate);
    if (endDate) query = query.where('created_at', '<=', endDate);

    const [total, byStatus, avgIssues] = await Promise.all([
      query.clone().count('* as count').first(),
      db(TABLE)
        .select('status')
        .count('* as count')
        .modify((qb) => {
          if (inspectorId) qb.where({ inspector_id: inspectorId });
          if (startDate) qb.where('created_at', '>=', startDate);
          if (endDate) qb.where('created_at', '<=', endDate);
        })
        .groupBy('status'),
      query.clone().avg('id as placeholder').first(),
    ]);

    return {
      total: parseInt(total.count, 10),
      byStatus: byStatus.reduce((acc, row) => ({ ...acc, [row.status]: parseInt(row.count, 10) }), {}),
    };
  },

  async deleteOlderThan(date) {
    return db(TABLE).where('created_at', '<', date).del();
  },
};

module.exports = Inspection;
