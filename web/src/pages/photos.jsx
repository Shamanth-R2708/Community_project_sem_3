import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearch } from 'wouter';
import { useApp, toast } from '../lib/state.js';
import { useLang, lang as langTag } from '../lib/i18n.js';
import { del, send } from '../lib/api.js';
import { shrink } from '../lib/picture.js';
import { fileUrl, openItem, partsOf, syncCatalog } from '../lib/library.js';
import { useItem } from '../lib/use-item.js';
import { MEDIA_LIMITS } from '../../../shared/limits.js';
import { Art, coverOf, Band, Dialog, Empty, Field, Notice, Progress, Sure, Title, Waiting, useAction } from '../ui/parts.jsx';
import { CannotOpen, Download, FromDevice } from '../ui/keep.jsx';
import { Film } from '../ui/film.jsx';
import { Icon } from '../ui/icons.jsx';
import { useTrail } from './trail.js';

/** A small picture of what is inside: the photo itself, or the first drawing of a film. */
function Thumb({ item, book }) {
  const [src, setSrc] = useState(null), [art, setArt] = useState(null);
  useEffect(() => {
    let made, gone = false;
    if (item.fileId) fileUrl(item).then((u) => { made = u; if (gone) { if (u.startsWith('blob:')) URL.revokeObjectURL(u); } else setSrc(u); });
    if (item.kind === 'anim') openItem(item.id).then((f) => !gone && setArt(f.body.slides[0].art ?? f.body.slides[0].svg), () => {});
    return () => { gone = true; if (made?.startsWith('blob:')) URL.revokeObjectURL(made); };
  }, [item.id]);
  return (
    <span className="panel relative block aspect-[4/3] overflow-hidden">
      {item.kind === 'image' && src ? <img src={src} alt="" loading="lazy" onError={() => setSrc(null)} className="size-full object-cover" />
        : item.kind === 'video' && src ? <video src={`${src}#t=1`} preload="metadata" muted playsInline tabIndex={-1} aria-hidden="true" onError={() => setSrc(null)} className="size-full object-cover" /> : <Art of={art ?? coverOf(book)} max={260} className="absolute inset-3" />}
      {item.kind !== 'image' && <span className="absolute inset-0 m-auto size-14 rounded-full bg-[#1b2a5b]/90 text-white grid place-items-center"><Icon name="play" size={28} /></span>}
    </span>
  );
}

export function Photos({ id }) {
  const { t, tx, num, subject } = useLang();
  const trail = useTrail();
  const [, go] = useLocation();
  const adding = useSearch() === 'add';
  const catalog = useApp((s) => s.catalog);
  const user = useApp((s) => s.user);
  const [ask, setAsk] = useState(null);
  const { busy, error, run } = useAction();
  if (!catalog) return <Waiting />;
  const book = catalog.books.find((b) => b.id === id);
  if (!book) return <CannotOpen error={{ code: 'not_found' }} />;
  const { media } = partsOf(catalog, id);
  const shut = () => go(`/book/${id}/photos`, { replace: true });
  return (
    <>
      <Band subject={book.subject} trail={trail({ book })} title={t('book.photos')} sub={`${tx(book.title)} · ${subject(book.subject)} · ${t('class', { n: num(book.grade) })}`} art="eye star">
        {user.role === 'teacher' && <Link href={`/book/${id}/photos?add`} className="btn btn-go mt-3" data-sim="add-media"><Icon name="plus" />{t('teach.addMedia')}</Link>}
      </Band>
      {media.length ? (
        <ul data-subject={book.subject} className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
          {media.map((m) => (
            <li key={m.id} className="sheet overflow-hidden relative">
              <Link href={`/media/${m.id}`} data-sim={`media-${m.builtin ? m.kind : 'new'}`} className="block hover:bg-wash h-full"><Thumb item={m} book={book} /><span className="block px-3.5 py-2.5"><span className="font-semibold leading-tight block break-words" lang={langTag(tx(m.title))}>{tx(m.title)}</span><span className="text-soft text-[0.9rem]">{t(`kind.${m.kind}`)}</span></span></Link>
              {m.authorId === user.id && <button type="button" className="absolute top-2 right-2 size-11 grid place-items-center rounded-xl bg-[#1b2a5b]/90 text-white hover:bg-[#b81f36]" aria-label={`${t('teach.remove')}: ${tx(m.title)}`} onClick={() => setAsk({ title: t('teach.removeMedia'), text: t('teach.removeText', { title: tx(m.title) }), id: m.id })}><Icon name="trash" size={20} /></button>}
            </li>
          ))}
        </ul>
      ) : <Empty title={t('media.none')} art="eye">{t('media.noneText')}</Empty>}
      <Sure ask={ask} onClose={() => setAsk(null)} yes={t('teach.remove')} busy={busy} error={error} onYes={() => run(async () => { await del(`/teach/media/${ask.id}`); await syncCatalog(); setAsk(null); toast(t('teach.removed')); })} />
      {user.role === 'teacher' && <Dialog open={adding} onClose={shut} title={t('teach.addMedia')}><AddMedia book={book} onDone={shut} /></Dialog>}
    </>
  );
}

function AddMedia({ book, onDone }) {
  const { t, why } = useLang();
  const [files, setFiles] = useState([]); // { file, title, error }
  const [part, setPart] = useState(null);
  const pick = (list) => setFiles([...list].slice(0, 20).map((file) => ({ file, title: file.name.replace(/\.\w+$/, '').replace(/[_-]+/g, ' ').slice(0, 120), error: /^(image|video)\//.test(file.type) || !file.type ? null : { code: 'media_only' } })));
  const good = files.filter((f) => !f.error);
  const go = async (e) => {
    e.preventDefault();
    const failed = [];
    for (const [i, f] of good.entries()) {
      try {
        setPart(i / good.length);
        const small = await shrink(f.file);
        const max = MEDIA_LIMITS[small.type]?.max;
        if (max && small.size > max) throw { code: 'too_big' };
        const form = new FormData();
        form.set('bookId', book.id); form.set('title', f.title); form.set('file', small);
        await send('POST', '/teach/media', form, (p) => setPart((i + p) / good.length));
      } catch (error) { failed.push({ ...f, error }); }
    }
    setPart(null);
    await syncCatalog();
    if (good.length > failed.length) toast(t('teach.mediaAdded', { count: good.length - failed.length }));
    if (failed.length) setFiles(failed); else onDone();
  };
  if (part !== null) return <Progress value={part} label={t('teach.sending')} />;
  return (
    <form onSubmit={go} className="space-y-4">
      <Field label={t('teach.chooseMedia')} hint={t('teach.mediaHint')}>{(p) => <input {...p} type="file" multiple accept="image/*,video/mp4,video/webm" onChange={(e) => pick(e.target.files)} className="field !py-2" />}</Field>
      <ul className="space-y-3">{files.map((f, i) => (
        <li key={f.file.name + i}>{f.error ? <Notice kind="bad"><strong className="break-all">{f.file.name}</strong>: {why(f.error)}</Notice>
          : <Field label={t('teach.mediaTitle')}>{(p) => <input {...p} value={f.title} required maxLength={120} onChange={(e) => setFiles(files.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />}</Field>}</li>))}
      </ul>
      <button className="btn btn-go" disabled={!good.length} data-sim="send">{t('teach.add')}</button>
    </form>
  );
}

/** One picture or film at a time, with its neighbours a step away. */
export function MediaView({ id }) {
  const { t, tx, num } = useLang();
  const trail = useTrail();
  const [, go] = useLocation();
  const catalog = useApp((s) => s.catalog);
  const online = useApp((s) => s.online);
  const { item, error } = useItem(id);
  const [url, setUrl] = useState(null), [bad, setBad] = useState(false);
  const box = useRef();
  useEffect(() => {
    if (!item?.fileId) return undefined;
    let made;
    fileUrl(item).then((u) => { made = u; setUrl(u); });
    return () => { if (made?.startsWith('blob:')) URL.revokeObjectURL(made); };
  }, [item?.fileId]);
  const list = item ? partsOf(catalog, item.bookId).media : [];
  const at = list.findIndex((m) => m.id === id);
  const step = (d) => { const to = list[at + d]; if (to) go(`/media/${to.id}`, { replace: true }); };
  useEffect(() => {
    const key = (e) => { if (e.target.closest?.('input,textarea,video,button')) return; if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  });
  if (error || bad) return <CannotOpen error={error ?? { code: online ? 'file' : 'not_saved' }} />;
  if (!item) return <Waiting />;
  const book = catalog.books.find((b) => b.id === item.bookId);
  if (!book) return <CannotOpen error={{ code: 'not_found' }} />;
  return (
    <div className="max-w-4xl mx-auto" ref={box}>
      <Title trail={[...trail({ book }), { to: `/book/${book.id}/photos`, name: t('book.photos') }]} side={<span className="flex items-center gap-2">{item.here && <FromDevice />}{item.fileId && <Download item={item} className="btn btn-line btn-small" />}</span>}>{tx(item.title)}</Title>
      {item.kind === 'anim' && <Film film={item} subject={book.subject} />}
      {url && item.kind === 'video' && <video src={`${url}#t=0.1`} controls playsInline onError={() => setBad(true)} className="w-full rounded-3xl bg-black max-h-[72dvh]" />}
      {url && item.kind === 'image' && <img src={url} alt={tx(item.title)} onError={() => setBad(true)} className="rise mx-auto max-h-[72dvh] rounded-3xl object-contain bg-wash" />}
      <nav className="flex items-center justify-between gap-3 mt-5" aria-label={t('book.photos')}>
        <button type="button" className="btn btn-line" disabled={at <= 0} onClick={() => step(-1)} data-sim="media-prev"><Icon name="left" size={20} />{t('media.prev')}</button>
        <span className="tabular-nums" aria-live="polite">{num(at + 1)} / {num(list.length)}</span>
        <button type="button" className="btn btn-line" disabled={at >= list.length - 1} onClick={() => step(1)} data-sim="media-next">{t('media.next')}<Icon name="right" size={20} /></button>
      </nav>
    </div>
  );
}
