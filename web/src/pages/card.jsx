import { Link } from 'wouter';
import { useApp } from '../lib/state.js';
import { useLang } from '../lib/i18n.js';
import { percent } from '../../../shared/grading.js';
import { STAMPS, activeDays } from '../../../shared/stamps.js';
import { signOut } from '../lib/session.js';
import { Title, Empty } from '../ui/parts.jsx';
import { StampMark, Icon } from '../ui/icons.jsx';

/** The school library card: who you are, and a date stamp for every day you came. */
export function LibraryCard({ heading }) {
  const { t, tx, date, num } = useLang();
  const user = useApp((s) => s.user);
  const record = useApp((s) => s.record);
  const days = record ? activeDays(record) : [];
  const shown = days.slice(-10);
  const H = heading ? 'h1' : 'p';
  return (
    <section className="sheet !border-2 !border-ink mb-8 grid md:grid-cols-[1fr_1.15fr] overflow-hidden" aria-label={t('card.title')}>
      <div className="p-5 sm:p-6">
        <p className="text-soft font-semibold">{t('card.title')}</p>
        <H className="font-display text-[1.9rem] leading-tight mt-1">{user.name}</H>
        <p className="mt-1">{t('card.class', { n: `${num(user.class.grade)}${user.class.section}`, roll: num(user.rollNo) })}</p>
        <p className="text-soft">{tx(user.school.name)}</p>
      </div>
      <div className="border-t-2 md:border-t-0 md:border-l-2 border-dashed border-ink/40 p-5 sm:p-6 bg-wash/50">
        <p className="font-semibold mb-3">{days.length ? t('card.days', { count: days.length }) : t('card.noDays')}</p>
        <ol className="grid grid-cols-5 gap-2">
          {Array.from({ length: 10 }, (_, i) => shown[i]).map((d, i) => (
            <li key={d ?? i} className="h-11 border-b-2 border-rule grid place-items-center">
              {d && <span className="date-stamp px-1 text-[0.8rem] leading-[1.55rem] font-bold whitespace-nowrap" style={{ transform: `rotate(${((i * 37) % 13) - 6}deg)` }}>{date(`${d}T06:30:00Z`)}</span>}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Card() {
  const { t, tx, date } = useLang();
  const record = useApp((s) => s.record);
  const catalog = useApp((s) => s.catalog);
  const pending = useApp((s) => s.pending);
  if (!record || !catalog) return null;
  const quizzes = [...new Set(record.attempts.map((a) => a.quizId))].map((id) => {
    const tries = record.attempts.filter((a) => a.quizId === id);
    return { quiz: catalog.quizzes.find((q) => q.id === id), id, tries, best: Math.max(...tries.map((a) => percent(a.correct, a.total))), last: tries[0].at };
  }).filter((x) => x.quiz);
  return (
    <>
      <Title>{t('nav.card')}</Title>
      <LibraryCard />
      <h2 className="mb-3">{t('card.stamps')}</h2>
      <ul className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4 mb-9">
        {STAMPS.map((s) => {
          const got = record.stamps.includes(s);
          return (
            <li key={s} className="text-center">
              <div className="grid place-items-center mb-1.5"><StampMark id={s} earned={got} /></div>
              <p className={`font-semibold leading-tight ${got ? '' : 'text-soft'}`}>{t(`stamp.${s}.name`)}</p>
              <p className="text-soft text-[0.9rem] leading-snug">{got ? <span className="sr-only">{t('card.earned')}</span> : t(`stamp.${s}.how`)}</p>
            </li>
          );
        })}
      </ul>
      <h2 className="mb-3">{t('card.quizzes')}</h2>
      {quizzes.length ? (
        <ul className="sheet divide-y divide-rule mb-8">
          {quizzes.map((x) => (
            <li key={x.id}><Link href={`/quiz/${x.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-wash">
              <span className="grow"><span className="font-semibold block">{tx(x.quiz.title)}</span><span className="text-soft text-[0.93rem]">{t('card.tries', { count: x.tries.length })} · {date(x.last)}</span></span>
              <span className="font-display text-xl tabular-nums">{x.best}%</span><Icon name="again" size={20} />
            </Link></li>
          ))}
        </ul>
      ) : <div className="mb-8"><Empty title={t('card.noQuiz')} icon="quiz" /></div>}
      {pending > 0 && <p className="text-soft mb-4">{t('card.pending', { count: pending })}</p>}
      <button type="button" className="btn btn-line" onClick={signOut}><Icon name="out" />{t('signOut')}</button>
    </>
  );
}
