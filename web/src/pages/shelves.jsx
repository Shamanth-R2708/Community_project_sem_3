import { Link } from 'wouter';
import { useApp } from '../lib/state.js';
import { useLang } from '../lib/i18n.js';
import { booksOn } from '../lib/library.js';
import { subjectsFor, teaches, GRADES, LANGUAGE_PLACE } from '../../../shared/subjects.js';
import { plantSvg } from '../ui/art.js';
import { Art, SUBJECT_ART, coverOf, Title, Band, Shelf, Empty, Waiting } from '../ui/parts.jsx';
import { Icon } from '../ui/icons.jsx';
import { useTrail } from './trail.js';

const Nowhere = () => { const { t } = useLang(); return <Empty title={t('missing')} art="magnifier book"><Link href="/" className="btn mt-4">{t('nav.home')}</Link></Empty>; };

/** One class: a bookcase with a shelf for each subject. */
export function Grade({ grade }) {
  const { t, tx, num, subject } = useLang();
  const trail = useTrail();
  const catalog = useApp((s) => s.catalog);
  if (!GRADES.includes(grade)) return <Nowhere />;
  if (!catalog) return <Waiting />;
  return (
    <>
      <Title trail={trail()} sub={t('shelf.pick')} side={<span className="w-20 max-sm:hidden rounded-2xl px-2 pt-1 bg-[linear-gradient(#cfeafb,#eef9e9)] dark:bg-[linear-gradient(#8fa6d8,#b9d6c4)]" dangerouslySetInnerHTML={{ __html: plantSvg(grade) }} />}>{t('class', { n: num(grade) })}</Title>
      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-6">
        {subjectsFor(grade).map((s, i) => {
          const books = booksOn(catalog, grade, s);
          return (
            <li key={s} data-subject={s} className="rise" style={{ animationDelay: `${i * 35}ms` }}>
              <Link href={`/grade/${grade}/${s}`} data-sim={`shelf-${s}`} className="group block rounded-2xl overflow-hidden border border-rule hover:border-ink" style={{ background: 'var(--tint)' }}>
                <span className="relative flex items-end h-40 px-4 pt-4 gap-2 overflow-hidden">
                  {books.slice(0, 3).map((b) => (
                    <span key={b.id} className="book-cover w-[4.6rem] h-[6.8rem] shrink-0 pl-[14px] pr-1 pt-1 flex flex-col transition-transform group-hover:-translate-y-1">
                      <span className="book-label rounded-[2px] text-[0.62rem] leading-[1.25] font-semibold px-1 py-0.5 line-clamp-2 h-[2.6em] shrink-0 box-content">{tx(b.title)}</span>
                      <span className="grow min-h-0 panel rounded-[3px] my-1 p-0.5"><Art of={coverOf(b)} max={110} className="size-full" /></span>
                    </span>
                  ))}
                  {books.length > 3 && <span className="self-center font-display text-lg">+{num(books.length - 3)}</span>}
                  <span className="ml-auto self-center opacity-95"><Art of={SUBJECT_ART[s].split(' ').at(-1)} className="size-16" /></span>
                </span>
                <span className="board block" />
                <span className="flex items-center justify-between gap-3 px-4 py-3 text-white" style={{ background: 'var(--deep)' }}>
                  <span><span className="font-display text-[1.2rem] leading-tight block">{subject(s)}</span><span className="text-[0.9rem] text-white/95">{LANGUAGE_PLACE[s] ? `${t(`place.${LANGUAGE_PLACE[s]}`)} · ` : ''}{t('count.books', { count: books.length })}</span></span>
                  <Icon name="right" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** One subject's shelf in one class. */
export function Subject({ grade, subject: s }) {
  const { t, num, subject } = useLang();
  const trail = useTrail();
  const catalog = useApp((st) => st.catalog);
  const teacher = useApp((st) => st.user?.role === 'teacher');
  if (!teaches(grade, s)) return <Nowhere />;
  if (!catalog) return <Waiting />;
  const books = booksOn(catalog, grade, s);
  return (
    <>
      <Band subject={s} trail={trail({ grade })} title={subject(s)} sub={`${t('class', { n: num(grade) })} · ${t('count.books', { count: books.length })}`} />
      <Shelf label={subject(s)} books={books} end={teacher && (
        <Link href={`/upload?grade=${grade}&subject=${s}`} data-sim="add-book" className="mx-1 aspect-[3/4] rounded-xl border-2 border-dashed border-soft grid place-items-center text-center p-3 font-semibold hover:border-ink hover:bg-wash"><span><Icon name="plus" size={34} className="mx-auto mb-2" />{t('teach.addBook')}</span></Link>
      )} />
    </>
  );
}
