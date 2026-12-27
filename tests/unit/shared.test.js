import test from 'node:test';
import assert from 'node:assert/strict';
import { grade } from '../../shared/grading.js';
import { earnedStamps, dayOf } from '../../shared/stamps.js';
import { pick } from '../../shared/languages.js';
import { books } from '../../content/index.js';
import { PROP_NAMES } from '../../web/src/ui/art.js';
import { lessonBody, questions } from '../../server/schemas.js';

const qs = [{ id: 'a', answer: 1 }, { id: 'b', answer: 0 }];

test('grading counts blanks and nonsense as wrong', () => {
  assert.equal(grade(qs, { a: 1, b: 0 }).correct, 2);
  assert.equal(grade(qs, { a: 1 }).correct, 1);
  assert.equal(grade(qs, { a: '1', b: null, zzz: 0 }).correct, 0);
  assert.equal(grade(qs, undefined).total, 2);
});

test('stamps reward trying again and coming back', () => {
  const at = (d, quizId, correct, subject = 'maths') => ({ quizId, subject, correct, total: 5, at: `2026-06-0${d}T05:00:00Z` });
  assert.deepEqual(earnedStamps({ attempts: [], reading: [] }), []);
  assert.ok(earnedStamps({ attempts: [at(1, 'q', 2), at(2, 'q', 4)], reading: [] }).includes('tried-again'));
  assert.ok(!earnedStamps({ attempts: [at(2, 'q', 2), at(1, 'q', 4)], reading: [] }).includes('tried-again'), 'a worse retake earns nothing');
  assert.ok(earnedStamps({ attempts: [1, 2, 3, 4, 5].map((d) => at(d, 'q', 1)), reading: [] }).includes('five-days'));
  assert.ok(earnedStamps({ attempts: ['maths', 'evs', 'science'].map((s, i) => at(1, s, 3, s)), reading: [] }).includes('three-subjects'));
});

test('a school day is an Indian day', () => {
  assert.equal(dayOf('2026-06-01T19:00:00Z'), '2026-06-02');
  assert.equal(dayOf('2026-06-01T18:00:00Z'), '2026-06-01');
});

test('missing translations fall back instead of showing nothing', () => {
  assert.equal(pick({ en: 'x' }, 'kn'), 'x');
  assert.equal(pick(null, 'kn'), '');
});

test('every built-in lesson is complete', () => {
  // Kannada and Sanskrit lessons may be in one language; everything else is in two.
  const walk = (v, path) => {
    if (v && typeof v === 'object') {
      if ('en' in v && !('word' in v) || 'kn' in v && !('word' in v)) assert.ok(v.en?.trim() && v.kn?.trim(), `${path} needs both languages`);
      else for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
    }
  };
  for (const c of books) {
    walk({ title: c.title, summary: c.summary, body: c.body, quiz: c.quiz, media: c.media }, c.id);
    lessonBody.parse(c.body);
    assert.equal(questions.parse(c.quiz).length, 5, c.id);
    const used = [...JSON.stringify(c.body).matchAll(/\[\[([a-z-]+)\|/g)].map((m) => m[1]);
    for (const id of used) assert.ok(c.body.glossary?.[id], `${c.id}: no meaning for "${id}"`);
    for (const id of Object.keys(c.body.glossary ?? {})) assert.equal(used.filter((u) => u === id).length % 2, 0, `${c.id}: "${id}" is marked in one language only`);
  }
});

test('the right answer is not always in the same place', () => {
  for (const c of books) assert.ok(new Set(c.quiz.map((q) => q.answer)).size > 1, c.id);
});

test('every drawing a lesson names exists', () => {
  const lines = books.flatMap((b) => [b.cover, ...b.body.pages.flatMap((p) => p.blocks.filter((x) => x.type === 'art').map((x) => x.art))]).filter((l) => l && !l.startsWith('<svg'));
  assert.ok(lines.length > 100);
  for (const l of lines) for (const name of l.replace(/'[^']*'/g, '').split(/\s+/).filter((x) => x && !/^grid:\d+x\d+$/.test(x))) assert.ok(PROP_NAMES.includes(name.replace(/\*\d+$/, '')), `"${name}" in "${l}"`);
});
