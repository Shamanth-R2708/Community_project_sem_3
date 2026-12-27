// Who may see a piece of content, and how it is described in the catalogue.

/** SQL condition; $n is the viewer's school id (or null for a visitor). */
export const visibleSql = (n) =>
  `((status = 'published' AND scope = 'all') OR (status IN ('published','pending') AND school_id = $${n}))`;

export function canSee(item, user) {
  if (!item) return false;
  if (item.status === 'published' && item.scope === 'all') return true;
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (item.author_id && item.author_id === user.id) return item.status !== 'hidden';
  return ['published', 'pending'].includes(item.status) && item.school_id === user.school_id;
}

export const listing = (r) => ({
  id: r.id, chapterId: r.chapter_id, title: r.title, version: r.version, size: r.size,
  author: r.author_name, licence: r.licence, scope: r.scope, status: r.status, updatedAt: r.updated_at,
  ...(r.kind ? { kind: r.kind, fileId: r.file_id } : { questions: r.questions }),
});
export const chapterOut = (c) => ({
  id: c.id, grade: c.grade, subject: c.subject_id, number: c.number, title: c.title, summary: c.summary, cover: c.cover,
});
export const byteLength = (json) => Buffer.byteLength(JSON.stringify(json));
