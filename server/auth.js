import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { fail } from './http.js';
import { PIN_PICTURES, PIN_LENGTH } from '../shared/pins.js';

export const COOKIE = 'pustaka_session';
const MAX_FAILS = 5;
const LOCK_MINUTES = 5;
const ROUNDS = 10;
const HOUR = 3600;

export const hashSecret = (s) => bcrypt.hash(s, ROUNDS);
export const randomPin = () => Array.from({ length: PIN_LENGTH }, () => PIN_PICTURES[randomInt(PIN_PICTURES.length)]).join('-');
const pickFrom = (chars, n) => Array.from({ length: n }, () => chars[randomInt(chars.length)]).join('');
// No 0/O, 1/I/L: these get copied from a blackboard.
export const randomClassCode = () => pickFrom('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 6);
export const randomPassword = () => pickFrom('abcdefghjkmnpqrstuvwxyz23456789', 10);

/** Same cost whether or not the account exists, so timing says nothing. */
const DECOY = bcrypt.hashSync('no such user', ROUNDS);

export function makeAuth({ db, config }) {
  const sign = (user, aud, seconds) =>
    jwt.sign({ v: user.token_version }, config.jwtSecret, { algorithm: 'HS256', subject: user.id, audience: aud, expiresIn: seconds });

  async function fromToken(token, audience) {
    if (!token) return null;
    let claims;
    try {
      claims = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'], audience });
    } catch {
      return null;
    }
    const user = await db.one('SELECT * FROM users WHERE id = $1 AND active', [claims.sub]);
    return user && user.token_version === claims.v ? user : null;
  }

  return {
    /** Checks a password or picture PIN, with a short lock after repeated misses. */
    async check(user, secret) {
      if (user?.locked_until && new Date(user.locked_until) > new Date()) fail(429, 'locked', { until: user.locked_until });
      const ok = await bcrypt.compare(secret, user?.secret_hash ?? DECOY);
      if (!user || !user.active) return false;
      if (ok) {
        if (user.failed_logins) await db.query('UPDATE users SET failed_logins = 0, locked_until = NULL WHERE id = $1', [user.id]);
        return true;
      }
      await db.query(
        `UPDATE users SET
           locked_until  = CASE WHEN failed_logins + 1 >= $2 THEN now() + make_interval(mins => $3) END,
           failed_logins = CASE WHEN failed_logins + 1 >= $2 THEN 0 ELSE failed_logins + 1 END
         WHERE id = $1`, [user.id, MAX_FAILS, LOCK_MINUTES]);
      return false;
    },

    startSession(res, user) {
      const seconds = user.role === 'student' ? 7 * 24 * HOUR : 12 * HOUR;
      res.cookie(COOKIE, sign(user, 'session', seconds), {
        httpOnly: true, sameSite: 'strict', secure: config.secureCookies, path: '/', maxAge: seconds * 1000,
      });
    },
    endSession: (res) => res.clearCookie(COOKIE, { httpOnly: true, sameSite: 'strict', secure: config.secureCookies, path: '/' }),

    // On a shared tablet, marks earned by three children may be waiting to go
    // up at once. Each carries this narrow token: it can only file that child's
    // own work, never open their account.
    syncToken: (user) => sign(user, 'sync', 60 * 24 * HOUR),
    userFromSyncToken: (token) => fromToken(token, 'sync'),

    /** Puts req.user in place when there is a valid session. */
    session: async (req, _res, next) => {
      const user = await fromToken(req.cookies?.[COOKIE], 'session');
      // The page says who it believes is signed in. If someone switched user
      // while offline, the old cookie must not answer for the new child.
      const claimed = req.get('x-user');
      req.user = user && (!claimed || claimed === user.id) ? user : null;
      next();
    },
  };
}

export const need = (...roles) => (req, _res, next) => {
  if (!req.user) fail(401, 'sign_in');
  if (roles.length && !roles.includes(req.user.role)) fail(403, 'not_allowed');
  if (req.user.must_change && !req.originalUrl.startsWith('/api/auth/')) fail(403, 'change_password');
  next();
};

/** The browser will not let another site add this header, which stops CSRF. */
export const ownPageOnly = (req, _res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('x-pustaka') !== '1') fail(403, 'bad_origin');
  next();
};

export const publicUser = (u) => ({
  id: u.id, role: u.role, name: u.name, schoolId: u.school_id, classId: u.class_id, mustChange: u.must_change,
});
