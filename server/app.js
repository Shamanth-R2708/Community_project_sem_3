import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeAuth, ownPageOnly } from './auth.js';
import { HttpError } from './http.js';
import { makeStorage } from './storage.js';
import { authRoutes } from './routes/auth.js';
import { libraryRoutes } from './routes/library.js';
import { teachRoutes } from './routes/teach.js';
import { adminRoutes } from './routes/admin.js';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'web', 'dist');

export function makeApp({ db, config, limit = true }) {
  const app = express();
  const storage = makeStorage(config);
  const auth = makeAuth({ db, config });
  const limiter = (windowMs, max) => (limit
    ? rateLimit({ windowMs, limit: max, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'slow_down' } })
    : (_q, _s, next) => next());
  // A whole school can sit behind one address, so the per-address limit is
  // loose; guessing one child's PIN is stopped by the per-account lock instead.
  const limits = { login: limiter(60_000, 120) };
  const ctx = { db, config, storage, auth, limits };

  app.set('trust proxy', config.trustProxy);
  app.disable('x-powered-by');
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'], mediaSrc: ["'self'", 'blob:'], fontSrc: ["'self'"],
        connectSrc: ["'self'", 'blob:'], workerSrc: ["'self'", 'blob:'], objectSrc: ["'none'"], frameAncestors: ["'none'"],
        // The school server may be plain http on a local network.
        upgradeInsecureRequests: null,
      },
    },
    strictTransportSecurity: config.secureCookies,
    crossOriginOpenerPolicy: config.secureCookies ? undefined : false,
    originAgentCluster: false,
  }));
  app.use(compression());

  const api = express.Router();
  api.use(limiter(60_000, 1500), (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  api.get('/health', async (_req, res) => { await db.query('SELECT 1'); res.json({ ok: true }); });
  api.use(ownPageOnly, cookieParser(), express.json({ limit: '3mb' }), auth.session);
  api.use('/auth', authRoutes(ctx));
  api.use('/teach', teachRoutes(ctx));
  api.use('/admin', adminRoutes(ctx));
  api.use(libraryRoutes(ctx));
  api.use((_req, res) => res.status(404).json({ error: 'not_found' }));
  app.use('/api', api);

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
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'too_big' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'too_big' });
    if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: 'invalid' });
    console.error(err);
    res.status(500).json({ error: 'server' });
  });
  return app;
}
