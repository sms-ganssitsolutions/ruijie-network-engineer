import { initializeDatabase } from '../config/database.js';

/**
 * Standalone migration runner.
 *
 * The full schema is defined (idempotently, via CREATE TABLE IF NOT EXISTS)
 * inside initializeDatabase(). Running this script ensures the database file
 * exists and every table/index is present, without starting the HTTP server.
 */
function migrate(): void {
  console.log('Running database migrations...');
  initializeDatabase();
  console.log('✓ Migrations complete — schema is up to date.');
}

migrate();
