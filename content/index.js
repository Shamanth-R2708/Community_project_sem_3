import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { teaches, GRADES, subjectsFor } from '../shared/subjects.js';
import { t } from './build.js';
import fractions from './chapters/maths5-fractions.js';
import area from './chapters/maths5-area.js';
import water from './chapters/evs5-water.js';
import seeds from './chapters/evs5-seeds.js';
import ratio from './chapters/maths6-ratio.js';
import magnets from './chapters/science6-magnets.js';
import integers from './chapters/maths7-integers.js';
import leaves from './chapters/science7-leaves.js';

// The example lessons. Most are plain data in classes/class-NN.json; see the
// README beside this file. Eight longer ones, with activities to touch, are in
// chapters/. Both become the same thing here.
const read = (n) => JSON.parse(readFileSync(new URL(`./classes/class-${String(n).padStart(2, '0')}.json`, import.meta.url), 'utf8'));
/** ["english", "kannada"] is text in both languages; a plain string is just itself. */
const text = (x) => (Array.isArray(x) ? t(x[0], x[1]) : x);
const film = (id, slides) => ({ id: `${id}-film`, kind: 'anim', title: t('Animated lesson', 'ಚಲಿಸುವ ಚಿತ್ರಪಾಠ'), slides });

function fromData(grade, l) {
  const id = `c${grade}-${l.subject}`;
  return {
    id, grade, subject: l.subject, title: text(l.title), summary: text(l.summary), cover: l.cover,
    body: {
      pages: l.pages.map((p) => ({ title: text(p.title), blocks: [{ type: 'art', art: p.art }, ...p.text.map((x) => ({ type: 'p', text: text(x) }))] })),
      words: (l.words ?? []).map(([word, en, kn]) => ({ word, en, kn })),
    },
    // In the file the right answer comes first, which is easy to check. Here it
    // moves to a place that depends only on the question number.
    quiz: l.quiz.map((q, i) => {
      const answer = (i * 2 + grade + l.subject.length) % 3;
      const options = q.wrong.map(text);
      options.splice(answer, 0, text(q.right));
      return { id: `q${i + 1}`, text: text(q.q), options, answer, ...(q.why ? { why: text(q.why) } : {}) };
    }),
    media: [film(id, l.pages.flatMap((p) => p.text.map((x) => ({ art: p.art, text: text(x) }))))],
  };
}

/** The longer lessons already have drawings; the film shows them with the words. */
function fromChapter(c, media = []) {
  const plain = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.replace(/\*\*/g, '').replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1')]));
  const slides = c.book.pages.flatMap((p) => {
    const svg = p.blocks.find((b) => b.type === 'figure')?.svg ?? c.cover;
    return p.blocks.filter((b) => b.type === 'p').map((b) => ({ svg, text: plain(b.text) }));
  });
  return { id: c.id, grade: c.grade, subject: c.subject, title: c.title, summary: c.summary, cover: c.cover, body: c.book, quiz: c.quiz, media: [...media, film(c.id, slides)] };
}
const clip = (id, file, en, kn) => ({ id, kind: 'video', file, mime: 'video/mp4', title: t(en, kn) });

export const books = [
  ...GRADES.flatMap((g) => read(g).lessons.map((l) => fromData(g, l))),
  fromChapter(fractions, [clip('c5-maths-fractions-video', 'fractions.mp4', 'Cutting the holige', 'ಹೋಳಿಗೆ ಕತ್ತರಿಸೋಣ')]),
  fromChapter(area),
  fromChapter(water, [clip('c5-evs-water-video', 'water-cycle.mp4', 'The journey of a drop', 'ಒಂದು ಹನಿಯ ಪಯಣ')]),
  ...[seeds, ratio, magnets, integers, leaves].map((c) => fromChapter(c)),
];
for (const b of books) if (!teaches(b.grade, b.subject)) throw new Error(`${b.id}: Class ${b.grade} has no ${b.subject}`);
for (const g of GRADES) for (const s of subjectsFor(g)) if (!books.some((b) => b.grade === g && b.subject === s)) throw new Error(`Class ${g} ${s} has no example lesson`);

export const mediaPath = (file) => fileURLToPath(new URL(`./media/${file}`, import.meta.url));
export const readMedia = (file) => readFileSync(mediaPath(file));
