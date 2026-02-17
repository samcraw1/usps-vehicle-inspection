const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const sqliteConfig = {
  client: 'better-sqlite3',
  connection: {
    filename: process.env.DB_FILENAME || path.resolve(__dirname, '../data/inspection.db'),
  },
  useNullAsDefault: true,
  migrations: {
    directory: path.resolve(__dirname, '../migrations'),
  },
  seeds: {
    directory: path.resolve(__dirname, '../seeds'),
  },
};

const pgConfig = {
  client: 'pg',
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    database: process.env.DB_NAME || 'usps_inspection',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
  },
  pool: { min: 2, max: 10 },
  migrations: {
    directory: path.resolve(__dirname, '../migrations'),
  },
  seeds: {
    directory: path.resolve(__dirname, '../seeds'),
  },
};

const client = process.env.DB_CLIENT || 'better-sqlite3';

module.exports = {
  development: client === 'pg' ? pgConfig : sqliteConfig,
  staging: pgConfig,
  production: pgConfig,
};
