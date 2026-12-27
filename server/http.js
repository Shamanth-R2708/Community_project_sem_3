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

export async function audit(q, req, action, target = '', detail = {}) {
  await q.query('INSERT INTO audit_log (actor_id, actor_name, action, target, detail, ip) VALUES ($1,$2,$3,$4,$5,$6)',
    [req.user?.id ?? null, req.user?.name ?? '', action, target, detail, req.ip ?? '']);
}
