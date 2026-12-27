import { Link } from 'wouter';
import { useState } from 'react';
import { useApp } from '../lib/state.js';
import { useLang } from '../lib/i18n.js';
import { shelf, itemsOf } from '../lib/library.js';
import { Shelf, Title, Empty, Waiting } from '../ui/parts.jsx';
import { Icon } from '../ui/icons.jsx';
import { LibraryCard } from './card.jsx';

export function Home() {
  const user = useApp((s) => s.user);
  const catalog = useApp((s) => s.catalog);
  const online = useApp((s) => s.online);
  const { t } = useLang();
  if (!catalog) return online ? <Waiting /> : <Empty title={t('needsNet')} icon="offline">{t('firstVisit')}</Empty>;
  return user?.role === 'student' ? <Desk /> : <Door />;
}

/** Someone who has not signed in: pick a class, see its books. */
function Door() {
  const { t, num } = useLang();
  const catalog = useApp((s) => s.catalog);
  const [grade, setGrade] = useState(() => Number(sessionStorage.getItem('grade')) || 5);
  const books = shelf(catalog, grade);
  const choose = (g) => { setGrade(g); sessionStorage.setItem('grade', g); };
  return (
    <>
      <Title sub={t('home.sub')}>{t('home.title')}</Title>
      <div role="group" aria-label={t('home.pick')} className="grid grid-cols-4 sm:grid-cols-8 gap-2 mb-8">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((g) => (
          <button key={g} type="button" aria-pressed={g === grade} onClick={() => choose(g)}
            className={`rounded-lg border-2 border-ink min-h-16 leading-none ${g === grade ? 'bg-turmeric' : 'bg-white hover:bg-wash'}`}>
            <span className="block text-[0.8rem] font-semibold mb-1">{t('class')}</span>
            <span className="font-display text-2xl">{num(g)}</span>
          </button>
        ))}
      </div>
      {books.length ? <Shelf chapters={books} label={t('home.shelf', { n: grade })} /> : <Empty title={t('home.emptyTitle', { n: grade })}>{t('home.emptyText')}</Empty>}
    </>
  );
}

/** A student's own desk: card, work from the teacher, the open book, the class shelf. */
function Desk() {
  const { t, tx, date, num } = useLang();
  const user = useApp((s) => s.user);
  const catalog = useApp((s) => s.catalog);
  const record = useApp((s) => s.record);
  const books = shelf(catalog, user.class.grade);
  const open = [...(record?.reading ?? [])].filter((r) => !r.done).sort((a, b) => new Date(b.at) - new Date(a.at))
    .map((r) => ({ ...r, item: catalog.resources.find((x) => x.id === r.resourceId) })).find((r) => r.item);
  const tasks = (record?.assignments ?? []).map((a) => {
    const chapter = catalog.chapters.find((c) => c.id === a.chapterId);
    if (!chapter) return null;
    const { quizzes, resources } = itemsOf(catalog, chapter.id);
    const done = quizzes.length ? quizzes.some((q) => record.attempts.some((x) => x.quizId === q.id)) : resources.some((r) => record.reading.some((x) => x.resourceId === r.id && x.done));
    return { ...a, chapter, done };
  }).filter(Boolean);
  return (
    <>
      <LibraryCard heading />
      {(tasks.length > 0 || open) && (
        <div className="grid md:grid-cols-2 gap-4 mb-9">
          {open && (
            <Link href={`/item/${open.item.id}`} className="sheet p-4 flex items-center gap-4 hover:border-ink">
              <Icon name="book" size={34} />
              <span className="grow"><span className="block text-soft font-semibold text-[0.93rem]">{t('home.carryOn')}</span>
                <span className="font-display text-lg leading-tight block">{tx(open.item.title)}</span>
                <span className="text-soft text-[0.93rem]">{t('pageOf', { n: num(open.page), of: num(open.pages) })}</span></span>
              <Icon name="right" />
            </Link>
          )}
          {tasks.map((a) => (
            <Link key={a.id} href={`/chapter/${a.chapter.id}`} className="sheet p-4 flex items-center gap-4 hover:border-ink">
              <Icon name={a.done ? 'done' : 'note'} size={34} className={a.done ? 'text-leaf' : ''} />
              <span className="grow"><span className="block text-soft font-semibold text-[0.93rem]">{t('home.fromTeacher')}{a.due && !a.done ? ` · ${t('home.due', { date: date(a.due) })}` : ''}{a.done ? ` · ${t('home.taskDone')}` : ''}</span>
                <span className="font-display text-lg leading-tight block">{tx(a.chapter.title)}</span>
                {a.note && <span className="text-[0.97rem]">{a.note}</span>}</span>
              <Icon name="right" />
            </Link>
          ))}
        </div>
      )}
      {books.length ? <Shelf chapters={books} label={t('home.shelf', { n: user.class.grade })} /> : <Empty title={t('home.emptyTitle', { n: user.class.grade })}>{t('home.emptyText')}</Empty>}
    </>
  );
}
