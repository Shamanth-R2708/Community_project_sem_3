import { percent, PASS } from './grading.js';

// Stamps reward coming back and trying again, not only being right first time.
export const STAMPS = ['first-book', 'first-quiz', 'tried-again', 'full-marks', 'five-books', 'three-subjects', 'five-days'];

/** The school day in India, whatever the clock zone of the device or server. */
export const dayOf = (iso) => new Date(new Date(iso).getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);

/**
 * attempts: [{ quizId, subject, correct, total, at }], reading: [{ resourceId, done, at }]
 */
export function earnedStamps({ attempts, reading }) {
  const got = new Set();
  const done = reading.filter((r) => r.done);
  if (done.length >= 1) got.add('first-book');
  if (done.length >= 5) got.add('five-books');
  if (attempts.length) got.add('first-quiz');

  const best = new Map();
  const passed = new Set();
  for (const a of [...attempts].sort((x, y) => new Date(x.at) - new Date(y.at))) {
    const p = percent(a.correct, a.total);
    if (best.has(a.quizId) && p > best.get(a.quizId)) got.add('tried-again');
    best.set(a.quizId, Math.max(p, best.get(a.quizId) ?? 0));
    if (p === 100) got.add('full-marks');
    if (p >= PASS && a.subject) passed.add(a.subject);
  }
  if (passed.size >= 3) got.add('three-subjects');

  if (activeDays({ attempts, reading }).length >= 5) got.add('five-days');
  return STAMPS.filter((s) => got.has(s));
}

export function activeDays({ attempts, reading }) {
  return [...new Set([...attempts, ...reading].map((x) => dayOf(x.at)))].sort();
}
