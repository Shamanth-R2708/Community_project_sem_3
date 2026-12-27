import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { useApp } from '../lib/state.js';
import { useLang, lang as langTag } from '../lib/i18n.js';
import { api, post } from '../lib/api.js';
import { booksOn } from '../lib/library.js';
import { GRADES, subjectsFor } from '../../../shared/subjects.js';
import { Landscape } from '../ui/landscape.jsx';
import { plantSvg } from '../ui/art.js';
import { Art, SUBJECT_ART, coverOf, Title, Dialog, Field, Problem, useAction, Notice } from '../ui/parts.jsx';
import { Icon } from '../ui/icons.jsx';

export function Home() {
  const user = useApp((s) => s.user);
  return user.role === 'teacher' ? <TeacherHome user={user} /> : <StudentHome user={user} />;
}

function Hero({ children, title, sub }) {
  return (
    <section className="relative overflow-hidden rounded-3xl min-h-60 sm:min-h-64 mb-8 flex items-start">
      <Landscape className="absolute inset-0 size-full" />
      <div className="relative m-4 sm:m-6 max-w-[34rem]"><div className="rounded-2xl bg-card/93 px-5 py-4 [&_header]:mb-0"><Title sub={sub}>{title}</Title>{children}</div></div>
    </section>
  );
}

/** Ten classes: a seed that has just opened grows into a tree full of mangoes. */
export function Classes({ mine }) {
  const { t, num } = useLang();
  const catalog = useApp((s) => s.catalog);
  return (
    <ul className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
      {GRADES.map((g, i) => {
        const n = (catalog?.books ?? []).filter((b) => b.grade === g).length;
        return (
          <li key={g} className="rise" style={{ animationDelay: `${i * 25}ms` }}>
            <Link href={`/grade/${g}`} data-sim={`grade-${g}`} className={`group block rounded-2xl overflow-hidden border-2 bg-card transition-transform hover:-translate-y-1 ${mine === g ? 'border-turmeric ring-2 ring-turmeric' : 'border-rule hover:border-ink'}`}>
              <span className="block bg-[linear-gradient(#cfeafb,#eef9e9)] dark:bg-[linear-gradient(#8fa6d8,#b9d6c4)] px-4 pt-2"><span className="block w-24 sm:w-28 mx-auto transition-transform origin-bottom group-hover:scale-105" dangerouslySetInnerHTML={{ __html: plantSvg(g) }} /></span>
              <span className="block px-3 py-2.5"><span className="font-display text-[1.15rem] leading-tight block">{t('class', { n: num(g) })}</span><span className="text-soft text-[0.9rem]">{mine === g ? t('home.yours') : t('count.books', { count: n })}</span></span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function StudentHome({ user }) {
  const { t, tx, num, subject } = useLang();
  const catalog = useApp((s) => s.catalog);
  const record = useApp((s) => s.record);
  const going = (record?.reading ?? []).filter((r) => !r.done).map((r) => ({ r, book: catalog?.books.find((b) => b.id === r.bookId) })).filter((x) => x.book).sort((a, b) => new Date(b.r.at) - new Date(a.r.at)).slice(0, 3);
  return (
    <>
      <Hero title={t('home.hello', { name: user.name.split(' ')[0] })} sub={t('class', { n: num(user.grade) })}>
        {user.admin && <p className="mt-2.5 inline-flex items-center gap-2 rounded-lg bg-wash px-3 py-1.5" data-sim="admin" title={user.admin.name}><Icon name="shield" size={20} /><span>{t('home.admin')}: <strong className="font-display tracking-wide">{user.admin.initials}</strong></span></p>}
      </Hero>
      {going.length > 0 && (
        <section className="mb-9"><h2 className="mb-3">{t('home.carryOn')}</h2>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{going.map(({ r, book }) => (
            <li key={book.id}><Link href={`/book/${book.id}/read`} data-subject={book.subject} className="flex items-center gap-3 rounded-2xl border border-rule p-2.5 hover:border-ink" style={{ background: 'var(--tint)' }}>
              <span className="panel rounded-xl p-1.5"><Art of={coverOf(book)} max={110} className="size-14" /></span>
              <span className="min-w-0"><span className="font-display leading-tight block truncate" lang={langTag(tx(book.title))}>{tx(book.title)}</span><span className="text-soft text-[0.9rem]">{t('pageOf', { n: num(r.page), of: num(r.pages) })}</span></span>
            </Link></li>))}</ul>
        </section>
      )}
      <section className="mb-9"><h2 className="mb-3">{t('home.mySubjects', { n: num(user.grade) })}</h2>
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {subjectsFor(user.grade).map((s) => (
            <li key={s}><Link href={`/grade/${user.grade}/${s}`} data-subject={s} data-sim={`mine-${s}`} className="block rounded-2xl p-2.5 text-white transition-transform hover:-translate-y-1" style={{ background: 'var(--deep)' }}>
              <span className="panel rounded-xl block p-2"><Art of={SUBJECT_ART[s]} max={260} className="h-16" /></span><span className="font-display block mt-2 leading-tight">{subject(s)}</span><span className="text-[0.88rem] text-white/95">{t('count.books', { count: booksOn(catalog, user.grade, s).length })}</span>
            </Link></li>))}
        </ul>
      </section>
      <h2 className="mb-3">{t('home.classes')}</h2>
      <Classes mine={user.grade} />
    </>
  );
}

function TeacherHome({ user }) {
  const { t, num } = useLang();
  const requests = useApp((s) => s.requests);
  const catalog = useApp((s) => s.catalog);
  const mine = (catalog?.books ?? []).filter((b) => b.authorId === user.id).length;
  const [resetting, setResetting] = useState(false);
  return (
    <>
      <Hero title={t('home.hello', { name: user.name })}>
        <p className="mt-1">{t('home.code')}</p>
        <p className="mt-1 flex flex-wrap items-center gap-3"><span data-sim="my-code" className="font-display text-[1.7rem] leading-none tracking-[.14em] bg-turmeric text-night rounded-lg px-3 pt-2 pb-1.5">{user.code}</span><Link href="/account" className="underline underline-offset-4 font-semibold py-2">{t('home.changeCode')}</Link></p>
      </Hero>
      {requests > 0 && (
        <Link href="/students" data-sim="see-requests" className="flex items-center gap-4 rounded-2xl bg-turmeric text-night px-5 py-4 mb-8 hover:bg-[#ffd05a]">
          <Art of="people" className="size-14 shrink-0" /><span className="grow font-display text-lg leading-snug">{t('home.requests', { count: requests })}</span><Icon name="right" />
        </Link>
      )}
      <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-9">
        {[['/upload', 'book pencil', 'home.upload', 'home.uploadText'], ['/books?mine', 'letter', 'home.mine', 'home.mineText'], ['/students', 'girl boy', 'nav.students', 'home.studentsText'], ['/results', 'star', 'nav.results', 'home.resultsText']].map(([to, art, name, text]) => (
          <li key={to}><Link href={to} data-sim={`go-${to.slice(1)}`} className="sheet block h-full p-3 hover:border-ink transition-colors">
            <Art of={art} className="h-16 rounded-xl p-2 bg-[#e9eff9] dark:bg-[#b9c6e8]" /><span className="font-display block mt-2.5 leading-tight">{t(name)}</span><span className="text-soft text-[0.92rem] leading-snug block mt-0.5">{t(text, { count: mine })}</span>
          </Link></li>))}
      </ul>
      <h2 className="mb-3">{t('home.classes')}</h2>
      <Classes />
      <Activity />
      <section className="mt-10 rounded-2xl border-2 border-[#b81f36] p-5 flex flex-wrap items-center gap-x-6 gap-y-3 justify-between">
        <div className="max-w-[60ch]"><h2>{t('reset.title')}</h2><p className="text-soft">{t('reset.short')}</p></div>
        <button type="button" className="btn btn-red" data-sim="reset" onClick={() => setResetting(true)}><Icon name="trash" />{t('reset.title')}</button>
      </section>
      <Reset open={resetting} onClose={() => setResetting(false)} />
    </>
  );
}

function Activity() {
  const { t, date } = useLang();
  const [rows, setRows] = useState([]);
  const people = useApp((s) => s.people);
  useEffect(() => { let on = true; api('/teach/activity').then((r) => on && setRows(r.slice(0, 6)), () => {}); return () => { on = false; }; }, [people]);
  if (!rows.length) return null;
  return (
    <section className="mt-10"><h2 className="mb-3">{t('home.activity')}</h2>
      <ul className="sheet divide-y divide-rule">{rows.map((a) => <li key={a.id} className="px-4 py-2.5 flex flex-wrap justify-between gap-x-4"><span>{t(`did.${a.action}`, { who: a.actor, what: a.target, defaultValue: a.action })}</span><time className="text-soft tabular-nums" dateTime={a.at}>{date(a.at, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</time></li>)}</ul>
    </section>
  );
}

function Reset({ open, onClose }) {
  const { t } = useLang();
  const [typed, setTyped] = useState('');
  const { busy, error, run } = useAction();
  useEffect(() => { if (!open) setTyped(''); }, [open]);
  return (
    <Dialog open={open} onClose={onClose} title={t('reset.title')}>
      <Notice kind="bad" role={undefined}><p>{t('reset.long')}</p></Notice>
      <p className="my-3">{t('reset.keeps')}</p>
      {/* The other end of this is the "reset" message, which every window hears. */}
      <form onSubmit={(e) => { e.preventDefault(); run(() => post('/teach/reset', { confirm: typed })); }} className="space-y-4">
        <Field label={t('reset.type')}>{(p) => <input {...p} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck="false" data-sim="reset-word" />}</Field>
        <Problem error={error} />
        <div className="flex flex-wrap gap-3"><button className="btn btn-red" data-sim="reset-yes" disabled={typed !== 'RESET' || busy}>{t('reset.yes')}</button><button type="button" className="btn btn-line" onClick={onClose}>{t('cancel')}</button></div>
      </form>
    </Dialog>
  );
}
