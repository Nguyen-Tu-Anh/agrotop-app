import './env.mjs';
import { register } from '../src/server/auth.mjs';
import { closeDatabase } from '../src/server/db.mjs';

try {
  if (!process.env.ADMIN_USER || !process.env.ADMIN_PASSWORD) throw new Error('Set ADMIN_USER and ADMIN_PASSWORD in .env.local or in the shell.');
  await register({ userName: process.env.ADMIN_USER, password: process.env.ADMIN_PASSWORD }, 'ADMIN');
  console.log('Administrator created.');
} catch (error) {
  console.error('Could not create administrator:', error.code || error.message);
  process.exitCode = 1;
} finally { await closeDatabase(); }
