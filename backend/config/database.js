const knex = require('knex');
const knexfile = require('./knexfile');
const config = require('./index');

const environment = config.env || 'development';
const db = knex(knexfile[environment] || knexfile.development);

module.exports = db;
