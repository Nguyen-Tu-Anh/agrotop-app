import './env.mjs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile, mkdtemp, cp, rm, realpath } from 'node:fs/promises';
import { createServer } from 'node:net';
import path from 'node:path';
import os from 'node:os';
import { randomUUID } from 'node:crypto';
import mysql from 'mysql2/promise';

async function run(command, args, env = {}) {
  const child = spawn(command, args, { stdio: 'inherit', env: { ...process.env, ...env } });
  const [code] = await once(child, 'exit');
  if (code !== 0) throw new Error(`${command} ${args.join(' ')} failed`);
}

// Use the owned test instance, independent of the application's .env.local database.
const password = (await readFile('.local/mysql/root-password', 'utf8')).trim();
const config = { host: '127.0.0.1', port: Number(process.env.VERIFY_MYSQL_PORT || 33317), database: 'mysql' };
if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) throw new Error('Invalid VERIFY_MYSQL_PORT');
const connection = await mysql.createConnection({ ...config, user: 'root', password });
const databases = [];
let uploads;
let server;
try {
  const [[row]] = await connection.query('SELECT @@datadir AS directory');
  if (await realpath(row.directory) !== await realpath('.local/mysql/data')) throw new Error('Unexpected MySQL data directory');
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  await run(npm, ['test']);
  await run(npm, ['run', 'lint']);
  await run(npm, ['run', 'build']);

  function databaseUrl(name) {
    const url = new URL('mysql://127.0.0.1');
    url.username = 'root'; url.password = password;
    url.port = String(config.port); url.pathname = '/' + name;
    return url.href;
  }
  for (const suffix of ['schema', 'dump']) {
    const name = `agrotop_test_${randomUUID().replaceAll('-', '')}_${suffix}`;
    await connection.query('CREATE DATABASE ?? CHARACTER SET utf8mb4', [name]);
    databases.push(name);
  }
  await run(process.execPath, ['--test', 'tests/integration/mysql.test.mjs'], { TEST_DATABASE_URL: databaseUrl(databases[0]) });

  uploads = await mkdtemp(path.join(os.tmpdir(), 'agrotop-verify-'));
  await cp('uploads', uploads, { recursive: true, force: false });
  await cp('public', '.next/standalone/public', { recursive: true });
  await cp('.next/static', '.next/standalone/.next/static', { recursive: true });
  const listener = createServer();
  listener.listen(0, '127.0.0.1'); await once(listener, 'listening');
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, ['--env-file=.env.local', '.next/standalone/server.js'], {
    env: { ...process.env, DATABASE_URL: databaseUrl(databases[1]), UPLOAD_DIR: uploads, PORT: String(port), HOSTNAME: '127.0.0.1' },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null) break;
    try { ready = (await fetch(origin)).ok; if (ready) break; } catch {}
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  if (!ready) throw new Error('Standalone test server did not start');
  await run(process.execPath, ['scripts/test-dump.mjs'], {
    TEST_DATABASE_URL: databaseUrl(databases[1]), TEST_API_URL: origin, TEST_UPLOAD_DIR: uploads,
    TEST_DUMP_FILE: path.resolve(process.argv[2] || '../Dump20261123.sql'),
  });
  console.log('All local verification passed. Application data was preserved.');
} finally {
  if (server && server.exitCode === null && server.signalCode === null) {
    server.kill('SIGTERM'); await once(server, 'exit');
  }
  for (const name of databases) await connection.query('DROP DATABASE ??', [name]);
  await connection.end();
  if (uploads) await rm(uploads, { recursive: true, force: true });
}
