import './env.mjs';
import { cleanupTempImages } from '../src/server/uploads.mjs';
console.log(`Removed ${await cleanupTempImages()} temporary image folders older than 24 hours.`);
