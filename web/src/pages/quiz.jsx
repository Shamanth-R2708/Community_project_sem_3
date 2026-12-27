import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'wouter';
import { useApp } from '../lib/state.js';
import { useLang } from '../lib/i18n.js';
import { finishQuiz } from '../lib/work.js';
import { itemsOf } from '../lib/library.js';
import { percent, PASS } from '../../../shared/grading.js';
import { Title, Waiting, Notice } from '../ui/parts.jsx';
import { StampMark, Icon } from '../ui/icons.jsx';
import { useItem, CannotOpen } from './item.jsx';

export function Quiz({ id }) {
  const { item, error } = useItem(id);
  const [round, setRound] = useState(0);
  // Hold on to the paper the child began, even if a newer one arrives midway.
  const [paper, setPaper] = useState(null);
  useEffect(() => { if (item && !paper) setPaper(item); }, [item]);
  if (error) return <CannotOpen error={error} />;
  if (!paper) return <Waiting />;
  return <Paper key={round} quiz={paper} shuffled={round > 0} again={() => { setPaper(item); setRound(round + 1); }} />;
}

const mix = (n) => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function Paper({ quiz, shuffled, again }) {
  const { t, tx, num } = useLang();
  const [n, setN] = useState(0);
  const [chosen, setChosen] = useState(null);
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const head = useRef();
  // On a second try the options move, so children read them again.
  const order = useMemo(() => quiz.questions.map((q) => (shuffled ? mix(q.options.length) : [...q.options.keys()])), []);
  useEffect(() => { head.current?.focus({ preventScroll: true }); }, [n]);
  if (result) return <Result quiz={quiz} answers={answers} result={result} again={again} />;

  const q = quiz.questions[n];
  const right = chosen === q.answer;
  const check = () => { setAnswers({ ...answers, [q.id]: chosen }); setChecked(true); };
  const next = async () => {
    if (n + 1 < quiz.questions.length) { setN(n + 1); setChosen(null); setChecked(false); } else setResult(await finishQuiz(quiz, answers));
  };
  return (
    <div className="max-w-2xl mx-auto">
      <Title back={`/chapter/${quiz.chapterId}`}>{tx(quiz.title)}</Title>
      <div className="flex gap-1.5 mb-6" role="img" aria-label={t('quiz.progress', { n: num(n + 1), of: num(quiz.questions.length) })}>
        {quiz.questions.map((x, i) => <span key={x.id} className={`h-2.5 grow rounded-sm ${i < n || (i === n && checked) ? 'bg-ink' : i === n ? 'bg-turmeric' : 'bg-rule'}`} />)}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (checked) next(); else if (chosen !== null) check(); }}>
        <fieldset>
          <legend className="w-full mb-4"><h2 ref={head} tabIndex={-1} className="outline-none !text-[1.5rem]">{tx(q.text)}</h2></legend>
          <div className="space-y-3">
            {order[n].map((i) => {
              const state = !checked ? (chosen === i ? 'on' : '') : i === q.answer ? 'right' : i === chosen ? 'wrong' : 'off';
              return (
                <label key={i} className={`flex items-center gap-3 rounded-lg border-2 px-4 min-h-14 py-2 text-lg has-focus-visible:outline-3 has-focus-visible:outline-kumkum has-focus-visible:outline-offset-2 ${checked ? '' : 'cursor-pointer hover:bg-wash'} ${{ '': 'bg-white border-rule', on: 'bg-turmeric/25 border-ink', right: 'bg-white border-leaf border-[3px] font-semibold', wrong: 'bg-white border-kumkum border-[3px]', off: 'bg-white border-rule text-soft' }[state]}`}>
                  <input type="radio" name="option" className="sr-only" checked={chosen === i} disabled={checked} onChange={() => setChosen(i)} />
                  <span className={`size-7 shrink-0 rounded-full border-2 grid place-items-center ${{ right: 'bg-leaf border-leaf text-white', wrong: 'bg-kumkum border-kumkum text-white', on: 'border-ink bg-ink text-white' }[state] ?? 'border-soft'}`}>
                    {state === 'right' && <Icon name="done" size={18} />}{state === 'wrong' && <Icon name="cross" size={18} />}{state === 'on' && <span className="size-2.5 rounded-full bg-white" />}
                  </span>
                  <span className="grow">{tx(q.options[i])}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <div aria-live="polite" className="mt-5">
          {checked && <Notice kind={right ? 'good' : 'bad'} role={undefined}><p className="font-display text-xl">{t(right ? 'quiz.right' : 'quiz.wrong')}</p>{Object.keys(q.why ?? {}).length > 0 && <p>{tx(q.why)}</p>}</Notice>}
        </div>
        <button type="submit" className="btn btn-go w-full mt-5 text-lg" disabled={!checked && chosen === null}>{t(!checked ? 'quiz.check' : n + 1 < quiz.questions.length ? 'quiz.next' : 'quiz.finish')}</button>
      </form>
    </div>
  );
}

function Result({ quiz, answers, result, again }) {
  const { t, tx, num } = useLang();
  const user = useApp((s) => s.user);
  const online = useApp((s) => s.online);
  const catalog = useApp((s) => s.catalog);
  const p = percent(result.correct, result.total);
  const missed = quiz.questions.filter((q) => answers[q.id] !== q.answer);
  const book = catalog && itemsOf(catalog, quiz.chapterId).resources.find((r) => r.kind === 'book');
  return (
    <div className="max-w-2xl mx-auto">
      <Title back={`/chapter/${quiz.chapterId}`} sub={tx(quiz.title)}>{t(p === 100 ? 'quiz.allRight' : p >= PASS ? 'quiz.good' : 'quiz.keepGoing')}</Title>
      <div className="sheet p-6 flex flex-wrap items-center gap-6 mb-6">
        <p className="font-display text-6xl leading-none tabular-nums" aria-label={t('quiz.score', { n: num(result.correct), of: num(result.total) })}>{num(result.correct)}<span className="text-3xl text-soft"> / {num(result.total)}</span></p>
        {result.stamps.map((s) => (
          <div key={s} className="flex items-center gap-3"><span className="thump"><StampMark id={s} size={84} /></span><span><span className="text-soft block">{t('quiz.newStamp')}</span><strong className="font-display text-lg">{t(`stamp.${s}.name`)}</strong></span></div>
        ))}
      </div>
      {user?.role === 'student' && !online && <p className="mb-6 text-soft flex gap-2"><Icon name="offline" />{t('quiz.savedHere')}</p>}
      {!user && <p className="mb-6 text-soft">{t('quiz.guest')} <Link href="/sign-in" className="underline font-semibold text-ink">{t('nav.signIn')}</Link></p>}
      {missed.length > 0 && (
        <section className="mb-7"><h2 className="mb-3">{t('quiz.lookAgain')}</h2>
          <ul className="space-y-3">{missed.map((q) => <li key={q.id} className="sheet px-4 py-3"><p className="font-semibold">{tx(q.text)}</p><p className="text-leaf font-semibold flex gap-1.5 items-center"><Icon name="done" size={18} />{tx(q.options[q.answer])}</p>{q.why && <p className="text-soft">{tx(q.why)}</p>}</li>)}</ul>
        </section>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" className={`btn ${p < 100 ? 'btn-go' : 'btn-line'}`} onClick={again}><Icon name="again" />{t('quiz.again')}</button>
        {book && p < 100 && <Link href={`/item/${book.id}`} className="btn btn-line"><Icon name="book" />{t('quiz.readAgain')}</Link>}
        <Link href={user?.role === 'student' ? '/' : '/library'} className="btn btn-line">{t('quiz.leave')}</Link>
      </div>
    </div>
  );
}
