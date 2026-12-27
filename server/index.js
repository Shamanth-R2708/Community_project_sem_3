import { createServer } from 'node:http';
import { loadConfig } from './config.js';
import { openDb } from './db.js';
import { makeApp } from './app.js';
import { makeStorage } from './storage.js';
import { seedLibrary } from './seed.js';

const config = loadConfig();
const db = await openDb(config);
const storage = makeStorage(config, db);
await seedLibrary(db, storage);

const { app, upgrade, close } = makeApp({ db, config, storage });
const server = createServer(app).on('upgrade', upgrade);
server.on('error', (err) => {
  console.error(err.code === 'EADDRINUSE' ? `Port ${config.port} is in use. Pustaka may already be running. To use another port, set PORT.` : err);
  process.exit(1);
});
server.listen(config.port, config.host, () => {
  console.log(`\n  Pustaka is open at http://localhost:${config.port}\n`);
  console.log(`  Database: ${config.databaseUrl ? 'PostgreSQL server' : 'built in'}\n  Data: ${config.dataDir}\n  Press Ctrl+C to stop.\n`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    setTimeout(() => process.exit(0), 4000).unref();
    await close();
    server.close(async () => { await db.close(); process.exit(0); });
    server.closeIdleConnections();
  });
}
