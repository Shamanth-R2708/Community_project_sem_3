import { readdirSync, readFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIGRATIONS = join(dirname(fileURLToPath(import.meta.url)), 'migrations');

/**
 * One small interface over two engines: a full PostgreSQL server when
 * DATABASE_URL is set, otherwise PGlite (PostgreSQL compiled to WebAssembly,
 * running inside this process). The SQL is the same for both.
 */
export async function openDb({ databaseUrl, dataDir, memory, snapshot }) {
  const db = databaseUrl && !memory ? await openServer(databaseUrl) : await openEmbedded(memory ? null : dataDir, snapshot);
  await migrate(db);
  return db;
}

const PRACTICE = /^practice_[0-9a-f]+$/;
/** An empty school of its own inside the same PostgreSQL server: other tables, other files, gone when closed. */
export async function openPractice(databaseUrl, main, id) {
  const schema = `practice_${id}`;
  if (!PRACTICE.test(schema)) throw new Error('bad practice id');
  await main.exec(`CREATE SCHEMA ${schema}`);
  const db = await openServer(databaseUrl, schema);
  await migrate(db);
  return { ...db, close: async () => { await db.close(); await main.exec(`DROP SCHEMA ${schema} CASCADE`); } };
}
/** After a power cut some may be left over. */
export async function dropPractices(main) {
  for (const { name } of await main.query("SELECT nspname AS name FROM pg_namespace WHERE nspname LIKE 'practice%'")) if (PRACTICE.test(name)) await main.exec(`DROP SCHEMA ${name} CASCADE`);
}

const helpers = (query) => ({
  query,
  one: async (sql, params) => (await query(sql, params))[0] ?? null,
});

async function openServer(connectionString, schema) {
  const { default: pg } = await import('pg');
  pg.types.setTypeParser(20, Number); // bigint -> number: counts and revs only
  pg.types.setTypeParser(1082, (v) => v); // keep DATE as 'YYYY-MM-DD'
  const pool = new pg.Pool({ connectionString, max: schema ? 3 : 10, ...(schema ? { options: `-c search_path=${schema}` } : {}) });
  pool.on('error', (e) => console.error('database connection lost:', e.message)); // the pool opens another
  const run = (client) => async (sql, params = []) => (await client.query(sql, params.map(encode))).rows;
  return {
    ...helpers(run(pool)),
    exec: (sql) => pool.query(sql),
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const out = await fn(helpers(run(client)));
        await client.query('COMMIT');
        return out;
      } catch (e) {
        await client.query('ROLLBACK');
        throw e;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

async function openEmbedded(dataDir, snapshot) {
  const { PGlite, types } = await import('@electric-sql/pglite');
  if (dataDir) mkdirSync(dataDir, { recursive: true });
  const lite = await PGlite.create({
    dataDir: dataDir ? join(dataDir, 'db') : undefined,
    loadDataDir: snapshot,
    parsers: { [types.INT8]: Number, [types.DATE]: (v) => v },
  });
  const run = (c) => async (sql, params = []) => (await c.query(sql, params)).rows;
  return {
    ...helpers(run(lite)),
    exec: (sql) => lite.exec(sql),
    tx: (fn) => lite.transaction((t) => fn(helpers(run(t)))),
    dump: () => lite.dumpDataDir('none'),
    close: () => lite.close(),
  };
}

// node-postgres would turn a JS array into a Postgres array, but every array
// we store is JSON.
const encode = (v) => (v !== null && typeof v === 'object' && !(v instanceof Date) && !ArrayBuffer.isView(v) ? JSON.stringify(v) : v);

async function migrate(db) {
  await db.exec('CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY, at timestamptz NOT NULL DEFAULT now())');
  const done = new Set((await db.query('SELECT name FROM migrations')).map((r) => r.name));
  for (const name of readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(name)) continue;
    const sql = readFileSync(join(MIGRATIONS, name), 'utf8');
    await db.exec(`BEGIN;\n${sql}\nINSERT INTO migrations (name) VALUES ('${name}');\nCOMMIT;`);
  }
}
