import mysql from 'mysql2/promise';
import { env } from '../config/env.js';

let pool = null;

export function getBaseConnectionConfig() {
  return {
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    allowPublicKeyRetrieval: env.db.allowPublicKeyRetrieval,
  };
}

/**
 * Returns the singleton MySQL connection pool.
 */
export function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      ...getBaseConnectionConfig(),
      database: env.db.database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      namedPlaceholders: false,
    });
  }
  return pool;
}

/**
 * Allows replacing the connection pool in automated tests.
 */
export function setPool(customPool) {
  pool = customPool;
}

export async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
