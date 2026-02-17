exports.up = function (knex) {
  return knex.schema.createTable('audit_logs', (table) => {
    table.uuid('id').primary();
    table.uuid('user_id').nullable().references('id').inTable('users').onDelete('SET NULL');
    table.string('action').notNullable();
    table.string('resource_type').notNullable();
    table.string('resource_id').nullable();
    table.json('details').nullable();
    table.json('previous_state').nullable();
    table.json('new_state').nullable();
    table.string('ip_address').nullable();
    table.string('user_agent').nullable();
    table.enum('severity', ['info', 'warning', 'critical']).defaultTo('info');
    table.timestamp('created_at').defaultTo(knex.fn.now());

    table.index('user_id');
    table.index('action');
    table.index('resource_type');
    table.index('severity');
    table.index('created_at');
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('audit_logs');
};
