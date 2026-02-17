exports.up = function (knex) {
  return knex.schema.createTable('inspections', (table) => {
    table.uuid('id').primary();
    table.uuid('inspector_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
    table.string('vehicle_id').notNullable();
    table.string('vehicle_type').nullable();
    table.string('vehicle_make').nullable();
    table.string('vehicle_model').nullable();
    table.integer('vehicle_year').nullable();
    table.string('license_plate').nullable();
    table.string('odometer').nullable();
    table.string('route_number').nullable();
    table.enum('status', ['PASS', 'ATTENTION', 'UNSAFE']).notNullable();
    table.json('issues').defaultTo('[]');
    table.text('summary').nullable();
    table.text('ai_raw_response').nullable();
    table.string('image_path').nullable();
    table.string('image_hash').nullable();
    table.float('latitude').nullable();
    table.float('longitude').nullable();
    table.string('location_address').nullable();
    table.uuid('supervisor_id').nullable().references('id').inTable('users');
    table.enum('supervisor_review', ['pending', 'approved', 'rejected']).defaultTo('pending');
    table.text('supervisor_notes').nullable();
    table.timestamp('supervisor_reviewed_at').nullable();
    table.string('digital_signature').nullable();
    table.boolean('is_submitted').defaultTo(false);
    table.timestamp('submitted_at').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());

    table.index('inspector_id');
    table.index('vehicle_id');
    table.index('status');
    table.index('created_at');
    table.index('supervisor_id');
    table.index('supervisor_review');
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('inspections');
};
