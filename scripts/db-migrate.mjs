import './env.mjs';
import { migrateIdentities } from '../src/server/migrate.mjs';
import { closeDatabase } from '../src/server/db.mjs';

try {
  const changes = await migrateIdentities();
  console.log(changes.length ? `Added unique indexes: ${changes.join(', ')}` : 'Required unique indexes already exist.');
} catch (error) {
  console.error('Database migration failed:', error.code || error.message);
  process.exitCode = 1;
} finally { await closeDatabase(); }
