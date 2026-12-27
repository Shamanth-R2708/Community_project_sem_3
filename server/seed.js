import { createHash } from 'node:crypto';
import { subjects, chapters, media, readMedia } from '../content/index.js';
import { hashSecret, randomPassword } from './auth.js';
import { byteLength } from './content.js';
import { newId } from './http.js';
import { packBody, questions as questionsSchema } from './schemas.js';
import { grade } from '../shared/grading.js';

const LICENCE = 'CC BY-SA 4.0';
const AUTHOR = 'Pustaka';
const hashOf = (x) => `pustaka:${createHash('sha256').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex').slice(0, 16)}`;

/** Installs the built-in books, and updates them when the app is updated. */
export async function seedLibrary(db, storage) {
  for (const [i, s] of subjects.entries()) {
    await db.query('INSERT INTO subjects (id, name, sort) VALUES ($1,$2,$3) ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, sort=EXCLUDED.sort', [s.id, s.name, i]);
  }
  for (const c of chapters) {
    await db.query(
      `INSERT INTO chapters (id, grade, subject_id, number, title, summary, cover) VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title, summary=EXCLUDED.summary, cover=EXCLUDED.cover, rev=nextval('catalog_rev')
       WHERE (chapters.title, chapters.summary, chapters.cover) IS DISTINCT FROM (EXCLUDED.title, EXCLUDED.summary, EXCLUDED.cover)`,
      [c.id, c.grade, c.subject, c.number, c.title, c.summary, c.cover]);

    const body = packBody.parse(c.book); // the same rules as everybody else's work
    await putResource(db, { id: `${c.id}-book`, chapter: c.id, kind: 'book', title: c.title, body, size: byteLength(body), hash: hashOf(body) });

    const qs = questionsSchema.parse(c.quiz);
    const id = `${c.id}-quiz`;
    const hash = hashOf(qs);
    const have = await db.one('SELECT origin, version FROM quizzes WHERE id = $1', [id]);
    if (have?.origin === hash) continue;
    const version = (have?.version ?? 0) + 1;
    await db.tx(async (q) => {
      await q.query(
        `INSERT INTO quizzes (id, chapter_id, title, questions, size, licence, author_name, scope, status, origin, version)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'all','published',$8,$9)
         ON CONFLICT (id) DO UPDATE SET questions=EXCLUDED.questions, size=EXCLUDED.size, origin=EXCLUDED.origin,
           version=EXCLUDED.version, updated_at=now(), rev=nextval('catalog_rev')`,
        [id, c.id, c.title, qs.length, byteLength(qs), LICENCE, AUTHOR, hash, version]);
      await q.query('INSERT INTO quiz_versions VALUES ($1,$2,$3)', [id, version, qs]);
    });
  }
  for (const m of media) {
    const bytes = readMedia(m);
    const sha = createHash('sha256').update(bytes).digest('hex');
    const hash = hashOf(sha);
    if ((await db.one('SELECT origin FROM resources WHERE id = $1', [m.id]))?.origin === hash) continue;
    const fileId = newId();
    await storage.put(fileId, bytes);
    await db.query('INSERT INTO files (id, mime, size, sha256) VALUES ($1,$2,$3,$4)', [fileId, m.mime, bytes.length, sha]);
    await putResource(db, { id: m.id, chapter: m.chapter, kind: m.kind, title: m.title, body: null, fileId, size: bytes.length, hash });
  }
}

async function putResource(db, r) {
  const have = await db.one('SELECT origin, version FROM resources WHERE id = $1', [r.id]);
  if (have?.origin === r.hash) return;
  await db.query(
    `INSERT INTO resources (id, chapter_id, kind, title, body, file_id, size, licence, author_name, scope, status, origin, version)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'all','published',$10,$11)
     ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title, body=EXCLUDED.body, file_id=EXCLUDED.file_id, size=EXCLUDED.size,
       origin=EXCLUDED.origin, version=EXCLUDED.version, updated_at=now(), rev=nextval('catalog_rev')`,
    [r.id, r.chapter, r.kind, r.title, r.body, r.fileId ?? null, r.size, LICENCE, AUTHOR, r.hash, (have?.version ?? 0) + 1]);
}

/** On an empty install, make one administrator and print the password once. */
export async function ensureAdmin(db, given) {
  if (await db.one(`SELECT 1 FROM users WHERE role = 'admin'`)) return;
  const username = given?.username ?? 'admin';
  const password = given?.password ?? randomPassword();
  await db.query(`INSERT INTO users (id, role, name, username, secret_hash, must_change) VALUES ($1,'admin','Administrator',$2,$3,true)`,
    [newId(), username.toLowerCase(), await hashSecret(password)]);
  if (!given) console.log(`\nFirst administrator:  username ${username}   password ${password}\nYou will be asked to change it. It is not shown again.\n`);
}

// ---- demonstration school: made-up people, real database ----
export const DEMO = { classCode: 'KERE5A', pin: 'mango-fish-kite-drum', teacher: 'savitha', admin: 'headmaster', password: 'pustaka-demo' };

export async function seedDemo(db) {
  if (await db.one(`SELECT 1 FROM schools WHERE id = 'demo-kere'`)) return;
  const pinHash = await hashSecret(DEMO.pin);
  const passHash = await hashSecret(DEMO.password);
  const DAY = 864e5;
  await db.tx(async (q) => {
    await q.query(`INSERT INTO schools (id, name, place) VALUES ('demo-kere',$1,'Hosakere'), ('demo-betta',$2,'Bettadapura')`,
      [{ en: 'Government School, Hosakere', kn: 'ಸರ್ಕಾರಿ ಶಾಲೆ, ಹೊಸಕೆರೆ' }, { en: 'Government School, Bettadapura', kn: 'ಸರ್ಕಾರಿ ಶಾಲೆ, ಬೆಟ್ಟದಪುರ' }]);
    await q.query(`INSERT INTO classes (id, school_id, grade, section, code) VALUES
      ('demo-5a','demo-kere',5,'A','KERE5A'), ('demo-6a','demo-kere',6,'A','KERE6A'), ('demo-7a','demo-betta',7,'A','BETTA7')`);
    const staff = [['demo-admin', 'admin', 'Raghavendra H', DEMO.admin, null], ['demo-savitha', 'teacher', 'Savitha K', DEMO.teacher, 'demo-kere'], ['demo-joseph', 'teacher', 'Joseph D', 'joseph', 'demo-betta']];
    for (const [id, role, name, user, school] of staff) {
      await q.query('INSERT INTO users (id, role, name, username, school_id, secret_hash) VALUES ($1,$2,$3,$4,$5,$6)', [id, role, name, user, school, passHash]);
    }
    await q.query(`INSERT INTO class_teachers VALUES ('demo-5a','demo-savitha'), ('demo-6a','demo-savitha'), ('demo-7a','demo-joseph')`);
    const rolls = {
      'demo-5a': ['Asha Mallappa', 'Basavaraj Patil', 'Chaitra Gowda', 'Farhan Khan', 'Girija Naik', 'Harish Kumar', 'Jyothi Shetty', 'Mary Dsouza'],
      'demo-6a': ['Kavya Hegde', 'Lokesh Naik', 'Nagma Banu', 'Prakash Rao'],
      'demo-7a': ['Ramesh Gowda', 'Shilpa Kotian', 'Tejas Bhat'],
    };
    for (const [cls, names] of Object.entries(rolls)) for (const [i, name] of names.entries()) {
      await q.query(`INSERT INTO users (id, role, name, school_id, class_id, roll_no, secret_hash) VALUES ($1,'student',$2,$3,$4,$5,$6)`,
        [`${cls}-${i + 1}`, name, cls === 'demo-7a' ? 'demo-betta' : 'demo-kere', cls, i + 1, pinHash]);
    }
    // Two weeks of practice for 5A. Each digit is the option chosen (x = blank).
    const work = [
      [2, 'c5-maths-fractions', 9, '11020'], [2, 'c5-maths-fractions', 6, '11121'], [3, 'c5-maths-fractions', 9, '11121'],
      [4, 'c5-maths-fractions', 9, '01020'], [5, 'c5-maths-fractions', 8, '11021'], [6, 'c5-maths-fractions', 8, '1002x'],
      [7, 'c5-maths-fractions', 7, '11121'], [2, 'c5-maths-area', 4, '10121'], [3, 'c5-maths-area', 4, '10111'],
      [4, 'c5-maths-area', 3, '20111'], [5, 'c5-maths-area', 3, '10121'], [7, 'c5-maths-area', 2, '10011'],
      [3, 'c5-evs-water', 3, '02100'], [4, 'c5-evs-water', 2, '02000'], [5, 'c5-evs-water', 2, '02101'], [2, 'c5-evs-water', 1, '02100'],
    ];
    for (const [who, ch, ago, picks] of work) {
      const qs = chapters.find((c) => c.id === ch).quiz;
      const answers = Object.fromEntries([...picks].map((d, i) => [qs[i].id, d]).filter(([, d]) => d !== 'x').map(([k, d]) => [k, Number(d)]));
      const { correct, total } = grade(qs, answers);
      const at = new Date(Date.now() - ago * DAY).toISOString();
      const user = `demo-5a-${who}`;
      await q.query('INSERT INTO attempts (id, user_id, quiz_id, version, answers, correct, total, finished_at) VALUES ($1,$2,$3,1,$4,$5,$6,$7)',
        [newId(), user, `${ch}-quiz`, answers, correct, total, at]);
      await q.query(`INSERT INTO reading VALUES ($1,$2,$3,$3,true,$4) ON CONFLICT DO NOTHING`,
        [user, `${ch}-book`, chapters.find((c) => c.id === ch).book.pages.length, at]);
    }
    await q.query(`INSERT INTO assignments (id, class_id, chapter_id, note, due, created_by) VALUES ('demo-task','demo-5a','c5-evs-water','Read it before we visit the kere.',$1,'demo-savitha')`,
      [new Date(Date.now() + 4 * DAY).toISOString().slice(0, 10)]);
  });
  console.log('Demonstration school added.');
}
