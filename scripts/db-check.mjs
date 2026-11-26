import './env.mjs';
import { readFile } from 'node:fs/promises';
import { query, closeDatabase } from '../src/server/db.mjs';

try {
  const expected = JSON.parse(await readFile(new URL('../database/expected-columns.json', import.meta.url), 'utf8'));
  const columns = await query('SELECT TABLE_NAME, COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()');
  const missing = [];
  for (const [table, names] of Object.entries(expected)) {
    const actual = new Set(columns.filter(row => row.TABLE_NAME === table).map(row => row.COLUMN_NAME));
    for (const name of names) if (!actual.has(name)) missing.push(`${table}.${name}`);
  }
  if (missing.length) throw new Error(`Missing columns:\n${missing.join('\n')}`);
  console.log('Database connection and all expected columns are OK. No data was changed.');
} catch (error) {
  console.error('Database check failed:', error.code || error.message);
  process.exitCode = 1;
} finally { await closeDatabase(); }
