const db = require('../config/database');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const config = require('../config');

const TABLE = 'users';

const User = {
  async create({ employeeId, email, password, firstName, lastName, role = 'driver', district, facility, phone }) {
    const id = uuidv4();
    const passwordHash = await bcrypt.hash(password, config.security.bcryptRounds);
    const emailVerificationToken = uuidv4();

    await db(TABLE).insert({
      id,
      employee_id: employeeId,
      email: email.toLowerCase(),
      password_hash: passwordHash,
      first_name: firstName,
      last_name: lastName,
      role,
      district,
      facility,
      phone,
      email_verification_token: emailVerificationToken,
      email_verification_expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    });

    return { id, emailVerificationToken };
  },

  async findById(id) {
    return db(TABLE).where({ id }).first();
  },

  async findByEmail(email) {
    return db(TABLE).where({ email: email.toLowerCase() }).first();
  },

  async findByEmployeeId(employeeId) {
    return db(TABLE).where({ employee_id: employeeId }).first();
  },

  async findAll({ page = 1, limit = 20, role, district, isActive } = {}) {
    let query = db(TABLE).select(
      'id', 'employee_id', 'email', 'first_name', 'last_name',
      'role', 'district', 'facility', 'phone', 'email_verified',
      'is_active', 'is_locked', 'last_login', 'created_at'
    );

    if (role) query = query.where({ role });
    if (district) query = query.where({ district });
    if (typeof isActive === 'boolean') query = query.where({ is_active: isActive });

    const offset = (page - 1) * limit;
    const [users, [{ count }]] = await Promise.all([
      query.orderBy('created_at', 'desc').limit(limit).offset(offset),
      db(TABLE).count('* as count').where(function () {
        if (role) this.where({ role });
        if (district) this.where({ district });
        if (typeof isActive === 'boolean') this.where({ is_active: isActive });
      }),
    ]);

    return { users, total: parseInt(count, 10), page, limit };
  },

  async update(id, fields) {
    const allowed = [
      'first_name', 'last_name', 'role', 'district', 'facility', 'phone',
      'email_verified', 'email_verification_token', 'email_verification_expires',
      'password_reset_token', 'password_reset_expires', 'refresh_token',
      'is_active', 'is_locked', 'failed_login_attempts', 'locked_until',
      'last_login', 'password_changed_at', 'password_hash',
    ];
    const updates = { updated_at: new Date().toISOString() };
    for (const key of allowed) {
      if (fields[key] !== undefined) updates[key] = fields[key];
    }
    return db(TABLE).where({ id }).update(updates);
  },

  async verifyPassword(user, password) {
    return bcrypt.compare(password, user.password_hash);
  },

  async setPasswordResetToken(id) {
    const token = uuidv4();
    await db(TABLE).where({ id }).update({
      password_reset_token: token,
      password_reset_expires: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    });
    return token;
  },

  async resetPassword(token, newPassword) {
    const user = await db(TABLE)
      .where({ password_reset_token: token })
      .where('password_reset_expires', '>', new Date().toISOString())
      .first();

    if (!user) return null;

    const passwordHash = await bcrypt.hash(newPassword, config.security.bcryptRounds);
    await db(TABLE).where({ id: user.id }).update({
      password_hash: passwordHash,
      password_reset_token: null,
      password_reset_expires: null,
      password_changed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    return user;
  },

  async recordFailedLogin(id) {
    const user = await db(TABLE).where({ id }).first();
    const attempts = (user.failed_login_attempts || 0) + 1;
    const updates = { failed_login_attempts: attempts, updated_at: new Date().toISOString() };

    if (attempts >= 5) {
      updates.is_locked = true;
      updates.locked_until = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    }

    await db(TABLE).where({ id }).update(updates);
    return { locked: updates.is_locked || false, attempts };
  },

  async clearFailedLogins(id) {
    return db(TABLE).where({ id }).update({
      failed_login_attempts: 0,
      is_locked: false,
      locked_until: null,
      last_login: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  },

  async deactivate(id) {
    return db(TABLE).where({ id }).update({
      is_active: false,
      refresh_token: null,
      updated_at: new Date().toISOString(),
    });
  },

  sanitize(user) {
    if (!user) return null;
    const { password_hash, refresh_token, email_verification_token, password_reset_token, ...safe } = user;
    return safe;
  },
};

module.exports = User;
