import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useApp, toast } from '../lib/state.js';
import { useLang, lang as langTag } from '../lib/i18n.js';
import { del } from '../lib/api.js';
import { partsOf, syncCatalog } from '../lib/library.js';
import { percent } from '../../../shared/grading.js';
import { Art, Band, Cover, Empty, Sure, useAction, Waiting } from '../ui/parts.jsx';
import { Keep } from '../ui/keep.jsx';
import { Icon } from '../ui/icons.jsx';
import { useTrail } from './trail.js';

/** A book opens to three doors: its chapter, its quizzes, its photos and videos. */
export function Book({ id }) {
  const { t, tx, num, subject } = useLang();
  const trail = useTrail();
  const [, go] = useLocation();
  const catalog = useApp((s) => s.catalog);
  const record = useApp((s) => s.record);
  const user = useApp((s) => s.user);
  const [ask, setAsk] = useState(null);
  const { busy, error, run } = useAction();
  if (!catalog) return <Waiting />;
  const book = catalog.books.find((b) => b.id === id);
  if (!book) return <Empty title={t('error.not_found')} art="magnifier book"><Link href="/" className="btn mt-4">{t('nav.home')}</Link></Empty>;
  const { quizzes, media } = partsOf(catalog, id);
  const teacher = user.role === 'teacher';
  const mine = book.authorId === user.id;
  const read = record?.reading.find((r) => r.bookId === id);
  const best = (q) => { const a = (record?.attempts ?? []).filter((x) => x.quizId === q.id).map((x) => percent(x.correct, x.total)); return a.length ? Math.max(...a) : null; };
  const remove = () => run(async () => {
    const { path, back } = ask;
    await del(path);
    await syncCatalog();
    setAsk(null); toast(t('teach.removed'));
    if (back) go(back);
  });
  const door = 'group sheet overflow-hidden flex flex-col';
  const head = (art, title, sub) => <><span className="panel block p-3"><Art of={art} max={260} className="h-26 w-full" /></span><span className="block px-4 pt-3"><span className="font-display text-[1.25rem] leading-tight block">{title}</span><span className="text-soft text-[0.94rem]">{sub}</span></span></>;
  return (
    <>
      <Band subject={book.subject} trail={trail({ grade: book.grade, subject: book.subject })} title={tx(book.title)} sub={tx(book.summary)} art={book.cover?.startsWith('<svg') ? undefined : book.cover}>
        <p className="mt-2 text-[0.95rem] text-white/95">{subject(book.subject)} · {t('class', { n: num(book.grade) })} · {book.builtin ? t('book.example') : t('book.by', { name: book.author })}</p>
      </Band>
      <div className="grid md:grid-cols-[12.5rem_1fr] gap-7">
        <div className="max-md:hidden"><Cover book={book} big /></div>
        <div>
          <div className="mb-5"><Keep book={book} /></div>
          <ul data-subject={book.subject} className="grid sm:grid-cols-3 gap-4">
            <li className={door}><Link href={`/book/${id}/read`} data-sim="read" className="block pb-4 hover:bg-wash h-full">{head('book', t(book.kind === 'pdf' ? 'book.readPdf' : 'book.read'), read ? (read.done ? t('book.finished') : t('pageOf', { n: num(read.page), of: num(read.pages) })) : t(book.kind === 'pdf' ? 'book.pdf' : 'book.chapter'))}</Link></li>
            <li className={door}>
              {head("'?' pencil", t('book.quiz'), t('count.quizzes', { count: quizzes.length }))}
              <ul className="mt-2 mb-1 border-t border-rule divide-y divide-rule grow">
                {quizzes.map((q) => (
                  <li key={q.id} className="flex items-center">
                    <Link href={`/quiz/${q.id}`} data-sim={`quiz-${q.builtin ? 'example' : 'new'}`} className="grow min-w-0 px-4 py-2.5 hover:bg-wash"><span className="font-semibold leading-tight block break-words" lang={langTag(tx(q.title))}>{tx(q.title)}</span><span className="text-soft text-[0.9rem]">{t('count.questions', { count: q.questions })}{best(q) !== null && ` · ${t('book.best', { n: num(best(q)) })}`}</span></Link>
                    {q.authorId === user.id && <>
                      <Link href={`/quiz/${q.id}/edit`} className="size-11 grid place-items-center rounded-lg hover:bg-wash" aria-label={`${t('teach.edit')}: ${tx(q.title)}`}><Icon name="edit" size={20} /></Link>
                      <button type="button" className="size-11 grid place-items-center rounded-lg hover:bg-wash" aria-label={`${t('teach.remove')}: ${tx(q.title)}`} onClick={() => setAsk({ title: t('teach.removeQuiz'), text: t('teach.removeText', { title: tx(q.title) }), path: `/teach/quizzes/${q.id}` })}><Icon name="trash" size={20} /></button>
                    </>}
                  </li>
                ))}
              </ul>
              {teacher && <Link href={`/book/${id}/quiz`} data-sim="add-quiz" className="btn btn-line btn-small m-3 mt-1"><Icon name="plus" size={18} />{t('teach.addQuiz')}</Link>}
            </li>
            <li className={door}>
              <Link href={`/book/${id}/photos`} data-sim="photos" className="block pb-4 hover:bg-wash grow">{head('eye star', t('book.photos'), t('count.media', { count: media.length }))}</Link>
              {teacher && <Link href={`/book/${id}/photos?add`} data-sim="add-media" className="btn btn-line btn-small m-3 mt-1"><Icon name="plus" size={18} />{t('teach.addMedia')}</Link>}
            </li>
          </ul>
          {teacher && mine && (
            <div className="flex flex-wrap gap-2 mt-5">
              <Link href={`/upload/${id}`} className="btn btn-line btn-small"><Icon name="edit" size={18} />{t('teach.replace')}</Link>
              <button type="button" className="btn btn-plain btn-small !text-kumkum" onClick={() => setAsk({ title: t('teach.removeBook'), text: t('teach.removeBookText', { title: tx(book.title) }), path: `/teach/books/${id}`, back: `/grade/${book.grade}/${book.subject}` })}><Icon name="trash" size={18} />{t('teach.removeBook')}</button>
            </div>
          )}
        </div>
      </div>
      <Sure ask={ask} onClose={() => setAsk(null)} onYes={remove} yes={t('teach.remove')} busy={busy} error={error} />
    </>
  );
}
