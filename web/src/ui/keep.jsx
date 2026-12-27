import { useState } from 'react';
import { Link } from 'wouter';
import { useApp, toast } from '../lib/state.js';
import { useLang } from '../lib/i18n.js';
import { allOf, keptState, saveAll, removeAll, openItem, fileUrl } from '../lib/library.js';
import { Icon } from './icons.jsx';
import { Empty, Problem, Progress, useAction } from './parts.jsx';

/** Save for offline, View offline, Download, Remove: the same four everywhere. */
export function Keep({ book, small }) {
  const { t, tx, size } = useLang();
  const catalog = useApp((s) => s.catalog);
  const saved = useApp((s) => s.saved);
  const online = useApp((s) => s.online);
  const [part, setPart] = useState(null);
  const { busy, error, run } = useAction();
  const items = allOf(catalog, book);
  const state = keptState(saved, items);
  const left = items.filter((x) => !saved[x.id]);
  const save = () => run(async () => {
    setPart(0);
    try { await saveAll(items, (n, of) => setPart(of ? n / of : 1)); toast(t('keep.done', { title: tx(book.title) })); } finally { setPart(null); }
  });
  const b = `btn ${small ? 'btn-small' : ''}`;
  if (part !== null) return <div className="w-full max-w-sm"><Progress value={part} label={t('keep.saving')} /></div>;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {state !== 'none' && <Link href={`/book/${book.id}/read`} className={`${b} btn-go`} data-sim="view-offline"><Icon name="device" size={20} />{t('keep.view')}</Link>}
        {state !== 'all' && <button type="button" className={`${b} ${state === 'none' ? '' : 'btn-line'}`} disabled={busy || !online} onClick={save} data-sim="save-offline"><Icon name="down" size={20} />{t(state === 'none' ? 'keep.save' : 'keep.rest')} ({size(left.reduce((n, x) => n + x.size, 0))})</button>}
        <Download item={book} className={`${b} btn-line`} />
        {state !== 'none' && <button type="button" className={`${b} btn-plain`} onClick={() => removeAll(items.map((x) => x.id))} aria-label={t('keep.remove')} title={t('keep.remove')}><Icon name="trash" size={20} />{!small && t('keep.remove')}</button>}
      </div>
      <Problem error={error} />
    </div>
  );
}

/** A real file to put on a pen drive: the PDF or video itself, or a lesson as a page any browser opens. */
export function Download({ item, className = 'btn btn-line' }) {
  const { t, tx } = useLang();
  const { busy, error, run } = useAction();
  const go = () => run(async () => {
    const full = await openItem(item.id);
    const ext = { pdf: 'pdf', video: 'mp4', image: 'webp' }[full.kind] ?? 'html';
    let url;
    if (full.fileId) {
      url = await fileUrl(full);
      if (!url.startsWith('blob:')) url = URL.createObjectURL(await fetch(url).then((r) => { if (!r.ok) throw Object.assign(new Error(), { code: 'server' }); return r.blob(); }, () => { throw Object.assign(new Error(), { code: 'offline' }); }));
    } else url = URL.createObjectURL(await (await import('../lib/export.js')).lessonFile(full));
    const name = tx(full.title).replace(/[\\/:*?"<>|\n]+/g, ' ').trim().slice(0, 80);
    Object.assign(document.createElement('a'), { href: url, download: `${name}.${ext}` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  });
  return <><button type="button" className={className} disabled={busy} onClick={go} data-sim="download"><Icon name="up" size={20} className="rotate-180" />{t('keep.download')}</button>{error && <span role="alert" className="text-kumkum font-semibold">{t(`error.${error.code}`, { defaultValue: t('error.server') })}</span>}</>;
}

export function CannotOpen({ error }) {
  const { t, why } = useLang();
  return <Empty title={why(error)} art={error.code === 'not_saved' ? 'boat cloud' : 'magnifier book'}>{error.code === 'not_saved' && t('keep.notSavedText')}<div><Link href="/saved" className="btn mt-4">{t('nav.saved')}</Link></div></Empty>;
}
export const FromDevice = () => { const { t } = useLang(); return <span className="inline-flex items-center gap-1.5 rounded-lg bg-wash px-2.5 py-1 text-[0.9rem] font-semibold" data-sim="from-device"><Icon name="device" size={18} />{t('keep.here')}</span>; };
