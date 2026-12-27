import { Link } from 'wouter';
import { useApp } from '../lib/state.js';
import { useLang, lang as langTag } from '../lib/i18n.js';
import { percent } from '../../../shared/grading.js';
import { STAMPS, activeDays } from '../../../shared/stamps.js';
import { Title, Empty, Waiting } from '../ui/parts.jsx';
import { StampMark, Icon } from '../ui/icons.jsx';

/** The library card: who you are, and a date stamp for every day you came. */
export function Progress() {
  const { t, tx, date, num, subject } = useLang();
  const [user, record, catalog, pending] = useApp((s) => [s.user, s.record, s.catalog, s.pending]);
  if (!record || !catalog) return <Waiting />;
  const days = activeDays(record), shown = days.slice(-10);
  const quizzes = [...new Set(record.attempts.map((a) => a.quizId))].map((id) => {
    const tries = record.attempts.filter((a) => a.quizId === id);
    return { quiz: catalog.quizzes.find((q) => q.id === id), id, tries, best: Math.max(...tries.map((a) => percent(a.correct, a.total))), last: tries[0].at };
  }).filter((x) => x.quiz);
  return (
    <>
      <Title>{t('nav.progress')}</Title>
      <section className="sheet !border-2 !border-ink mb-8 grid md:grid-cols-[1fr_1.15fr] overflow-hidden" aria-label={t('card.title')}>
        <div className="p-5 sm:p-6">
          <p className="text-soft font-semibold">{t('card.title')}</p>
          <p className="font-display text-[1.9rem] leading-tight mt-1">{user.name}</p>
          <p className="mt-1">{t('class', { n: num(user.grade) })}</p>
          {user.admin && <p className="text-soft">{t('home.admin')}: <strong className="text-ink">{user.admin.initials}</strong></p>}
        </div>
        <div className="border-t-2 md:border-t-0 md:border-l-2 border-dashed border-soft p-5 sm:p-6 bg-wash/60">
          <p className="font-semibold mb-3">{days.length ? t('card.days', { count: days.length }) : t('card.noDays')}</p>
          <ol className="grid grid-cols-5 gap-2">{Array.from({ length: 10 }, (_, i) => shown[i]).map((d, i) => (
            <li key={d ?? i} className="h-11 border-b-2 border-rule grid place-items-center">{d && <span className="date-stamp px-1 text-[0.8rem] leading-[1.55rem] font-bold whitespace-nowrap" style={{ transform: `rotate(${((i * 37) % 13) - 6}deg)` }}>{date(`${d}T06:30:00Z`)}</span>}</li>))}
          </ol>
        </div>
      </section>
      <h2 className="mb-3">{t('card.stamps')}</h2>
      <ul className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4 mb-9">{STAMPS.map((s) => {
        const got = record.stamps.includes(s);
        return (
          <li key={s} className="text-center"><div className="grid place-items-center mb-1.5"><StampMark id={s} earned={got} /></div>
            <p className={`font-semibold leading-tight ${got ? '' : 'text-soft'}`}>{t(`stamp.${s}.name`)}</p>
            <p className="text-soft text-[0.9rem] leading-snug">{got ? <span className="sr-only">{t('card.earned')}</span> : t(`stamp.${s}.how`)}</p></li>);
      })}</ul>
      <h2 className="mb-3">{t('card.quizzes')}</h2>
      {pending > 0 && <p className="text-soft mb-3 flex gap-2 items-center"><Icon name="offline" size={20} />{t('toSend', { count: pending })}</p>}
      {quizzes.length ? (
        <ul className="sheet divide-y divide-rule overflow-hidden">{quizzes.map((x) => {
          const book = catalog.books.find((b) => b.id === x.quiz.bookId);
          return (
            <li key={x.id} data-subject={book?.subject}><Link href={`/quiz/${x.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-wash border-l-8" style={{ borderColor: 'var(--bright)' }}>
              <span className="grow min-w-0"><span className="font-semibold block break-words" lang={langTag(tx(x.quiz.title))}>{tx(x.quiz.title)}</span><span className="text-soft text-[0.92rem]">{subject(book?.subject)} · {t('card.tries', { count: x.tries.length })} · {date(x.last)}</span></span>
              <span className="font-display text-xl tabular-nums">{num(x.best)}%</span><Icon name="again" size={20} />
            </Link></li>);
        })}</ul>
      ) : <Empty title={t('card.noQuiz')} art="'?' star"><Link href={`/grade/${user.grade}`} className="btn mt-4">{t('card.findQuiz')}</Link></Empty>}
    </>
  );
}
