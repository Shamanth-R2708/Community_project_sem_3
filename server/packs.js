import { createHash, createPrivateKey, createPublicKey, sign, verify } from 'node:crypto';
import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import { z } from 'zod';
import { fail, parse, newId } from './http.js';
import * as S from './schemas.js';
import { byteLength } from './content.js';
import { sniff } from './storage.js';
import { UPLOAD_LIMITS } from '../shared/limits.js';

// A content pack is a zip with:
//   manifest.json   everything except the files, plus the SHA-256 of each file
//   signature.json  an Ed25519 signature over the exact bytes of manifest.json
//   files/<sha256>  PDFs, videos and audio
// It travels on a USB stick, so on arrival nothing in it is taken on trust.

const FORMAT = 'pustaka-pack/1';
const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const MAX_UNPACKED = 400 * 1024 * 1024;

export function packIdentity(pem) {
  const privateKey = createPrivateKey(pem);
  const publicKey = createPublicKey(privateKey).export({ type: 'spki', format: 'der' }).toString('base64');
  return { privateKey, publicKey, fingerprint: fingerprintOf(publicKey) };
}
/** Short enough to read out over the phone: "3f2a 91c0 77de 04b8". */
const fingerprintOf = (publicKey) => sha256(Buffer.from(publicKey, 'base64')).slice(0, 16).match(/.{4}/g).join(' ');

export async function makePack({ db, storage, identity, label, chapterIds, user }) {
  const chapters = [];
  const files = {};
  for (const cid of chapterIds) {
    const c = await db.one('SELECT * FROM chapters WHERE id = $1', [cid]);
    if (!c) fail(404, 'not_found');
    // A teacher can carry shared books and their own school's work, no drafts.
    const visible = `chapter_id = $1 AND ((status='published' AND scope='all') OR (status IN ('published','pending') AND ($2 OR school_id = $3)))`;
    const args = [cid, user.role === 'admin', user.school_id];
    const resources = [];
    for (const r of await db.query(`SELECT * FROM resources WHERE ${visible}`, args)) {
      let file = null;
      if (r.file_id) {
        const f = await db.one('SELECT * FROM files WHERE id = $1', [r.file_id]);
        file = { sha256: f.sha256, mime: f.mime, size: f.size };
        files[`files/${f.sha256}`] = [new Uint8Array(await storage.read(f.id)), { level: 0 }];
      }
      resources.push({ id: r.id, kind: r.kind, title: r.title, body: r.body, licence: r.licence, author: r.author_name, version: r.version, file });
    }
    const quizzes = await db.query(
      `SELECT q.id, q.title, q.licence, q.author_name AS author, q.version, v.questions FROM quizzes q
       JOIN quiz_versions v ON v.quiz_id = q.id AND v.version = q.version WHERE ${visible}`, args);
    chapters.push({ id: c.id, grade: c.grade, subject: c.subject_id, number: c.number, title: c.title, summary: c.summary, cover: c.cover, resources, quizzes });
  }
  const manifest = strToU8(JSON.stringify({ format: FORMAT, label, madeAt: new Date().toISOString(), chapters }));
  const signature = sign(null, manifest, identity.privateKey).toString('base64');
  return Buffer.from(zipSync({
    'manifest.json': manifest,
    'signature.json': strToU8(JSON.stringify({ alg: 'Ed25519', publicKey: identity.publicKey, signature })),
    ...files,
  }));
}

const manifestSchema = z.object({
  format: z.literal(FORMAT), label: z.string().max(200), madeAt: z.string().datetime(),
  chapters: z.array(z.object({
    id: S.id, grade: z.number().int().min(1).max(12), subject: S.id, number: z.number().int().min(0).max(999),
    title: S.text(160), summary: S.maybeText(400), cover: z.string().max(40_000).startsWith('<svg').nullable(),
    resources: z.array(z.object({
      id: S.id, kind: z.enum(['book', 'note', 'pdf', 'video', 'audio']), title: S.text(160), body: S.packBody.nullable(),
      licence: z.string().max(120), author: z.string().max(80), version: z.number().int().positive(),
      file: z.object({ sha256: z.string().regex(/^[0-9a-f]{64}$/), mime: z.string().max(60), size: z.number().int().positive() }).nullable(),
    }).refine((x) => (['book', 'note'].includes(x.kind) ? x.body && !x.file : x.file && !x.body), 'kind and content must agree')).max(200),
    quizzes: z.array(z.object({
      id: S.id, title: S.text(160), licence: z.string().max(120), author: z.string().max(80), version: z.number().int().positive(), questions: S.questions,
    })).max(200),
  })).min(1).max(300),
});

/** Opens a pack and proves it is whole and unaltered. Writes nothing. */
export function openPack(bytes) {
  let unpacked = 0;
  let zip;
  try {
    zip = unzipSync(new Uint8Array(bytes), {
      filter: (f) => {
        unpacked += f.originalSize;
        if (unpacked > MAX_UNPACKED) throw new Error('too large');
        return f.name === 'manifest.json' || f.name === 'signature.json' || /^files\/[0-9a-f]{64}$/.test(f.name);
      },
    });
  } catch { fail(400, 'pack_unreadable'); }
  if (!zip['manifest.json'] || !zip['signature.json']) fail(400, 'pack_unreadable');
  let sig, raw, genuine;
  try {
    sig = JSON.parse(strFromU8(zip['signature.json']));
    raw = JSON.parse(strFromU8(zip['manifest.json']));
    const key = createPublicKey({ key: Buffer.from(sig.publicKey, 'base64'), format: 'der', type: 'spki' });
    genuine = key.asymmetricKeyType === 'ed25519' && verify(null, zip['manifest.json'], key, Buffer.from(sig.signature, 'base64'));
  } catch { fail(400, 'pack_unreadable'); }
  if (!genuine) fail(400, 'pack_altered');
  const manifest = parse(manifestSchema, raw);
  for (const f of manifest.chapters.flatMap((c) => c.resources).map((x) => x.file).filter(Boolean)) {
    const data = zip[`files/${f.sha256}`];
    if (!data || data.length !== f.size || sha256(data) !== f.sha256) fail(400, 'pack_altered');
    if (sniff(Buffer.from(data)) !== f.mime || !UPLOAD_LIMITS[f.mime] || f.size > UPLOAD_LIMITS[f.mime].max) fail(400, 'pack_altered');
  }
  return { manifest, zip, publicKey: sig.publicKey, fingerprint: fingerprintOf(sig.publicKey) };
}

/** Adds what is new, updates what came from the same sender, leaves the rest. */
export async function installPack({ db, storage, pack }) {
  const tally = { added: 0, updated: 0, skipped: 0 };
  const decide = (have, item) =>
    !have ? 'added' : have.origin === pack.fingerprint && item.version > have.version ? 'updated' : 'skipped';
  // Bytes go to storage first: a file nobody refers to is harmless, a row
  // pointing at a missing file is not.
  const stored = new Map();
  for (const c of pack.manifest.chapters) for (const x of c.resources) {
    if (!x.file || stored.has(x.file.sha256)) continue;
    const have = await db.one('SELECT id FROM files WHERE sha256 = $1', [x.file.sha256]);
    if (have) { stored.set(x.file.sha256, { id: have.id }); continue; }
    const id = newId();
    await storage.put(id, Buffer.from(pack.zip[`files/${x.file.sha256}`]));
    stored.set(x.file.sha256, { id, isNew: true });
  }
  await db.tx(async (q) => {
    for (const c of pack.manifest.chapters) {
      if (!(await q.one('SELECT 1 FROM subjects WHERE id = $1', [c.subject]))) fail(400, 'pack_unreadable');
      await q.query(
        `INSERT INTO chapters (id, grade, subject_id, number, title, summary, cover) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING`,
        [c.id, c.grade, c.subject, c.number, c.title, c.summary, c.cover]);
      for (const x of c.resources) {
        const what = decide(await q.one('SELECT origin, version FROM resources WHERE id = $1', [x.id]), x);
        tally[what]++;
        if (what === 'skipped') continue;
        let fileId = null;
        if (x.file) {
          const f = stored.get(x.file.sha256);
          fileId = f.id;
          if (f.isNew) {
            await q.query('INSERT INTO files (id, mime, size, sha256) VALUES ($1,$2,$3,$4)', [f.id, x.file.mime, x.file.size, x.file.sha256]);
            f.isNew = false;
          }
        }
        await q.query(
          `INSERT INTO resources (id, chapter_id, kind, title, body, file_id, size, licence, author_name, scope, status, origin, version)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'all','published',$10,$11)
           ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title, body=EXCLUDED.body, file_id=EXCLUDED.file_id, size=EXCLUDED.size,
             licence=EXCLUDED.licence, version=EXCLUDED.version, updated_at=now(), rev=nextval('catalog_rev')`,
          [x.id, c.id, x.kind, x.title, x.body, fileId, x.file?.size ?? byteLength(x.body), x.licence, x.author, pack.fingerprint, x.version]);
      }
      for (const z of c.quizzes) {
        const what = decide(await q.one('SELECT origin, version FROM quizzes WHERE id = $1', [z.id]), z);
        tally[what]++;
        if (what === 'skipped') continue;
        await q.query(
          `INSERT INTO quizzes (id, chapter_id, title, questions, size, licence, author_name, scope, status, origin, version)
           VALUES ($1,$2,$3,$4,$5,$6,$7,'all','published',$8,$9)
           ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title, questions=EXCLUDED.questions, size=EXCLUDED.size,
             licence=EXCLUDED.licence, version=EXCLUDED.version, updated_at=now(), rev=nextval('catalog_rev')`,
          [z.id, c.id, z.title, z.questions.length, byteLength(z.questions), z.licence, z.author, pack.fingerprint, z.version]);
        await q.query('INSERT INTO quiz_versions VALUES ($1,$2,$3)', [z.id, z.version, z.questions]);
      }
    }
  });
  return tally;
}
