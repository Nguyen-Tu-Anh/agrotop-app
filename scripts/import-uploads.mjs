import './env.mjs';
import path from 'node:path';
import { cp, mkdir, stat, lstat } from 'node:fs/promises';
import { uploadRoot } from '../src/server/uploads.mjs';

const source = path.resolve(process.argv[2] || '../agrotop-master/uploads');
const destination = uploadRoot();
if (source === destination || destination.startsWith(source + path.sep) || source.startsWith(destination + path.sep)) throw new Error('Source and destination must be separate directories.');
if (!(await stat(source)).isDirectory()) throw new Error('Source is not a directory.');
await mkdir(destination, { recursive: true });
await cp(source, destination, { recursive: true, force: false, errorOnExist: false,
  dereference: false, filter: async file => !(await lstat(file)).isSymbolicLink() });
console.log(`Copied uploads to ${destination}. Existing files were preserved.`);
