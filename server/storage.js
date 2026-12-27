import { createReadStream } from 'node:fs';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';

// Files are named by an id the server makes up. Names chosen by people never
// reach the disk, so there is no path to escape from.
const SAFE = /^[A-Za-z0-9_-]{1,80}$/;
const check = (id) => { if (!SAFE.test(id)) throw new Error('bad file id'); return id; };

export function makeStorage(config) {
  return config.s3 ? s3Storage(config.s3) : diskStorage(join(config.dataDir, 'files'));
}

function diskStorage(dir) {
  const ready = mkdir(dir, { recursive: true });
  return {
    async put(id, bytes) {
      await ready;
      const path = join(dir, check(id));
      await writeFile(`${path}.part`, bytes);
      await rename(`${path}.part`, path); // never leave half a file behind
    },
    read: (id) => readFile(join(dir, check(id))),
    stream: async (id, range) => createReadStream(join(dir, check(id)), range),
  };
}

// Any S3-compatible store: Cloudflare R2, MinIO, AWS.
function s3Storage({ endpoint, bucket, accessKeyId, secretAccessKey, region }) {
  const client = import('aws4fetch').then(({ AwsClient }) => new AwsClient({ accessKeyId, secretAccessKey, region, service: 's3' }));
  const url = (id) => `${endpoint.replace(/\/$/, '')}/${bucket}/${check(id)}`;
  const call = async (id, init) => {
    const res = await (await client).fetch(url(id), init);
    if (!res.ok) throw new Error(`storage answered ${res.status}`);
    return res;
  };
  return {
    put: async (id, bytes) => { await call(id, { method: 'PUT', body: bytes }); },
    read: async (id) => Buffer.from(await (await call(id)).arrayBuffer()),
    stream: async (id, range) =>
      Readable.fromWeb((await call(id, range ? { headers: { range: `bytes=${range.start}-${range.end}` } } : undefined)).body),
  };
}

/** What the bytes really are, whatever the file was called. */
export function sniff(b) {
  const at = (o, s) => b.subarray(o, o + s.length).toString('latin1') === s;
  if (at(0, '%PDF-')) return 'application/pdf';
  if (at(4, 'ftyp')) return 'video/mp4';
  if (at(0, 'ID3') || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2)) return 'audio/mpeg';
  if (at(0, 'RIFF') && at(8, 'WEBP')) return 'image/webp';
  return null;
}
