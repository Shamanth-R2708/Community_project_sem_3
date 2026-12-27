import { createReadStream } from 'node:fs';
import { mkdir, readFile, writeFile, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';

// Files are named by an id the server makes up. Names chosen by people never
// reach the disk, so there is no path to escape from.
const SAFE = /^[A-Za-z0-9_-]{1,80}$/;
const check = (id) => { if (!SAFE.test(id)) throw new Error('bad file id'); return id; };

export const makeStorage = (config, db) => (config.s3 ? s3Storage(config.s3) : config.filesInDb ? dbStorage(db) : diskStorage(join(config.dataDir, 'files')));

const PIECE = 1024 * 1024;
/** Files as rows, read a piece at a time so that a video never fills the memory. */
export function dbStorage(db) {
  const part = async (id, from, count) => (await db.one('SELECT substring(bytes FROM $2::int FOR $3::int) AS b FROM file_bytes WHERE id = $1', [check(id), from + 1, count]))?.b;
  async function* pieces(id, start, end) {
    for (let at = start; at <= end; at += PIECE) {
      const b = await part(id, at, Math.min(PIECE, end - at + 1));
      if (!b?.length) return;
      yield Buffer.from(b);
    }
  }
  return {
    // Inside the caller's transaction, if there is one: all of an upload is kept, or none.
    put: async (id, bytes, q = db) => { await q.query('INSERT INTO file_bytes VALUES ($1,$2) ON CONFLICT (id) DO UPDATE SET bytes = EXCLUDED.bytes', [check(id), bytes]); },
    read: async (id) => Buffer.from((await db.one('SELECT bytes FROM file_bytes WHERE id = $1', [check(id)])).bytes),
    stream: async (id, range) => Readable.from(pieces(id, range?.start ?? 0, range?.end ?? Infinity), { objectMode: false }),
    remove: async (id) => { await db.query('DELETE FROM file_bytes WHERE id = $1', [check(id)]); },
  };
}

function diskStorage(dir) {
  const ready = mkdir(dir, { recursive: true });
  return {
    async put(id, bytes) {
      await ready;
      const path = join(dir, check(id));
      await writeFile(`${path}.part`, bytes);
      await rename(`${path}.part`, path); // never leave half a file behind
    },
    read: (id) => readFile(join(dir, check(id))),
    stream: async (id, range) => createReadStream(join(dir, check(id)), range),
    remove: (id) => rm(join(dir, check(id)), { force: true, maxRetries: 5, retryDelay: 100 }),
  };
}

/** For the simulation: nothing it does ever touches the disk. */
export function memoryStorage() {
  const all = new Map();
  return {
    put: async (id, bytes) => { all.set(check(id), bytes); },
    read: async (id) => all.get(id),
    stream: async (id, range) => Readable.from([range ? all.get(id).subarray(range.start, range.end + 1) : all.get(id)]),
    remove: async (id) => { all.delete(id); },
  };
}

// Any S3-compatible store: Cloudflare R2, MinIO, AWS.
function s3Storage({ endpoint, bucket, accessKeyId, secretAccessKey, region }) {
  const client = import('aws4fetch').then(({ AwsClient }) => new AwsClient({ accessKeyId, secretAccessKey, region, service: 's3' }));
  const url = (id) => `${endpoint.replace(/\/$/, '')}/${bucket}/${check(id)}`;
  const call = async (id, init) => {
    const res = await (await client).fetch(url(id), init);
    if (!res.ok) throw new Error(`storage answered ${res.status}`);
    return res;
  };
  return {
    put: async (id, bytes) => { await call(id, { method: 'PUT', body: bytes }); },
    read: async (id) => Buffer.from(await (await call(id)).arrayBuffer()),
    stream: async (id, range) =>
      Readable.fromWeb((await call(id, range ? { headers: { range: `bytes=${range.start}-${range.end}` } } : undefined)).body),
    remove: async (id) => { await call(id, { method: 'DELETE' }); },
  };
}

const VIDEO_BRANDS = ['isom', 'iso2', 'iso4', 'iso5', 'iso6', 'mp41', 'mp42', 'avc1', 'M4V ', 'MSNV', 'dash', '3gp4', '3gp5', '3gp6', 'mmp4'];
/** What the bytes really are, whatever the file was called. */
export function sniff(b) {
  const at = (o, s) => b.subarray(o, o + s.length).toString('latin1') === s;
  if (at(0, '%PDF-')) return 'application/pdf';
  if (at(0, '\x89PNG\r\n\x1a\n')) return 'image/png';
  if (at(0, '\xff\xd8\xff')) return 'image/jpeg';
  if (at(0, 'GIF87a') || at(0, 'GIF89a')) return 'image/gif';
  if (at(0, 'RIFF') && at(8, 'WEBP')) return 'image/webp';
  // iPhone photos (HEIC) use the same container as MP4, so look at the brand.
  if (at(4, 'ftyp') && VIDEO_BRANDS.includes(b.subarray(8, 12).toString('latin1'))) return 'video/mp4';
  if (at(0, '\x1a\x45\xdf\xa3') && b.subarray(0, 64).includes('webm')) return 'video/webm';
  return null;
}
