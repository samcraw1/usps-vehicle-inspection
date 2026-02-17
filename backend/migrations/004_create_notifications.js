exports.up = function (knex) {
  return knex.schema
    .createTable('notifications', (table) => {
      table.uuid('id').primary();
      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.enum('type', [
        'inspection_complete',
        'inspection_unsafe',
        'supervisor_review_required',
        'supervisor_review_complete',
        'password_reset',
        'email_verification',
        'account_locked',
        'compliance_alert',
        'system_announcement',
      ]).notNullable();
      table.string('title').notNullable();
      table.text('body').notNullable();
      table.json('data').nullable();
      table.enum('channel', ['email', 'push', 'in_app']).notNullable();
      table.enum('status', ['pending', 'sent', 'delivered', 'failed', 'read']).defaultTo('pending');
      table.text('error_message').nullable();
      table.integer('retry_count').defaultTo(0);
      table.timestamp('sent_at').nullable();
      table.timestamp('read_at').nullable();
      table.timestamp('created_at').defaultTo(knex.fn.now());

      table.index('user_id');
      table.index('type');
      table.index('channel');
      table.index('status');
      table.index('created_at');
    })
    .createTable('notification_preferences', (table) => {
      table.uuid('id').primary();
      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.string('notification_type').notNullable();
      table.boolean('email_enabled').defaultTo(true);
      table.boolean('push_enabled').defaultTo(true);
      table.boolean('in_app_enabled').defaultTo(true);
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('updated_at').defaultTo(knex.fn.now());

      table.unique(['user_id', 'notification_type']);
    })
    .createTable('push_tokens', (table) => {
      table.uuid('id').primary();
      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.string('token').notNullable();
      table.enum('platform', ['ios', 'android', 'web']).notNullable();
      table.string('device_id').nullable();
      table.boolean('is_active').defaultTo(true);
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('updated_at').defaultTo(knex.fn.now());

      table.index('user_id');
      table.index('token');
    });
};

exports.down = function (knex) {
  return knex.schema
    .dropTableIfExists('push_tokens')
    .dropTableIfExists('notification_preferences')
    .dropTableIfExists('notifications');
};
