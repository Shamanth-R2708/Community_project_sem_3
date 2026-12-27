import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes, generateKeyPairSync } from 'node:crypto';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

// The default data folder is outside the project so that OneDrive/Dropbox
// never tries to sync a live database.
export function loadConfig(env = process.env) {
  const dataDir = resolve(env.DATA_DIR || join(homedir(), '.pustaka'));
  mkdirSync(dataDir, { recursive: true });
  return {
    port: Number(env.PORT || 4000),
    host: env.HOST || '0.0.0.0',
    dataDir,
    databaseUrl: env.DATABASE_URL || null,
    secureCookies: env.SECURE_COOKIES === '1',
    trustProxy: env.TRUST_PROXY === '1' ? 1 : false,
    jwtSecret: env.JWT_SECRET || secretFile(join(dataDir, 'jwt.secret'), () => randomBytes(48).toString('base64url')),
    // Signs content packs so another school can tell who made them.
    packKey: secretFile(join(dataDir, 'pack-signing.pem'), () =>
      generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' })),
    s3: env.S3_ENDPOINT
      ? { endpoint: env.S3_ENDPOINT, bucket: env.S3_BUCKET, accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY, region: env.S3_REGION || 'auto' }
      : null,
    admin: env.ADMIN_USERNAME ? { username: env.ADMIN_USERNAME, password: env.ADMIN_PASSWORD } : null,
  };
}

function secretFile(path, make) {
  if (!existsSync(path)) writeFileSync(path, make(), { mode: 0o600 });
  return readFileSync(path, 'utf8').trim();
}
