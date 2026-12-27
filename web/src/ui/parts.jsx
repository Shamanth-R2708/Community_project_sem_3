import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'wouter';
import { Icon } from './icons.jsx';
import { artSvg } from './art.js';
import { useLang, lang as langTag, setLang } from '../lib/i18n.js';
import { useApp } from '../lib/state.js';
import { useTheme, toggleTheme } from '../lib/theme.js';
import { allOf, keptState } from '../lib/library.js';
import { LANGUAGES } from '../../../shared/languages.js';

export const svgUrl = (svg) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
/** A drawing from its one-line description, or a longer one kept as SVG. */
export function Art({ of, max, className = '' }) {
  const html = useMemo(() => (of.startsWith('<svg') ? null : { __html: artSvg(of, { max }) }), [of, max]);
  if (!html) return <img src={svgUrl(of)} alt="" className={`object-contain ${className}`} />;
  // Only names from our own drawing list are ever turned into markup; see art.js.
  return <span className={`grid place-items-center [&>svg]:size-full ${className}`} dangerouslySetInnerHTML={html} />;
}

export const SUBJECT_ART = { english: "'Aa' pencil", kannada: "'ಅ' lamp", sanskrit: "'अ' pot", maths: 'dice compass', evs: 'sprout drop', science: 'magnifier bulb', social: 'map coin' };
/** An uploaded book gets its subject's own drawing, so it stands beside the others as an equal. */
export const coverOf = (book) => book.cover || SUBJECT_ART[book.subject];

function usePageTitle(ref) {
  const { t } = useLang();
  // Move focus to the new page's heading so a screen reader announces it.
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { document.title = `${ref.current?.textContent ?? ''} · ${t('app')}`; });
}
export function Crumbs({ trail, light, here }) {
  const { t } = useLang();
  const back = trail.at(-1);
  return (
    <nav aria-label={t('crumbs')} className="no-print flex items-center gap-2 mb-3">
      <Link href={back.to} data-sim="back" className={`inline-flex items-center gap-1 rounded-xl min-h-11 pl-2 pr-3.5 font-semibold ${light ? 'bg-black/25 hover:bg-black/40 text-white' : 'bg-wash hover:bg-rule'}`}><Icon name="left" size={18} />{t('back')}</Link>
      <ol className="flex flex-wrap items-center gap-x-1.5 min-w-0 text-[0.94rem]">
        {trail.map((x, i) => (
          <li key={x.to} className={`flex items-center gap-1.5 min-w-0 ${i < trail.length - 1 ? 'max-sm:hidden' : ''}`}>
            {i > 0 && <Icon name="right" size={14} className="max-sm:hidden opacity-70" />}
            <Link href={x.to} className="truncate py-2 underline underline-offset-4 decoration-current/40 hover:decoration-current" lang={langTag(x.name)}>{x.name}</Link>
          </li>
        ))}
        {here && <li aria-current="page" className="max-sm:hidden flex items-center gap-1.5 min-w-0"><Icon name="right" size={14} className="opacity-70" /><span className="truncate max-w-[24ch]" lang={langTag(here)}>{here}</span></li>}
      </ol>
    </nav>
  );
}
export function Title({ children, sub, trail, here, side }) {
  const ref = useRef();
  usePageTitle(ref);
  return (
    <header className="mb-6">
      {trail && <Crumbs trail={trail} here={here ?? (typeof children === 'string' ? children : undefined)} />}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div><h1 ref={ref} tabIndex={-1} className="outline-none">{children}</h1>{sub && <p className="text-soft mt-1 max-w-[60ch]">{sub}</p>}</div>
        {side}
      </div>
    </header>
  );
}

const WAVES = ['M0 70c120-60 260 20 420-20s280-50 580 10v90H0z', 'M0 100c180-50 300 20 480-10s320-40 520 0v60H0z', 'M0 128c220-30 380 10 560-6s300-20 440 0v28H0z'];
/** The heading of a subject, in the subject's own colour. */
export function Band({ subject, trail, title, sub, art, children }) {
  const ref = useRef();
  usePageTitle(ref);
  return (
    <header data-subject={subject} className="relative overflow-hidden rounded-3xl text-white mb-7 px-5 sm:px-8 pt-4 sm:pt-5 pb-7" style={{ background: 'var(--deep)' }}>
      <svg viewBox="0 0 1000 150" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 bottom-0 w-full h-3/4">
        {WAVES.map((d, i) => <path key={d} d={d} fill="var(--bright)" opacity={0.13 + i * 0.05} />)}
      </svg>
      <div className="relative">
        <Crumbs trail={trail} light here={title} />
        <div className="flex items-end gap-6">
          <div className="grow min-w-0">
            <h1 ref={ref} tabIndex={-1} className="outline-none break-words" lang={langTag(title)}>{title}</h1>
            {sub && <p className="mt-1 max-w-[60ch] text-white/95">{sub}</p>}
            {children}
          </div>
          <span className="max-sm:hidden shrink-0 rounded-2xl panel p-3 -mb-1"><Art of={art ?? SUBJECT_ART[subject]} max={art ? 210 : 260} className="h-24 w-44" /></span>
        </div>
      </div>
    </header>
  );
}

export function Cover({ book, big }) {
  const { t, tx, num, subject } = useLang();
  const catalog = useApp((s) => s.catalog);
  const saved = useApp((s) => s.saved);
  const kept = catalog && keptState(saved, allOf(catalog, book)) !== 'none';
  const title = tx(book.title);
  return (
    <span data-subject={book.subject} className="book-cover relative aspect-[3/4] flex flex-col pl-[15px] overflow-hidden">
      <span className="book-label block rounded-sm m-1.5 sm:m-2 !mb-0 px-2 py-1.5">
        <span className="text-[0.76rem] leading-tight font-semibold flex justify-between gap-1 text-[#4b567f]"><span className="truncate">{subject(book.subject)}</span><span>{num(book.grade)}</span></span>
        <span lang={langTag(title)} className={`block font-display leading-[1.22] mt-0.5 break-words ${big ? 'text-[1.3rem] line-clamp-4' : 'text-[0.92rem] sm:text-[1.02rem] line-clamp-3'}`}>{title}</span>
      </span>
      <span className="grow basis-0 min-h-0 m-1.5 sm:m-2 rounded-md panel flex items-center justify-center p-1.5">
        <Art of={coverOf(book)} max={110} className="size-full" />
      </span>
      {kept && <span className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 rounded-md bg-night text-white text-[0.76rem] font-semibold pl-1 pr-1.5 py-0.5"><Icon name="done" size={14} />{t('onDevice')}</span>}
    </span>
  );
}
/** Books standing on a wooden board. */
export function Shelf({ books, label, end }) {
  return (
    <ul aria-label={label} className="grid grid-cols-[repeat(auto-fill,minmax(8.4rem,1fr))] sm:grid-cols-[repeat(auto-fill,minmax(10.2rem,1fr))] gap-x-4 -mx-2 px-2 overflow-x-clip">
      {books.map((b, i) => (
        <li key={b.id} className="group flex flex-col justify-end max-w-[12.5rem] rise" style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}>
          <Link href={`/book/${b.id}`} data-sim={`book-${b.builtin ? 'example' : 'new'}`} className="block mx-1 transition-transform hover:-translate-y-1.5 active:translate-y-0"><Cover book={b} /></Link>
          <div className="board mb-6 -mx-2.5 group-last:-mr-[100vw]" />
        </li>
      ))}
      {end && <li className="group flex flex-col justify-end max-w-[12.5rem]">{end}<div className="board mb-6 -mx-2.5 group-last:-mr-[100vw]" /></li>}
    </ul>
  );
}

export function Empty({ title, children, art = 'book' }) {
  return (
    <div className="sheet px-6 py-9 text-center">
      <Art of={art} className="h-24 w-full max-w-56 mx-auto rounded-2xl p-2 bg-[#e9eff9] dark:bg-[#b9c6e8]" />
      <p className="font-display text-xl mt-3">{title}</p>
      {children && <div className="text-soft mt-1 max-w-[46ch] mx-auto">{children}</div>}
    </div>
  );
}
export function Notice({ kind = 'info', children, ...rest }) {
  const c = { info: 'border-ink', bad: 'border-kumkum', good: 'border-leaf', warn: 'border-turmeric' }[kind];
  return <div className={`notice ${c}`} role={kind === 'bad' ? 'alert' : undefined} {...rest}>{children}</div>;
}
export function Field({ label, hint, error, children }) {
  const id = useId();
  const by = [hint && `${id}h`, error && `${id}e`].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="block font-semibold mb-1">{label}</label>
      {hint && <p id={`${id}h`} className="text-soft text-[0.92rem] leading-snug mb-1.5">{hint}</p>}
      {children({ id, 'aria-describedby': by, 'aria-invalid': error ? true : undefined, className: 'field' })}
      {error && <p id={`${id}e`} role="alert" className="text-kumkum font-semibold text-[0.95rem] mt-1">{error}</p>}
    </div>
  );
}
/** Children type these slowly, on keyboards they do not know. Let them look. */
export function Secret({ props, ...rest }) {
  const { t } = useLang();
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <input type={show ? 'text' : 'password'} {...props} {...rest} className="field pr-20" />
      <button type="button" aria-pressed={show} onClick={() => setShow(!show)} className="absolute right-1.5 top-1.5 bottom-1.5 px-3 rounded-lg font-semibold text-[0.92rem] text-soft hover:bg-wash">{t(show ? 'hide' : 'show')}</button>
    </span>
  );
}
/** A row of choices where one is on. */
export function Choice({ label, value, onChange, options, wide }) {
  return (
    <div role="group" aria-label={label} className={`inline-flex flex-wrap rounded-xl bg-wash p-1 gap-1 ${wide ? 'w-full' : ''}`}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} lang={o.lang} data-sim={o.sim}
          className={`px-3.5 min-h-11 rounded-lg font-semibold transition-colors ${wide ? 'grow basis-0' : ''} ${value === o.value ? 'bg-ink text-card' : 'hover:bg-rule'}`}>{o.label}</button>
      ))}
    </div>
  );
}
export function Dialog({ open, onClose, title, children }) {
  const ref = useRef();
  const { t } = useLang();
  useEffect(() => {
    if (open && !ref.current.open) ref.current.showModal();
    if (!open && ref.current.open) ref.current.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label={title}
      className="m-auto max-sm:mb-0 w-full max-w-xl max-h-[92dvh] rounded-2xl max-sm:rounded-b-none p-0 text-ink bg-card backdrop:bg-[#0a1029]/65 open:rise">
      {open && (
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4 mb-3">
            <h2>{title}</h2>
            <button type="button" onClick={onClose} className="-mt-1.5 -mr-2 size-11 grid place-items-center rounded-lg hover:bg-wash" aria-label={t('close')}><Icon name="cross" /></button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
/** Asks once more before something is taken away. */
export function Sure({ ask, onClose, onYes, yes, busy, error }) {
  const { t } = useLang();
  return (
    <Dialog open={!!ask} onClose={onClose} title={ask?.title ?? ''}>
      <p className="mb-5">{ask?.text}</p>
      <Problem error={error} />
      <div className="flex flex-wrap gap-3 mt-4"><button type="button" className="btn btn-red" disabled={busy} onClick={onYes} data-sim="sure">{yes}</button><button type="button" className="btn btn-line" onClick={onClose}>{t('cancel')}</button></div>
    </Dialog>
  );
}

/** Runs an async action; shows it is busy, and says in words what went wrong. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const run = async (fn) => {
    setBusy(true); setError(null);
    try { return await fn(); } catch (e) { if (!e.code) console.error(e); setError(e); return undefined; } finally { setBusy(false); }
  };
  return { busy, error, run, setError };
}
export function Problem({ error }) {
  const { why } = useLang();
  return error ? <Notice kind="bad">{why(error)}</Notice> : null;
}
export const Waiting = () => { const { t } = useLang(); return <p className="text-soft py-10" role="status">{t('loading')}</p>; };
export function Progress({ value, label }) {
  return (
    <div role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <p className="font-semibold mb-1">{label} {Math.round(value * 100)}%</p>
      <div className="h-2.5 rounded-full bg-wash overflow-hidden"><div className="h-full bg-turmeric transition-[width]" style={{ width: `${value * 100}%` }} /></div>
    </div>
  );
}

const round = 'inline-flex items-center justify-center gap-1.5 rounded-xl min-h-11 min-w-11 font-semibold transition-colors';
export function ThemeToggle({ className = 'bg-wash hover:bg-rule' }) {
  const { t } = useLang();
  const dark = useTheme() === 'dark';
  return (
    <button type="button" role="switch" aria-checked={dark} aria-label={t('theme.dark')} title={t(dark ? 'theme.toLight' : 'theme.toDark')} data-sim="theme" onClick={(e) => toggleTheme(e.currentTarget)}
      className={`${round} ${className} px-1.5`}>
      <span className="relative w-14 h-8 rounded-full bg-[#8fd0f5] dark:bg-[#2f3b78] border-2 border-[#1b2a5b] dark:border-[#c9d3f7] grid items-center">
        <span className="absolute left-0.5 size-6 rounded-full grid place-items-center bg-[#ffd257] text-[#1b2a5b] dark:bg-[#edf1ff] dark:translate-x-6 transition-transform duration-200"><Icon name={dark ? 'moon' : 'day'} size={16} /></span>
      </span>
    </button>
  );
}
export function LangToggle({ className = 'bg-wash hover:bg-rule' }) {
  const { lang } = useLang();
  return LANGUAGES.filter((l) => l.code !== lang).map((l) => <button key={l.code} type="button" lang={l.code} onClick={() => setLang(l.code)} className={`${round} ${className} px-3`}>{l.name}</button>);
}
