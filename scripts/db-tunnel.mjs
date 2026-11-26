import './env.mjs';
import { spawn } from 'node:child_process';
import { homedir } from 'node:os';
import path from 'node:path';

function port(value, fallback) {
  const number = Number(value || fallback);
  if (!Number.isInteger(number) || number < 1 || number > 65535) throw new Error('SSH and database ports must be integers between 1 and 65535.');
  return number;
}

const host = process.env.SSH_HOST;
const user = process.env.SSH_USER || 'root';
const databaseHost = process.env.SSH_DB_HOST || '127.0.0.1';
if (!host || !/^[a-zA-Z0-9][a-zA-Z0-9.-]*$/.test(host)) throw new Error('Set SSH_HOST to the SSH server hostname in .env.local.');
if (!/^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(user)) throw new Error('Invalid SSH_USER.');
if (!/^[a-zA-Z0-9][a-zA-Z0-9.-]*$/.test(databaseHost)) throw new Error('Invalid SSH_DB_HOST.');
if (process.env.DATABASE_URL) throw new Error('Clear DATABASE_URL and configure DB_HOST=127.0.0.1 and DB_PORT for the SSH tunnel.');
if (!['127.0.0.1', 'localhost'].includes(process.env.DB_HOST)) throw new Error('DB_HOST must be 127.0.0.1 or localhost when using this tunnel.');
const localPort = port(process.env.DB_PORT, 33306);
const args = ['-N', '-T', '-o', 'StrictHostKeyChecking=yes', '-o', 'ExitOnForwardFailure=yes', '-o', 'ServerAliveInterval=30', '-o', 'ServerAliveCountMax=3',
  '-L', `127.0.0.1:${localPort}:${databaseHost}:${port(process.env.SSH_DB_PORT, 3306)}`, '-p', String(port(process.env.SSH_PORT, 22))];
if (process.env.SSH_KEY_FILE) {
  const key = process.env.SSH_KEY_FILE;
  args.push('-i', key.startsWith('~/') ? path.join(homedir(), key.slice(2)) : key);
}
args.push(`${user}@${host}`);

if (process.argv.includes('--check')) {
  console.log(`Tunnel configuration OK: 127.0.0.1:${localPort} -> ${databaseHost}:${port(process.env.SSH_DB_PORT, 3306)} via ${host}:${port(process.env.SSH_PORT, 22)}`);
} else {
  console.log(`Opening MySQL SSH tunnel on 127.0.0.1:${localPort}. Keep this terminal open. Press Ctrl+C to stop.`);
  console.log('If prompted, enter the SSH account password, not the MySQL password.');
  const child = spawn('ssh', args, { stdio: 'inherit' });
  child.on('error', error => { console.error('Could not start SSH:', error.message); process.exitCode = 1; });
  child.on('exit', (code, signal) => { process.exitCode = signal === 'SIGINT' ? 0 : code ?? 1; });
  process.on('SIGINT', () => child.kill('SIGINT'));
  process.on('SIGTERM', () => child.kill('SIGTERM'));
}
