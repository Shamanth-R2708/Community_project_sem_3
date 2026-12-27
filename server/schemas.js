import { z } from 'zod';
import { LANG_CODES } from '../shared/languages.js';
import { PIN_PICTURES } from '../shared/pins.js';

export const id = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/);
const langShape = (max) => z.object(Object.fromEntries(LANG_CODES.map((c) => [c, z.string().trim().max(max).optional()])));
/** Text in at least one language. */
export const text = (max) => langShape(max)
  .transform((t) => Object.fromEntries(Object.entries(t).filter(([, v]) => v)))
  .refine((t) => Object.keys(t).length > 0, 'needs text in at least one language');
export const maybeText = (max) => langShape(max).transform((t) => Object.fromEntries(Object.entries(t).filter(([, v]) => v)));

const webp = z.string().max(400_000).regex(/^data:image\/webp;base64,UklGR[A-Za-z0-9+/=]+$/, 'must be a WebP picture');

export const block = z.discriminatedUnion('type', [
  z.object({ type: z.literal('p'), text: text(4000) }),
  z.object({ type: z.literal('h'), text: text(200) }),
  z.object({ type: z.literal('tip'), text: text(1000) }),
  z.object({ type: z.literal('image'), src: webp, caption: maybeText(300) }),
]);
// Drawings and activities come with the built-in books and signed packs only.
const packBlock = z.discriminatedUnion('type', [
  ...block.options,
  z.object({ type: z.literal('figure'), svg: z.string().max(40_000).startsWith('<svg'), caption: maybeText(300) }),
  z.object({ type: z.literal('try'), widget: z.string().max(40), props: z.record(z.string(), z.union([z.string(), z.number()])).default({}) }),
]);
const glossary = z.record(id, z.object({ word: text(80), meaning: text(400) }));
const bodyOf = (b, pages) => z.object({
  pages: z.array(z.object({ title: maybeText(200), blocks: z.array(b).min(1).max(40) })).min(1).max(pages),
  glossary: glossary.default({}),
});
export const noteBody = bodyOf(block, 12);
export const packBody = bodyOf(packBlock, 60);

export const questions = z.array(z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  text: text(500),
  options: z.array(text(200)).min(2).max(5),
  answer: z.number().int().min(0),
  why: maybeText(600),
}).refine((q) => q.answer < q.options.length, 'the right answer must be one of the options'))
  .min(1).max(30)
  .refine((qs) => new Set(qs.map((q) => q.id)).size === qs.length, 'question ids must differ');

export const pin = z.string().refine((v) => v.split('-').length === 4 && v.split('-').every((p) => PIN_PICTURES.includes(p)));
export const username = z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,40}$/);
export const password = z.string().min(8).max(200);
export const personName = z.string().trim().min(1).max(80);
export const licence = z.string().trim().min(2).max(120);

export const syncItems = z.object({
  items: z.array(z.discriminatedUnion('kind', [
    z.object({
      kind: z.literal('attempt'), id: z.string().uuid(), quizId: id, version: z.number().int().positive(),
      answers: z.record(z.string().max(40), z.number().int().min(0).max(10)), at: z.string().datetime(),
    }),
    z.object({
      kind: z.literal('reading'), id: z.string().max(80), resourceId: id, page: z.number().int().min(0).max(5000),
      pages: z.number().int().min(1).max(5000), done: z.boolean(), at: z.string().datetime(),
    }),
  ])).max(100),
});
