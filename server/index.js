import { loadConfig } from './config.js';
import { openDb } from './db.js';
import { makeApp } from './app.js';
import { makeStorage } from './storage.js';
import { seedLibrary, seedDemo, ensureAdmin } from './seed.js';

const config = loadConfig();
const db = await openDb(config);
await seedLibrary(db, makeStorage(config));
if (process.argv.includes('--demo')) await seedDemo(db);
await ensureAdmin(db, config.admin);

const server = makeApp({ db, config }).listen(config.port, config.host, (err) => {
  if (err) {
    console.error(err.code === 'EADDRINUSE' ? `Port ${config.port} is in use. Set PORT to another number.` : err);
    process.exit(1);
  }
  console.log(`Pustaka is open at http://localhost:${config.port}`);
  console.log(`Database: ${config.databaseUrl ? 'PostgreSQL server' : 'embedded PostgreSQL'}   Data: ${config.dataDir}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => { await db.close(); process.exit(0); });
    server.closeIdleConnections();
    setTimeout(() => process.exit(0), 4000).unref();
  });
}
