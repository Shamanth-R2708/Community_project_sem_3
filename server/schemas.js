import { z } from 'zod';
import { QUIZ, CODE, cleanCode } from '../shared/limits.js';
import { GRADES } from '../shared/subjects.js';

export const id = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/);
// NFC, so that pasted Kannada, Sanskrit and Hindi compare and search the same
// however the letters were typed. Joiners inside the text are left alone.
const line = (max) => z.string().transform((s) => s.normalize('NFC').trim()).pipe(z.string().min(1).max(max));
/** One string in any script, or the same text in several languages. */
export const text = (max) => z.union([line(max), z.record(z.enum(['en', 'kn', 'sa', 'hi']), line(max)).or(z.partialRecord(z.enum(['en', 'kn', 'sa', 'hi']), line(max)))]);

export const grade = z.coerce.number().int().refine((g) => GRADES.includes(g));
export const personName = line(60);
export const username = z.string().transform((s) => s.normalize('NFKC').trim().toLowerCase()).pipe(z.string().regex(/^[\p{L}\p{M}\p{N}._-]{3,30}$/u, 'username'));
export const accessCode = z.string().transform(cleanCode).pipe(z.string().regex(CODE, 'code'));
// Young children type these on shared keyboards. Five wrong tries lock the
// account for a few minutes, which is what protects a short password.
export const studentPassword = z.string().min(4, 'short4').max(100);
export const teacherPassword = z.string().min(8, 'short8').max(100);

const question = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  text: text(500),
  options: z.array(text(200)).length(QUIZ.options, 'options'),
  answer: z.number().int().min(0).max(QUIZ.options - 1),
  why: text(600).nullish(),
});
export const questions = z.array(question).min(QUIZ.min, 'count').max(QUIZ.max, 'count')
  .refine((qs) => new Set(qs.map((q) => q.id)).size === qs.length, 'ids');

const block = z.discriminatedUnion('type', [
  z.object({ type: z.literal('p'), text: text(4000) }),
  z.object({ type: z.literal('h'), text: text(200) }),
  z.object({ type: z.literal('tip'), text: text(1000) }),
  z.object({ type: z.literal('art'), art: z.string().max(200) }),
  z.object({ type: z.literal('figure'), svg: z.string().max(40_000).startsWith('<svg'), caption: text(300) }),
  z.object({ type: z.literal('try'), widget: z.string().max(40), props: z.record(z.string(), z.union([z.string(), z.number()])).default({}) }),
]);
/** Built-in lessons. The seed goes through this, so a slip in a file is caught. */
export const lessonBody = z.object({
  pages: z.array(z.object({ title: text(200), blocks: z.array(block).min(1).max(40) })).min(1).max(20),
  glossary: z.record(id, z.object({ word: text(80), meaning: text(400) })).default({}),
  words: z.array(z.object({ word: line(60), en: line(80).optional(), kn: line(80).optional() })).default([]),
});
export const slides = z.array(z.object({ art: z.string().max(200).optional(), svg: z.string().max(40_000).startsWith('<svg').optional(), text: text(1200) })).min(2).max(40);

export const syncItems = z.object({
  items: z.array(z.discriminatedUnion('kind', [
    z.object({
      kind: z.literal('attempt'), id: z.string().uuid(), quizId: id, version: z.number().int().positive(),
      answers: z.record(z.string().max(40), z.number().int().min(0).max(10)), at: z.string().datetime(),
    }),
    z.object({
      kind: z.literal('reading'), id: z.string().max(80), bookId: id, page: z.number().int().min(0).max(5000),
      pages: z.number().int().min(1).max(5000), done: z.boolean(), at: z.string().datetime(),
    }),
  ])).max(100),
});
