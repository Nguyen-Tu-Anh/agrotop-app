import './env.mjs';
import { readFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';
import { databaseConfig } from '../src/server/db.mjs';

const file = process.argv[2];
if (!file) throw new Error('Usage: npm run db:restore -- /path/to/Dump20261123.sql');
let connection;
try {
  const config = databaseConfig();
  connection = await mysql.createConnection({ ...config, multipleStatements: true });
  const [[{ total }]] = await connection.query('SELECT COUNT(*) AS total FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()');
  if (Number(total) !== 0) throw new Error('Refusing to restore into a non-empty database. Choose a new empty database.');
  const sql = await readFile(file, 'utf8');
  // A single-database mysqldump must not change the selected database or run
  // client commands, routines, external file operations or qualified DDL.
  const structural = sql.split('\n').filter(line => !line.startsWith('INSERT INTO ')).join('\n');
  if (/^\s*(?:USE\s|CREATE\s+DATABASE|DROP\s+DATABASE|SOURCE\s|\\|DELIMITER|CREATE\s+(?:DEFINER|TRIGGER|PROCEDURE|FUNCTION|EVENT)|LOAD\s)/im.test(structural)
      || /(?:INTO\s+(?:OUTFILE|DUMPFILE)|\bDEFINER\s*=|(?:CREATE|DROP|ALTER)\s+TABLE\s+`[^`]+`\s*\.)/i.test(structural)) {
    throw new Error('Use a plain single-database SQL dump without database switches, routines or external file commands.');
  }
  // Multiple statements are enabled only for this local import command.
  // API database connections always disable them.
  await connection.query(sql);
  const [tables] = await connection.query('SHOW TABLES');
  console.log(`Restored ${tables.length} tables. Next run npm run db:check and npm run db:migrate.`);
} catch (error) {
  console.error('Restore failed:', error.code || error.message);
  process.exitCode = 1;
} finally { await connection?.end(); }
