import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig } from './config.js';
import { openDb } from './db.js';
import { makeStorage } from './storage.js';
import { seedLibrary, seedDemo } from './seed.js';

const config = loadConfig();
if (process.argv.includes('--reset')) {
  if (config.databaseUrl) throw new Error('--reset only clears the embedded database');
  // Only the two things this app made; never the whole folder.
  for (const name of ['db', 'files']) rmSync(join(config.dataDir, name), { recursive: true, force: true });
  console.log(`Cleared ${config.dataDir}`);
} else {
  const db = await openDb(config);
  await seedLibrary(db, makeStorage(config));
  if (process.argv.includes('--demo')) await seedDemo(db);
  await db.close();
}
