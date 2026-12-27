import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import { rateLimit } from 'express-rate-limit';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeAuth } from './auth.js';
import { makeLive } from './live.js';
import { HttpError } from './http.js';
import { makeSandboxes } from './sandbox.js';
import { authRoutes } from './routes/auth.js';
import { libraryRoutes } from './routes/library.js';
import { teachRoutes } from './routes/teach.js';

const DIST = process.env.WEB_DIST || join(dirname(fileURLToPath(import.meta.url)), '..', 'web', 'dist');

/** The whole API over one database. The simulation makes another, in memory. */
export function makeApi({ db, config, storage, limit = true }) {
  const auth = makeAuth({ db, config });
  const live = makeLive({ auth });
  const limiter = (windowMs, max) => (limit
    ? rateLimit({ windowMs, limit: max, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'slow_down' } })
    : (_q, _s, next) => next());
  // A whole school can sit behind one address, so the per-address limit is
  // loose; guessing one person's password is stopped by the lock on the account.
  const ctx = { db, config, storage, auth, live, limits: { login: limiter(60_000, 120) } };

  const api = express.Router();
  api.use(limiter(60_000, 2000), (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  api.get('/health', async (_req, res) => { const s = await db.one('SELECT epoch FROM school'); res.json({ ok: true, epoch: s.epoch, invite: Boolean(config.teacherInvite) }); });
  api.use(express.json({ limit: '1mb' }), auth.session);
  api.use('/auth', authRoutes(ctx));
  api.use('/teach', teachRoutes(ctx));
  api.use(libraryRoutes(ctx));
  api.use((_req, res) => res.status(404).json({ error: 'not_found' }));
  return { api, live };
}

export function makeApp({ db, config, storage, limit = true }) {
  const app = express();
  const main = makeApi({ db, config, storage, limit });
  const sandboxes = makeSandboxes({ makeApi, most: config.practiceSchools, databaseUrl: config.databaseUrl, main: db });

  app.set('trust proxy', config.trustProxy);
  app.disable('x-powered-by');
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'], mediaSrc: ["'self'", 'blob:'], fontSrc: ["'self'"],
        connectSrc: ["'self'", 'blob:'], workerSrc: ["'self'", 'blob:'], objectSrc: ["'none'"],
        // The simulation shows the app inside the app. Nobody else may frame it.
        frameSrc: ["'self'"], frameAncestors: ["'self'"],
        // The school server may be plain http on a local network.
        upgradeInsecureRequests: null,
      },
    },
    strictTransportSecurity: config.secure,
    crossOriginOpenerPolicy: config.secure ? undefined : false,
    originAgentCluster: false,
  }));
  app.use(compression());
  app.use('/api', main.api);
  app.use('/sim', sandboxes.routes);

  if (existsSync(DIST)) {
    app.use(express.static(DIST, {
      index: false,
      setHeaders: (res, path) => res.set('Cache-Control', /[\\/]assets[\\/]/.test(path) ? 'public, max-age=31536000, immutable' : 'no-cache'),
    }));
    app.get(/^\/(?!api\/|assets\/).*/, (req, res, next) => {
      if (/\.[a-z0-9]+$/i.test(req.path)) return next();
      res.set('Cache-Control', 'no-cache').sendFile(join(DIST, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    if (res.headersSent) return res.destroy();
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.code, ...err.extra });
    if (err.code === 'LIMIT_FILE_SIZE' || err.type === 'entity.too.large') return res.status(413).json({ error: 'too_big' });
    if (err.status >= 400 && err.status < 500 || err.name === 'MulterError') return res.status(400).json({ error: 'invalid' });
    console.error(err);
    res.status(500).json({ error: 'server' });
  });

  return {
    app,
    /** Attach to the http server: opens the live line for the right database. */
    upgrade(req, socket, head) {
      const path = req.url.split('?')[0];
      const live = path === '/api/live' ? main.live : sandboxes.liveFor(path);
      if (live) live.upgrade(req, socket, head); else socket.destroy();
    },
    async close() { main.live.close(); await sandboxes.close(); },
  };
}
