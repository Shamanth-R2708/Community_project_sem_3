import { readdirSync, readFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIGRATIONS = join(dirname(fileURLToPath(import.meta.url)), 'migrations');

/**
 * One small interface over two engines: a full PostgreSQL server when
 * DATABASE_URL is set, otherwise PGlite (PostgreSQL compiled to WebAssembly,
 * running inside this process). The SQL is the same for both.
 */
export async function openDb({ databaseUrl, dataDir }) {
  const db = databaseUrl ? await openServer(databaseUrl) : await openEmbedded(dataDir);
  await migrate(db);
  return db;
}

const helpers = (query) => ({
  query,
  one: async (sql, params) => (await query(sql, params))[0] ?? null,
});

async function openServer(connectionString) {
  const { default: pg } = await import('pg');
  pg.types.setTypeParser(20, Number); // bigint -> number: counts and revs only
  pg.types.setTypeParser(1082, (v) => v); // keep DATE as 'YYYY-MM-DD'
  const pool = new pg.Pool({ connectionString, max: 10 });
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

async function openEmbedded(dataDir) {
  const { PGlite, types } = await import('@electric-sql/pglite');
  if (dataDir) mkdirSync(dataDir, { recursive: true });
  const lite = await PGlite.create({
    dataDir: dataDir ? join(dataDir, 'db') : undefined,
    parsers: { [types.INT8]: Number, [types.DATE]: (v) => v },
  });
  const run = (c) => async (sql, params = []) => (await c.query(sql, params)).rows;
  return {
    ...helpers(run(lite)),
    exec: (sql) => lite.exec(sql),
    tx: (fn) => lite.transaction((t) => fn(helpers(run(t)))),
    close: () => lite.close(),
  };
}

// node-postgres would turn a JS array into a Postgres array, but every array we
// store is JSON. For `= ANY($1::text[])` pass textArray([...]) instead.
export const textArray = (v) => `{${v.map((s) => `"${String(s).replace(/(["\\])/g, '\\$1')}"`).join(',')}}`;
const encode = (v) => (v !== null && typeof v === 'object' && !(v instanceof Date) ? JSON.stringify(v) : v);

async function migrate(db) {
  await db.exec('CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY, at timestamptz NOT NULL DEFAULT now())');
  const done = new Set((await db.query('SELECT name FROM migrations')).map((r) => r.name));
  for (const name of readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(name)) continue;
    const sql = readFileSync(join(MIGRATIONS, name), 'utf8');
    await db.exec(`BEGIN;\n${sql}\nINSERT INTO migrations (name) VALUES ('${name}');\nCOMMIT;`);
  }
}
