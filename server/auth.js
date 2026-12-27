import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { fail } from './http.js';

const MAX_FAILS = 5;
const LOCK_MINUTES = 5;
const ROUNDS = 10;
const DAY = 86400;

export const hashSecret = (s) => bcrypt.hash(s, ROUNDS);
// No 0/O, 1/l: these get read out aloud and copied by hand.
export const randomPassword = () => Array.from({ length: 8 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[randomInt(31)]).join('');

/**
 * Every browser window has its own session: the page holds a token in that
 * window's own storage and sends it itself. A cookie would be shared by all
 * windows, and a teacher and a student could not work side by side.
 *
 *   session  opens the account
 *   file     goes in the address of a picture or video; can only read files
 *   sync     may wait on a device for weeks; can only hand in that child's work
 */
export function makeAuth({ db, config }) {
  const sign = (user, aud, days) =>
    jwt.sign({ v: user.token_version }, config.jwtSecret, { algorithm: 'HS256', subject: user.id, audience: aud, expiresIn: days * DAY });
  const LIFE = { session: 30, file: 30, sync: 90 };

  async function userFrom(token, audience) {
    if (!token) return null;
    let claims;
    try { claims = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'], audience }); } catch { return null; }
    const user = await db.one('SELECT * FROM users WHERE id = $1', [claims.sub]);
    return user && user.token_version === claims.v ? user : null;
  }
  const bearer = (req) => /^Bearer (.+)$/.exec(req.get('authorization') ?? '')?.[1];

  return {
    userFrom, bearer,
    token: (user, aud) => sign(user, aud, LIFE[aud]),
    /** Throws a clear reason, or returns when the password is right. */
    async check(user, password) {
      if (user.locked_until && new Date(user.locked_until) > new Date()) {
        fail(429, 'locked', { minutes: Math.ceil((new Date(user.locked_until) - Date.now()) / 60_000) });
      }
      if (await bcrypt.compare(password, user.secret_hash)) {
        if (user.failed_logins) await db.query('UPDATE users SET failed_logins = 0, locked_until = NULL WHERE id = $1', [user.id]);
        return;
      }
      const now = await db.one(
        `UPDATE users SET
           locked_until  = CASE WHEN failed_logins + 1 >= $2 THEN now() + make_interval(mins => $3) END,
           failed_logins = CASE WHEN failed_logins + 1 >= $2 THEN 0 ELSE failed_logins + 1 END
         WHERE id = $1 RETURNING failed_logins, locked_until`, [user.id, MAX_FAILS, LOCK_MINUTES]);
      if (now.locked_until) fail(429, 'locked', { minutes: LOCK_MINUTES });
      fail(401, 'wrong_password', { left: MAX_FAILS - now.failed_logins });
    },
    session: async (req, _res, next) => { req.user = await userFrom(bearer(req), 'session'); next(); },
  };
}

/** Signed in; approved; and, if a role is named, in that role. */
export const need = (role) => (req, _res, next) => {
  if (!req.user) fail(401, 'sign_in');
  if (req.user.status !== 'active') fail(403, 'not_approved');
  if (role && req.user.role !== role) fail(403, 'not_allowed');
  next();
};
