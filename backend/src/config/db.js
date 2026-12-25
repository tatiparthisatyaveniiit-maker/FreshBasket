const { Pool } = require('pg');
const env = require('./env');

const dbUrl = new URL(env.databaseUrl);

const pool = new Pool({
    host: '52.14.39.200',
    port: Number(dbUrl.port) || 5432,
    database: decodeURIComponent(dbUrl.pathname.slice(1)),
    user: decodeURIComponent(dbUrl.username),
    password: decodeURIComponent(dbUrl.password),

    // Preserve Neon's hostname for TLS SNI.
    ssl: {
        rejectUnauthorized: false,
        servername: dbUrl.hostname,
    },

    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
});

pool.on('error', (err) => {
    console.error('Unexpected PostgreSQL pool error:', err.message);
});

async function query(text, params) {
    return pool.query(text, params);
}

async function withTransaction(callback) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');
        const result = await callback(client);
        await client.query('COMMIT');
        return result;
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

module.exports = {
    pool,
    query,
    withTransaction,
};