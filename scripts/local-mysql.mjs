import './env.mjs';
import { spawn } from 'node:child_process';
import { access, readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { databaseConfig } from '../src/server/db.mjs';

const action = process.argv[2] || 'start';
if (!['start', 'stop', 'status'].includes(action)) throw new Error('Use start, stop or status.');
const root = path.resolve('.local/mysql');
const data = path.join(root, 'data');
const config = databaseConfig();
if (!['127.0.0.1', 'localhost'].includes(config.host)) throw new Error('This helper only manages a local MySQL server.');
await access(data).catch(() => { throw new Error('Local MySQL data is not prepared. Use Docker Compose and db:restore as described in README.md.'); });

async function status() {
  let connection;
  try {
    connection = await mysql.createConnection({ ...config, connectTimeout: 1000 });
    const [[row]] = await connection.query('SELECT @@datadir AS directory');
    if (await realpath(row.directory) !== await realpath(data)) throw new Error('The configured MySQL server belongs to another data directory. No action was taken.');
    return true;
  } catch (error) {
    if (['ECONNREFUSED', 'ENOENT'].includes(error.code)) return false;
    throw error;
  } finally { await connection?.end(); }
}

if (action === 'stop') {
  if (await status()) {
    const pid = Number((await readFile(path.join(root, 'mysql.pid'), 'utf8')).trim());
    if (!Number.isSafeInteger(pid) || pid <= 1) throw new Error('Invalid local MySQL PID');
    process.kill(pid, 'SIGTERM');
    let stopped = false;
    for (let attempt = 0; attempt < 120; attempt++) {
      try { process.kill(pid, 0); }
      catch (error) { if (error.code === 'ESRCH') { stopped = true; break; } throw error; }
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    if (!stopped) throw new Error('MySQL has not finished shutting down. Check the server log.');
    console.log('Local MySQL stopped.');
  } else console.log('Local MySQL is already stopped.');
} else if (await status()) {
  console.log(`Local MySQL is running on port ${config.port}.`);
} else if (action === 'status') {
  console.log('Local MySQL is stopped.');
  process.exitCode = 1;
} else {
  const candidates = [process.env.MYSQL_SERVER_BIN, '/usr/local/mysql/bin/mysqld', '/opt/homebrew/opt/mysql/bin/mysqld', '/opt/homebrew/opt/mysql@8.4/bin/mysqld', '/usr/sbin/mysqld'].filter(Boolean);
  let binary;
  for (const candidate of candidates) {
    try { binary = await realpath(candidate); break; } catch {}
  }
  if (!binary) throw new Error('Cannot find mysqld. Set MYSQL_SERVER_BIN or use Docker Compose.');
  const child = spawn(binary, ['--no-defaults', `--basedir=${path.dirname(path.dirname(binary))}`, `--datadir=${data}`,
    `--socket=${path.join(root, 'mysql.sock')}`, `--port=${config.port}`, '--bind-address=127.0.0.1', '--mysqlx=OFF',
    `--pid-file=${path.join(root, 'mysql.pid')}`, `--log-error=${path.join(root, 'server.log')}`], { detached: true, stdio: 'ignore' });
  child.on('error', error => { console.error('MySQL startup failed:', error.message); process.exitCode = 1; });
  child.unref();
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 250));
    if (await status()) { ready = true; break; }
  }
  if (!ready) throw new Error(`MySQL did not become ready. See ${path.join(root, 'server.log')}`);
  console.log(`Local MySQL started on port ${config.port}.`);
}
