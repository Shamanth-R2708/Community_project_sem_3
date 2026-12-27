import { createHash } from 'node:crypto';
import { books, readMedia } from '../content/index.js';
import { newId } from './http.js';
import { byteLength } from './routes/teach.js';
import { lessonBody, slides, questions as questionsSchema } from './schemas.js';

const AUTHOR = 'Pustaka';
const hashOf = (x) => createHash('sha256').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex').slice(0, 20);
const json = JSON.stringify;

/**
 * Installs the example lessons, and updates them when the files in content/
 * change. Everything passes through the same rules as a teacher's own work.
 */
export async function seedLibrary(db, storage) {
  await db.query('INSERT INTO school (epoch) VALUES ($1) ON CONFLICT DO NOTHING', [newId()]);
  const have = async (table) => new Map((await db.query(`SELECT id, origin, version FROM ${table} WHERE origin IS NOT NULL`)).map((r) => [r.id, r]));
  const old = { books: await have('books'), quizzes: await have('quizzes'), media: await have('media') };
  const next = (table, id) => (old[table].get(id)?.version ?? 0) + 1;

  for (const b of books) {
    let where = b.id;
    try {
      const body = lessonBody.parse(b.body);
      const hash = hashOf([b.title, b.summary, b.cover, b.grade, b.subject, body]);
      if (old.books.get(b.id)?.origin !== hash) {
        await db.query(
          `INSERT INTO books (id, grade, subject, title, summary, cover, kind, body, size, author_name, origin, version)
           VALUES ($1,$2,$3,$4,$5,$6,'lesson',$7,$8,$9,$10,$11)
           ON CONFLICT (id) DO UPDATE SET grade=EXCLUDED.grade, subject=EXCLUDED.subject, title=EXCLUDED.title, summary=EXCLUDED.summary, cover=EXCLUDED.cover,
             body=EXCLUDED.body, size=EXCLUDED.size, origin=EXCLUDED.origin, version=EXCLUDED.version, removed=false, updated_at=now(), rev=nextval('catalog_rev')`,
          [b.id, b.grade, b.subject, json(b.title), json(b.summary), b.cover, json(body), byteLength(body), AUTHOR, hash, next('books', b.id)]);
      }

      where = `${b.id} quiz`;
      const qs = questionsSchema.parse(b.quiz);
      const quizId = `${b.id}-quiz`, qHash = hashOf([b.title, qs]);
      if (old.quizzes.get(quizId)?.origin !== qHash) {
        const v = next('quizzes', quizId);
        await db.tx(async (q) => {
          await q.query(
            `INSERT INTO quizzes (id, book_id, title, questions, size, author_name, origin, version) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
             ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title, questions=EXCLUDED.questions, size=EXCLUDED.size, origin=EXCLUDED.origin,
               version=EXCLUDED.version, removed=false, updated_at=now(), rev=nextval('catalog_rev')`,
            [quizId, b.id, json(b.title), qs.length, byteLength(qs), AUTHOR, qHash, v]);
          await q.query('INSERT INTO quiz_versions VALUES ($1,$2,$3)', [quizId, v, json(qs)]);
        });
      }

      where = `${b.id} media`;
      for (const m of b.media) {
        const mBody = m.kind === 'anim' ? { slides: slides.parse(m.slides) } : null;
        const bytes = mBody ? null : readMedia(m.file);
        const hash = hashOf(mBody ? [m.title, mBody] : [m.title, createHash('sha256').update(bytes).digest('hex')]);
        if (old.media.get(m.id)?.origin === hash) continue;
        let fileId = null;
        if (bytes) {
          fileId = newId();
          await storage.put(fileId, bytes);
          await db.query('INSERT INTO files (id, mime, size, sha256) VALUES ($1,$2,$3,$4)', [fileId, m.mime, bytes.length, createHash('sha256').update(bytes).digest('hex')]);
        }
        await db.query(
          `INSERT INTO media (id, book_id, kind, title, body, file_id, size, author_name, origin, version) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
           ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title, body=EXCLUDED.body, file_id=EXCLUDED.file_id, size=EXCLUDED.size, origin=EXCLUDED.origin,
             version=EXCLUDED.version, removed=false, updated_at=now(), rev=nextval('catalog_rev')`,
          [m.id, b.id, m.kind, json(m.title), mBody && json(mBody), fileId, bytes ? bytes.length : byteLength(mBody), AUTHOR, hash, next('media', m.id)]);
      }
    } catch (e) {
      throw new Error(`content: ${where} is not right`, { cause: e });
    }
  }
}
