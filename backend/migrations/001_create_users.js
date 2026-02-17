exports.up = function (knex) {
  return knex.schema.createTable('users', (table) => {
    table.uuid('id').primary();
    table.string('employee_id').unique().notNullable();
    table.string('email').unique().notNullable();
    table.string('password_hash').notNullable();
    table.string('first_name').notNullable();
    table.string('last_name').notNullable();
    table.enum('role', ['driver', 'supervisor', 'fleet_manager', 'admin']).defaultTo('driver');
    table.string('district').nullable();
    table.string('facility').nullable();
    table.string('phone').nullable();
    table.boolean('email_verified').defaultTo(false);
    table.string('email_verification_token').nullable();
    table.timestamp('email_verification_expires').nullable();
    table.string('password_reset_token').nullable();
    table.timestamp('password_reset_expires').nullable();
    table.string('refresh_token').nullable();
    table.boolean('is_active').defaultTo(true);
    table.boolean('is_locked').defaultTo(false);
    table.integer('failed_login_attempts').defaultTo(0);
    table.timestamp('locked_until').nullable();
    table.timestamp('last_login').nullable();
    table.timestamp('password_changed_at').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());

    table.index('email');
    table.index('employee_id');
    table.index('role');
    table.index('district');
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('users');
};
