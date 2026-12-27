import { useEffect, useRef, useState } from 'react';
import { Link } from 'wouter';
import { useApp } from '../lib/state.js';
import { useLang, lang as langTag } from '../lib/i18n.js';
import { finishQuiz } from '../lib/work.js';
import { useItem } from '../lib/use-item.js';
import { percent, PASS } from '../../../shared/grading.js';
import { Title, Waiting, Notice } from '../ui/parts.jsx';
import { CannotOpen, FromDevice } from '../ui/keep.jsx';
import { StampMark, Icon } from '../ui/icons.jsx';
import { useTrail } from './trail.js';

export function Quiz({ id }) {
  const { item, error } = useItem(id);
  const [round, setRound] = useState(0);
  // Hold on to the paper the child began, even if a newer one arrives midway.
  const [paper, setPaper] = useState(null);
  const catalog = useApp((s) => s.catalog);
  const book = useRef();
  useEffect(() => { if (item && !paper) setPaper(item); }, [item]);
  book.current = (paper && catalog?.books.find((b) => b.id === paper.bookId)) ?? book.current;
  if (error && !paper) return <CannotOpen error={error} />;
  if (!paper || !book.current) return <Waiting />;
  return <Paper key={round} quiz={paper} book={book.current} again={() => { setPaper(item ?? paper); setRound(round + 1); }} />;
}

function Paper({ quiz, book, again }) {
  const { t, tx, num } = useLang();
  const trail = useTrail()({ book });
  const [n, setN] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [warn, setWarn] = useState(false);
  const head = useRef(), moved = useRef(false);
  useEffect(() => { if (moved.current) head.current?.focus({ preventScroll: true }); moved.current = true; }, [n]);
  if (result) return <Result quiz={quiz} book={book} trail={trail} answers={answers} result={result} again={again} />;

  const q = quiz.questions[n], last = n === quiz.questions.length - 1;
  const blank = quiz.questions.map((x, i) => [x, i]).filter(([x]) => answers[x.id] == null);
  const go = (to) => { setWarn(false); setN(to); };
  const finish = async () => { if (blank.length && !warn) { setWarn(true); return; } setResult(await finishQuiz(quiz, answers, book.subject)); };
  return (
    <div className="max-w-2xl mx-auto" data-subject={book.subject}>
      <Title trail={trail} here={t('book.quiz')} side={quiz.here && <FromDevice />}>{tx(quiz.title)}</Title>
      <nav aria-label={t('quiz.questions')} className="flex flex-wrap gap-1.5 mb-5">
        {quiz.questions.map((x, i) => (
          <button key={x.id} type="button" onClick={() => go(i)} aria-current={i === n ? 'step' : undefined} aria-label={`${t('quiz.progress', { n: num(i + 1), of: num(quiz.questions.length) })}${answers[x.id] != null ? `, ${t('quiz.answered')}` : ''}`}
            className={`size-11 rounded-xl font-display border-2 ${i === n ? 'border-ink bg-turmeric text-night' : answers[x.id] != null ? 'border-transparent text-white' : 'border-rule bg-card'}`} style={i !== n && answers[x.id] != null ? { background: 'var(--deep)' } : undefined}>{num(i + 1)}</button>
        ))}
      </nav>
      <div className="sheet p-5 sm:p-7">
        <fieldset key={n} className="rise">
          <legend className="w-full mb-5"><h2 ref={head} tabIndex={-1} lang={langTag(tx(q.text))} className="outline-none !text-[1.45rem] whitespace-pre-line">{tx(q.text)}</h2></legend>
          <div className="space-y-3">
            {q.options.map((o, i) => {
              const on = answers[q.id] === i;
              return (
                <label key={i} data-sim={`option-${i}`} className={`flex items-center gap-3 rounded-xl border-2 px-4 min-h-14 py-2 text-lg cursor-pointer transition-colors has-focus-visible:outline-3 has-focus-visible:outline-ink has-focus-visible:outline-offset-2 ${on ? 'border-ink bg-turmeric/25' : 'border-rule hover:bg-wash'}`}>
                  <input type="radio" name={`q${n}`} className="sr-only" checked={on} onChange={() => { setWarn(false); setAnswers({ ...answers, [q.id]: i }); }} />
                  <span className={`size-8 shrink-0 rounded-full border-2 grid place-items-center font-display text-base ${on ? 'bg-ink border-ink text-card' : 'border-soft'}`}>{'ABC'[i]}</span>
                  <span className="grow" lang={langTag(tx(o))}>{tx(o)}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </div>
      {warn && <div className="mt-4"><Notice kind="warn" role="alert"><p className="font-semibold">{t('quiz.blank', { count: blank.length })}</p><button type="button" className="underline underline-offset-4 min-h-11 font-semibold" onClick={() => go(blank[0][1])}>{t('quiz.goBlank', { n: num(blank[0][1] + 1) })}</button></Notice></div>}
      <div className="flex items-center justify-between gap-3 mt-5">
        <button type="button" className="btn btn-line" disabled={n === 0} onClick={() => go(n - 1)} data-sim="prev"><Icon name="left" size={20} />{t('prev')}</button>
        <span className="tabular-nums text-soft">{num(n + 1)} / {num(quiz.questions.length)}</span>
        {last ? <button type="button" className="btn btn-go" onClick={finish} data-sim="finish">{t(warn ? 'quiz.anyway' : 'quiz.finish')}</button>
          : <button type="button" className="btn btn-go" onClick={() => go(n + 1)} data-sim="next">{t('next')}<Icon name="right" size={20} /></button>}
      </div>
    </div>
  );
}

function Result({ quiz, book, trail, answers, result, again }) {
  const { t, tx, num } = useLang();
  const student = useApp((s) => s.user.role === 'student');
  const online = useApp((s) => s.online);
  const p = percent(result.correct, result.total);
  return (
    <div className="max-w-2xl mx-auto">
      <Title trail={trail} here={t('book.quiz')} sub={tx(quiz.title)}>{t(p === 100 ? 'quiz.allRight' : p >= PASS ? 'quiz.good' : 'quiz.keepGoing')}</Title>
      <div data-subject={book.subject} className="rounded-3xl p-6 flex flex-wrap items-center gap-6 mb-6 text-white" style={{ background: 'var(--deep)' }} data-sim="score">
        <p className="font-display text-6xl leading-none tabular-nums pt-2"><span className="sr-only">{t('quiz.score', { n: num(result.correct), of: num(result.total) })}</span><span aria-hidden="true">{num(result.correct)}<span className="text-3xl"> / {num(result.total)}</span></span></p>
        <ul className="flex gap-1.5" aria-hidden="true">{result.results.map((r) => <li key={r.id} className={`size-8 rounded-full grid place-items-center ${r.right ? 'bg-turmeric text-night' : 'bg-black/30'}`}><Icon name={r.right ? 'done' : 'cross'} size={18} /></li>)}</ul>
        {result.stamps.map((s) => (
          <div key={s} className="flex items-center gap-3 rounded-2xl book-label pl-2 pr-4 py-1"><span className="thump [&_svg]:!text-[#b81f36]"><StampMark id={s} size={72} /></span><span><span className="block text-[0.9rem]">{t('quiz.newStamp')}</span><strong className="font-display text-lg">{t(`stamp.${s}.name`)}</strong></span></div>
        ))}
      </div>
      {student && !online && <p className="mb-6 flex gap-2"><Icon name="offline" />{t('quiz.savedHere')}</p>}
      {!student && <p className="mb-6 text-soft">{t('quiz.preview')}</p>}
      <div className="flex flex-wrap gap-3 mb-8">
        <button type="button" className={`btn ${p < 100 ? 'btn-go' : 'btn-line'}`} onClick={again}><Icon name="again" />{t('quiz.again')}</button>
        <Link href={`/book/${book.id}`} className="btn btn-line"><Icon name="book" />{t('quiz.back')}</Link>
      </div>
      <h2 className="mb-3">{t('quiz.answers')}</h2>
      <ol className="space-y-3">{quiz.questions.map((q, i) => {
        const { right, given } = result.results[i];
        return (
          <li key={q.id} className="sheet px-4 py-3.5 flex gap-3"><span className={`size-7 shrink-0 rounded-full grid place-items-center text-white mt-0.5 ${right ? 'bg-[#1f6b3d]' : 'bg-[#b81f36]'}`}><Icon name={right ? 'done' : 'cross'} size={17} /></span>
            <div className="min-w-0"><p className="font-semibold" lang={langTag(tx(q.text))}>{tx(q.text)}</p>
              {!right && <p className="text-soft">{given == null ? t('quiz.noAnswer') : <>{t('quiz.yours')}: <span lang={langTag(tx(q.options[given]))}>{tx(q.options[given])}</span></>}</p>}
              <p className="text-leaf font-semibold">{t('quiz.rightIs')}: <span lang={langTag(tx(q.options[q.answer]))}>{tx(q.options[q.answer])}</span></p>
              {q.why && <p className="text-soft" lang={langTag(tx(q.why))}>{tx(q.why)}</p>}</div>
          </li>);
      })}</ol>
    </div>
  );
}
