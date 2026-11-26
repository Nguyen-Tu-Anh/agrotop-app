import './env.mjs';
import { readFile } from 'node:fs/promises';
import { query, closeDatabase } from '../src/server/db.mjs';

try {
  const [{ total }] = await query('SELECT COUNT(*) AS total FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()');
  if (Number(total) !== 0) throw new Error('Refusing to initialize a non-empty database. For existing Spring data, use npm run db:check.');
  const sql = (await readFile(new URL('../database/schema.sql', import.meta.url), 'utf8')).replace(/^--.*$/gm, '');
  for (const statement of sql.split(';').map(value => value.trim()).filter(Boolean)) await query(statement);
  console.log('Created the schema in the empty database.');
} catch (error) {
  console.error('Database initialization failed:', error.code || error.message);
  process.exitCode = 1;
} finally { await closeDatabase(); }
