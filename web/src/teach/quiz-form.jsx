import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useApp, toast } from '../lib/state.js';
import { useLang, lang as langTag, say } from '../lib/i18n.js';
import { post, put } from '../lib/api.js';
import { syncCatalog } from '../lib/library.js';
import { useItem } from '../lib/use-item.js';
import { QUIZ } from '../../../shared/limits.js';
import { Field, Notice, Problem, Title, useAction, Waiting } from '../ui/parts.jsx';
import { CannotOpen } from '../ui/keep.jsx';
import { Icon } from '../ui/icons.jsx';
import { useTrail } from '../pages/trail.js';

let n = 0;
const blank = () => ({ id: `q${Date.now().toString(36)}${n++}`, text: '', options: ['', '', ''], answer: null, why: '' });

/** 3 to 10 questions with three choices each. Any script can be typed or pasted. */
export default function QuizForm({ bookId, id }) {
  const catalog = useApp((s) => s.catalog);
  const { item, error } = useItem(id);
  if (error) return <CannotOpen error={error} />;
  if (!catalog || (id && !item)) return <Waiting />;
  const book = catalog.books.find((b) => b.id === (item?.bookId ?? bookId));
  if (!book) return <CannotOpen error={{ code: 'not_found' }} />;
  return <Form old={item} book={book} />;
}
function Form({ old, book }) {
  const { t, tx, num } = useLang();
  const trail = useTrail();
  const [, go] = useLocation();
  const [title, setTitle] = useState(old ? tx(old.title) : `${tx(book.title)}: ${say('book.quiz')}`.slice(0, 120));
  const [qs, setQs] = useState(old ? old.questions.map((q) => ({ ...q, text: tx(q.text), options: q.options.map(tx), why: tx(q.why) })) : [blank(), blank(), blank()]);
  const [tried, setTried] = useState(false);
  const { busy, error, run } = useAction();
  const added = useRef(null);
  useEffect(() => { if (added.current) { document.getElementById(`${added.current}-t`)?.focus(); added.current = null; } }, [qs]);
  const change = (i, patch) => setQs(qs.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const wrong = (q) => (!q.text.trim() ? 'text' : q.options.some((o) => !o.trim()) ? 'options' : q.answer === null ? 'answer' : new Set(q.options.map((o) => o.trim())).size < 3 ? 'same' : null);
  const bad = qs.map(wrong);
  const save = (e) => {
    e.preventDefault();
    setTried(true);
    const first = bad.findIndex(Boolean);
    if (first >= 0) { document.getElementById(`${qs[first].id}-t`)?.focus(); return; }
    run(async () => {
      const body = { title, questions: qs.map(({ why, ...q }) => ({ ...q, ...(why.trim() ? { why } : {}) })) };
      await (old ? put(`/teach/quizzes/${old.id}`, body) : post('/teach/quizzes', { ...body, bookId: book.id }));
      await syncCatalog();
      toast(t(old ? 'teach.quizChanged' : 'teach.quizAdded'));
      go(`/book/${book.id}`);
    });
  };
  const add = () => { const q = blank(); added.current = q.id; setQs([...qs, q]); };
  return (
    <form onSubmit={save} noValidate className="max-w-3xl">
      <Title trail={trail({ book })} sub={t('teach.quizSub')}>{t(old ? 'teach.editQuiz' : 'teach.addQuiz')}</Title>
      <div className="mb-6"><Field label={t('teach.quizTitle')} error={tried && !title.trim() && t('teach.need.title')}>{(p) => <input {...p} name="title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} lang={langTag(title)} />}</Field></div>
      <ol className="space-y-5">
        {qs.map((q, i) => (
          <li key={q.id} className={`sheet p-4 sm:p-5 ${tried && bad[i] ? '!border-2 !border-kumkum' : ''}`}>
            <div role="group" aria-labelledby={`${q.id}-h`}>
              <div className="flex items-center justify-between min-h-11"><h2 id={`${q.id}-h`} className="!text-[1.15rem]">{t('teach.question', { n: num(i + 1) })}</h2>{qs.length > QUIZ.min && <button type="button" className="btn btn-plain btn-small" onClick={() => setQs(qs.filter((_, j) => j !== i))} aria-label={t('teach.dropQuestion', { n: num(i + 1) })}><Icon name="trash" size={18} /></button>}</div>
              <textarea id={`${q.id}-t`} name={`q${i + 1}`} rows={2} className="field mt-1" aria-label={t('teach.questionText', { n: num(i + 1) })} placeholder={t('teach.questionHolder')} value={q.text} maxLength={500} lang={langTag(q.text)} onChange={(e) => change(i, { text: e.target.value })} />
              <p className="text-soft text-[0.92rem] mt-3 mb-1.5">{t('teach.markRight')}</p>
              <div className="space-y-2">{q.options.map((o, j) => (
                <div key={j} className={`flex items-center gap-2 rounded-xl border-2 pl-1 ${q.answer === j ? 'border-leaf bg-leaf/10' : 'border-transparent'}`}>
                  <label className="size-11 grid place-items-center shrink-0 cursor-pointer"><input type="radio" name={`right-${q.id}`} className="size-6 accent-[#1f6b3d]" checked={q.answer === j} onChange={() => change(i, { answer: j })} /><span className="sr-only">{t('teach.thisRight', { a: 'ABC'[j] })}</span></label>
                  <input className="field" name={`q${i + 1}${'abc'[j]}`} aria-label={t('teach.option', { a: 'ABC'[j], n: num(i + 1) })} placeholder={t('teach.optionHolder', { a: 'ABC'[j] })} value={o} maxLength={200} lang={langTag(o)} onChange={(e) => change(i, { options: q.options.map((x, k) => (k === j ? e.target.value : x)) })} />
                </div>))}
              </div>
              <label className="block mt-3"><span className="text-soft text-[0.92rem]">{t('teach.why')}</span><input className="field mt-1" value={q.why} maxLength={600} lang={langTag(q.why)} onChange={(e) => change(i, { why: e.target.value })} /></label>
              {tried && bad[i] && <p role="alert" className="text-kumkum font-semibold mt-2">{t(`teach.need.${bad[i]}`)}</p>}
            </div>
          </li>
        ))}
      </ol>
      <div className="my-5 flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-line" onClick={add} disabled={qs.length >= QUIZ.max} data-sim="add-question"><Icon name="plus" />{t('teach.addQuestion')}</button>
        <span className="text-soft">{t('teach.howMany', { n: num(qs.length), max: num(QUIZ.max) })}</span>
      </div>
      {old && <div className="mb-4"><Notice>{t('teach.editNote')}</Notice></div>}
      <Problem error={error} />
      <div className="flex flex-wrap gap-3 mt-4"><button className="btn btn-go" disabled={busy} data-sim="save-quiz">{t('teach.saveQuiz')}</button><Link href={`/book/${book.id}`} className="btn btn-line">{t('cancel')}</Link></div>
    </form>
  );
}
