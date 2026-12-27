// Empties the built-in database and the uploaded files, for when nobody can
// sign in any more to use the red button. Stop the app first.
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig } from './config.js';

const config = loadConfig();
if (config.databaseUrl) throw new Error('This only clears the built-in database');
for (const name of ['db', 'files']) rmSync(join(config.dataDir, name), { recursive: true, force: true }); // only what this app made
console.log(`Cleared ${config.dataDir}`);
