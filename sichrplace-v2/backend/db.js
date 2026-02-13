/**
 * @typedef {import('mssql').ConnectionPool} ConnectionPool
 */

const sql = require('mssql');

/** @type {ConnectionPool | null} */
let pool = null;

/**
 * Gets or creates a connection pool to MSSQL database.
 * Reuses the existing pool if it's still connected.
 * Fails fast if connection cannot be established.
 *
 * @returns {Promise<ConnectionPool>} Connected pool instance
 * @throws {Error} If connection fails
 */
async function getPool() {
  if (pool && pool.connected && !pool.closing) {
    return /** @type {ConnectionPool} */ (pool);
  }

  // Basic env validation
  const { DATABASE_SERVER, DATABASE_NAME, DATABASE_USER, DATABASE_PASSWORD } = process.env;
  if (!DATABASE_SERVER || !DATABASE_NAME || !DATABASE_USER || !DATABASE_PASSWORD) {
    throw new Error('Database configuration is incomplete. Check env vars.');
  }

  const config = {
    server: DATABASE_SERVER,
    database: DATABASE_NAME,
    authentication: {
      type: 'default',
      options: {
        userName: DATABASE_USER,
        password: DATABASE_PASSWORD,
      },
    },
    port: parseInt(process.env.DATABASE_PORT || '1433', 10),
    pool: {
      max: 20,
      min: 5,
      idleTimeoutMillis: 30000,
    },
    options: {
      trustServerCertificate: true,
      encrypt: true,
    },
  };

  try {
    pool = new sql.ConnectionPool(config);
    if (pool) {
      await pool.connect();
    }
    console.log('✓ Database connected successfully');
    return /** @type {ConnectionPool} */ (pool);
  } catch (/** @type {any} */ error) {
    console.error('✗ Database connection failed:', error.message);
    pool = null;
    throw error;
  }
}

module.exports = { sql, getPool };
