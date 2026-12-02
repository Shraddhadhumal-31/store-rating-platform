import app from './app.js';
import { env } from './config/env.js';
import { getPool, closePool } from './config/db.js';

async function startServer() {
  const pool = getPool();
  try {
    await pool.query('SELECT 1');
    console.log('Connected to MySQL database.');
  } catch (err) {
    console.warn(
      `Warning: Could not verify MySQL connection on startup (${err.message}). Ensure MySQL is running and .env credentials are configured.`
    );
  }

  const server = app.listen(env.port, () => {
    console.log(`Server listening on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    console.log('Shutting down server...');
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer();
