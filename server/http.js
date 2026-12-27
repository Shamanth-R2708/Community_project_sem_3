import { randomUUID } from 'node:crypto';

export class HttpError extends Error {
  constructor(status, code, extra = {}) {
    super(code);
    Object.assign(this, { status, code, extra });
  }
}
export const fail = (status, code, extra) => { throw new HttpError(status, code, extra); };
export const newId = () => randomUUID();

/** Parse a body with a zod schema, or answer 400 naming the fields at fault. */
export function parse(schema, value) {
  const r = schema.safeParse(value);
  if (!r.success) fail(400, 'invalid', { fields: r.error.issues.slice(0, 8).map((i) => ({ path: i.path.join('.'), why: i.message })) });
  return r.data;
}

export const note = (q, user, action, target = '', detail = {}) =>
  q.query('INSERT INTO activity (actor_id, actor_name, action, target, detail) VALUES ($1,$2,$3,$4,$5)', [user?.id ?? null, user?.name ?? '', action, target, detail]);
