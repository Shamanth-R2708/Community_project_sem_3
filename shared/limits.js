const MB = 1024 * 1024;
export const PDF_MAX = 25 * MB;
export const MEDIA_LIMITS = {
  'image/jpeg': { kind: 'image', max: 10 * MB },
  'image/png': { kind: 'image', max: 10 * MB },
  'image/webp': { kind: 'image', max: 10 * MB },
  'image/gif': { kind: 'image', max: 10 * MB },
  'video/mp4': { kind: 'video', max: 80 * MB },
  'video/webm': { kind: 'video', max: 80 * MB },
};
export const MAX_UPLOAD = 80 * MB;
export const QUIZ = { min: 3, max: 10, options: 3 };
/** Shown to students, so short and easy to copy from a blackboard. */
export const CODE = /^[A-Z0-9]{4,12}$/;
export const cleanCode = (s) => String(s ?? '').toUpperCase().replace(/[\s-]/g, '');
