exports.up = function (knex) {
  return knex.schema
    .createTable('legal_documents', (table) => {
      table.uuid('id').primary();
      table.string('slug').unique().notNullable();
      table.string('title').notNullable();
      table.text('content').notNullable();
      table.string('version').notNullable();
      table.enum('type', ['terms_of_service', 'privacy_policy', 'data_processing', 'acceptable_use', 'inspection_liability']).notNullable();
      table.boolean('requires_acceptance').defaultTo(true);
      table.boolean('is_active').defaultTo(true);
      table.timestamp('effective_date').notNullable();
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('updated_at').defaultTo(knex.fn.now());

      table.index('slug');
      table.index('type');
      table.index('is_active');
    })
    .createTable('legal_acceptances', (table) => {
      table.uuid('id').primary();
      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.uuid('document_id').notNullable().references('id').inTable('legal_documents').onDelete('RESTRICT');
      table.string('document_version').notNullable();
      table.string('ip_address').nullable();
      table.string('user_agent').nullable();
      table.string('acceptance_method').defaultTo('click');
      table.timestamp('accepted_at').defaultTo(knex.fn.now());

      table.index('user_id');
      table.index('document_id');
      table.unique(['user_id', 'document_id', 'document_version']);
    })
    .createTable('data_retention_logs', (table) => {
      table.uuid('id').primary();
      table.string('resource_type').notNullable();
      table.integer('records_processed').defaultTo(0);
      table.integer('records_deleted').defaultTo(0);
      table.integer('records_archived').defaultTo(0);
      table.string('retention_policy').notNullable();
      table.json('details').nullable();
      table.enum('status', ['started', 'completed', 'failed']).defaultTo('started');
      table.text('error_message').nullable();
      table.timestamp('started_at').defaultTo(knex.fn.now());
      table.timestamp('completed_at').nullable();
    });
};

exports.down = function (knex) {
  return knex.schema
    .dropTableIfExists('data_retention_logs')
    .dropTableIfExists('legal_acceptances')
    .dropTableIfExists('legal_documents');
};
