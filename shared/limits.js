const MB = 1024 * 1024;
export const UPLOAD_LIMITS = {
  'application/pdf': { kind: 'pdf', max: 15 * MB },
  'video/mp4': { kind: 'video', max: 40 * MB },
  'audio/mpeg': { kind: 'audio', max: 10 * MB },
  'image/webp': { kind: 'image', max: 1 * MB },
};
export const MAX_UPLOAD = 40 * MB;
export const MAX_PACK = 200 * MB;
