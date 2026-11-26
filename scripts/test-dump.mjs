import { spawn } from 'node:child_process';
import { access } from 'node:fs/promises';
import path from 'node:path';

if (!process.env.TEST_DATABASE_URL) throw new Error('Set TEST_DATABASE_URL to an empty local agrotop_test_... database.');
const dump = path.resolve(process.env.TEST_DUMP_FILE || process.argv[2] || '../Dump20261123.sql');
await access(dump);
const child = spawn(process.execPath, ['--test', 'tests/integration/mysql.test.mjs'], {
  stdio: 'inherit', env: { ...process.env, TEST_DUMP_FILE: dump },
});
child.on('exit', code => { process.exitCode = code ?? 1; });
