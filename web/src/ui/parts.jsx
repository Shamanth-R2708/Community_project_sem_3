import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'wouter';
import { Icon } from './icons.jsx';
import { useLang } from '../lib/i18n.js';
import { useApp } from '../lib/state.js';

export const svgUrl = (svg) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

export function Title({ children, sub, back }) {
  const { t } = useLang();
  const ref = useRef();
  // Move focus to the new page's heading so a screen reader announces it.
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { document.title = `${ref.current?.textContent ?? ''} · Pustaka`; });
  return (
    <header className="mb-6">
      {back && <Link href={back} className="inline-flex items-center gap-1 min-h-11 text-soft hover:text-ink font-semibold no-print"><Icon name="left" size={18} />{t('back')}</Link>}
      <h1 ref={ref} tabIndex={-1} className="outline-none">{children}</h1>
      {sub && <p className="text-soft mt-1 max-w-[60ch]">{sub}</p>}
    </header>
  );
}

export function Cover({ chapter, size = 'shelf' }) {
  const { t, tx, num } = useLang();
  const catalog = useApp((s) => s.catalog);
  const saved = useApp((s) => s.saved);
  const subject = catalog?.subjects.find((s) => s.id === chapter.subject);
  const items = catalog ? [...catalog.resources, ...catalog.quizzes].filter((x) => x.chapterId === chapter.id) : [];
  const kept = items.length > 0 && items.every((x) => saved[x.id]);
  return (
    <div className="book-cover relative aspect-[3/4] flex flex-col pl-[15px] overflow-hidden" style={{ '--cloth': `var(--color-${chapter.subject}, var(--color-wash))` }}>
      <div className="bg-white border-2 border-ink rounded-sm m-1.5 sm:m-2 !mb-0 px-1.5 sm:px-2 py-1.5">
        <p className="text-[0.76rem] leading-tight text-soft font-semibold flex justify-between gap-1"><span className="truncate">{tx(subject?.name)}</span><span>{num(chapter.grade)}</span></p>
        <p className={`font-display leading-[1.2] mt-0.5 break-words ${size === 'big' ? 'text-[1.45rem]' : 'text-[0.9rem] sm:text-[1.02rem] line-clamp-3'}`}>{tx(chapter.title)}</p>
      </div>
      <div className="grow basis-0 min-h-0 p-2 flex items-center justify-center">
        {chapter.cover ? <img src={svgUrl(chapter.cover)} alt="" className="size-full object-contain" /> : <Icon name="book" size={54} />}
      </div>
      {kept && (
        <span className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 rounded bg-ink text-white text-[0.76rem] font-semibold pl-1 pr-1.5 py-0.5">
          <Icon name="done" size={14} />{t('saved')}
        </span>
      )}
    </div>
  );
}

/** Books standing on a wooden board. */
export function Shelf({ chapters, label }) {
  return (
    <section className="mb-9" aria-label={label}>
      {label && <h2 className="mb-3">{label}</h2>}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.7rem,1fr))] sm:grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-x-4 -mx-2 px-2 overflow-x-clip">
        {chapters.map((c) => (
          <li key={c.id} className="group flex flex-col justify-end max-w-[13rem]">
            <Link href={`/chapter/${c.id}`} className="block mx-1 transition-transform hover:-translate-y-1.5 active:translate-y-0"><Cover chapter={c} /></Link>
            <div className="board mb-6 -mx-2.5 group-last:-mr-[100vw]" />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Empty({ title, children, icon = 'shelf' }) {
  return (
    <div className="border-2 border-dashed border-rule rounded-xl px-6 py-10 text-center">
      <Icon name={icon} size={40} className="mx-auto text-soft" />
      <p className="font-display text-xl mt-2">{title}</p>
      {children && <div className="text-soft mt-1 max-w-[46ch] mx-auto">{children}</div>}
    </div>
  );
}

export function Notice({ kind = 'info', children, ...rest }) {
  const c = { info: 'border-ink', bad: 'border-kumkum', good: 'border-leaf', warn: 'border-turmeric' }[kind];
  return <div className={`notice ${c}`} role={kind === 'bad' ? 'alert' : undefined} {...rest}>{children}</div>;
}

export function Field({ label, hint, children }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block font-semibold mb-1">{label}</label>
      {hint && <p id={`${id}h`} className="text-soft text-[0.93rem] mb-1.5">{hint}</p>}
      {children({ id, 'aria-describedby': hint ? `${id}h` : undefined, className: 'field' })}
    </div>
  );
}

/** A row of choices where one is on. */
export function Choice({ label, value, onChange, options, small }) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap rounded-lg border-2 border-ink overflow-hidden bg-white">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} lang={o.lang}
          className={`px-3.5 ${small ? 'min-h-10' : 'min-h-11'} font-semibold ${value === o.value ? 'bg-ink text-white' : 'hover:bg-wash'}`}>{o.label}</button>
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
      className="m-auto max-sm:mb-0 w-full max-w-xl max-h-[92dvh] rounded-xl max-sm:rounded-b-none p-0 text-ink backdrop:bg-ink/55">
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
