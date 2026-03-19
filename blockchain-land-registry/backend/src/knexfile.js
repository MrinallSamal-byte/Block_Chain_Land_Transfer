const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

module.exports = {
    client: 'pg',
    connection: {
        host: process.env.POSTGRES_HOST || '127.0.0.1',
        user: process.env.POSTGRES_USER || 'terra',
        password: process.env.POSTGRES_PASSWORD || 'password',
        database: process.env.POSTGRES_DB || 'terrachain'
    },
    pool: {
        min: 2,
        max: Number(process.env.PG_POOL_MAX) || 20,
        acquireTimeoutMillis: 30000,
        idleTimeoutMillis: 10000
    },
    migrations: {
        directory: path.join(__dirname, 'db/migrations'),
        extension: 'js'
    }
};
