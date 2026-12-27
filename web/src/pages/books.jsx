import { useEffect, useState } from 'react';
import { Link, useSearch } from 'wouter';
import { useApp } from '../lib/state.js';
import { useLang, lang as langTag } from '../lib/i18n.js';
import { find, partsOf, allOf, keptState } from '../lib/library.js';
import { GRADES, SUBJECTS, subjectsFor } from '../../../shared/subjects.js';
import { Art, coverOf, Title, Empty, Notice, Waiting } from '../ui/parts.jsx';
import { Keep } from '../ui/keep.jsx';
import { Icon } from '../ui/icons.jsx';

function Row({ book }) {
  const { t, tx, num, subject } = useLang();
  const catalog = useApp((s) => s.catalog);
  const { quizzes, media } = partsOf(catalog, book.id);
  return (
    <li data-subject={book.subject} className="sheet p-3 sm:p-4 flex flex-wrap items-center gap-x-4 gap-y-3 relative overflow-hidden">
      <span className="absolute inset-y-0 left-0 w-2" style={{ background: 'var(--bright)' }} />
      <span className="panel rounded-xl p-1.5 ml-2 shrink-0"><Art of={coverOf(book)} max={110} className="size-14" /></span>
      <span className="min-w-0 grow basis-56">
        <Link href={`/book/${book.id}`} className="font-display text-[1.12rem] leading-tight block hover:underline underline-offset-4 break-words py-1" lang={langTag(tx(book.title))}>{tx(book.title)}</Link>
        <span className="text-soft text-[0.92rem]">{t('class', { n: num(book.grade) })} · {subject(book.subject)} · {t('count.quizzes', { count: quizzes.length })} · {t('count.media', { count: media.length })}{!book.builtin && ` · ${book.author}`}</span>
      </span>
      <Keep book={book} small />
    </li>
  );
}

export function AllBooks() {
  const { t, num, subject } = useLang();
  const mineFirst = useSearch() === 'mine';
  const catalog = useApp((s) => s.catalog);
  const user = useApp((s) => s.user);
  const [f, setF] = useState({ q: '', grade: '', subject: '', mine: mineFirst });
  const [shown, setShown] = useState(12);
  useEffect(() => setShown(12), [f]);
  if (!catalog) return <Waiting />;
  const rows = find(catalog, { q: f.q, grade: Number(f.grade) || null, subject: f.subject || null, author: f.mine ? user.id : null });
  const subjects = f.grade ? subjectsFor(Number(f.grade)) : Object.keys(SUBJECTS);
  return (
    <>
      <Title sub={t('books.sub')}>{t('nav.books')}</Title>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid sm:grid-cols-[1fr_10rem_12rem_auto] gap-3 mb-5">
        <label className="relative"><span className="sr-only">{t('books.search')}</span><Icon name="search" className="absolute left-3 top-3.5 text-soft" /><input type="search" className="field pl-11" placeholder={t('books.search')} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></label>
        <select className="field" aria-label={t('books.class')} value={f.grade} onChange={(e) => setF({ ...f, grade: e.target.value, subject: '' })}><option value="">{t('books.allClasses')}</option>{GRADES.map((g) => <option key={g} value={g}>{t('class', { n: num(g) })}</option>)}</select>
        <select className="field" aria-label={t('books.subject')} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })}><option value="">{t('books.allSubjects')}</option>{subjects.map((s) => <option key={s} value={s}>{subject(s)}</option>)}</select>
        {user.role === 'teacher' && <button type="button" aria-pressed={f.mine} className={`btn ${f.mine ? '' : 'btn-line'}`} onClick={() => setF({ ...f, mine: !f.mine })}>{t('books.mine')}</button>}
      </form>
      <p className="text-soft mb-3" role="status">{t('books.found', { count: rows.length })}</p>
      {rows.length ? <ul className="space-y-3">{rows.slice(0, shown).map((b) => <Row key={b.id} book={b} />)}</ul>
        : <Empty title={t(f.mine && !f.q ? 'books.noneMine' : 'books.none')} art="magnifier book">{f.mine && !f.q ? <Link href="/upload" className="btn mt-4">{t('home.upload')}</Link> : t('books.noneText')}</Empty>}
      {rows.length > shown && <button type="button" className="btn btn-line mt-5" onClick={() => setShown(shown + 24)}>{t('books.more', { count: rows.length - shown })}</button>}
    </>
  );
}

export function SavedBooks() {
  const { t, size } = useLang();
  const catalog = useApp((s) => s.catalog);
  const saved = useApp((s) => s.saved);
  const rows = (catalog?.books ?? []).filter((b) => keptState(saved, allOf(catalog, b)) !== 'none');
  const bytes = Object.values(saved).reduce((n, x) => n + x.bytes, 0);
  return (
    <>
      <Title sub={t('saved.sub')}>{t('nav.saved')}</Title>
      {!isSecureContext && <div className="mb-5"><Notice kind="warn">{t('saved.address')}</Notice></div>}
      {rows.length ? <><p className="mb-3">{t('saved.using', { size: size(bytes) })}</p><ul className="space-y-3">{rows.map((b) => <Row key={b.id} book={b} />)}</ul></>
        : <Empty title={t('saved.none')} art="boat cloud">{t('saved.noneText')}<div><Link href="/books" className="btn mt-4">{t('nav.books')}</Link></div></Empty>}
    </>
  );
}
