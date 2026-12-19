import { initializeDatabase, getDbPath } from '../config/database.js';

/**
 * Apply the database schema.
 *
 * The schema is defined with idempotent `CREATE TABLE IF NOT EXISTS` /
 * `CREATE INDEX IF NOT EXISTS` statements inside initializeDatabase(), so
 * running this repeatedly is safe. It honors the DB_PATH environment variable
 * (e.g. `DB_PATH=/tmp/test.db npm run migrate`) and creates the SQLite file at
 * that location if it does not yet exist.
 */
function migrate() {
  try {
    console.log('🔧 Running database migration...');
    initializeDatabase();
    console.log(`🎉 Migration complete. Database ready at: ${getDbPath()}`);
  } catch (error: any) {
    console.error('\n❌ Migration failed with error:');
    console.error(error);
    process.exit(1);
  }
}

migrate();
