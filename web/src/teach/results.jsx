import { useLang, lang as langTag } from '../lib/i18n.js';
import { Empty, Title } from '../ui/parts.jsx';
import { Live, useLoad } from './live-page.jsx';

/** Which questions to teach again: the most missed come first. */
export default function Results() {
  const { t, tx, num, subject } = useLang();
  const results = useLoad('/teach/results');
  return (
    <>
      <Title sub={t('results.sub')}>{t('nav.results')}</Title>
      <Live of={results}>{(list) => (list.length ? (
        <div className="space-y-3">{list.map((q, i) => (
          <details key={q.id} open={i === 0} data-subject={q.subject} className="sheet overflow-hidden group">
            <summary className="flex items-center gap-4 px-4 sm:px-5 py-3.5 hover:bg-wash border-l-8" style={{ borderColor: 'var(--bright)' }}>
              <span className="grow min-w-0"><span className="font-display text-lg leading-tight block break-words" lang={langTag(tx(q.title))}>{tx(q.title)}</span><span className="text-soft text-[0.93rem]">{tx(q.book)} · {subject(q.subject)} · {t('class', { n: num(q.grade) })} · {t('results.takers', { count: q.takers })}</span></span>
              <span className="text-right"><span className="font-display text-2xl tabular-nums block leading-none">{num(q.average)}%</span><span className="text-soft text-[0.86rem]">{t('results.average')}</span></span>
            </summary>
            {q.questions[0].asked === 0 ? <p className="px-5 py-4 text-soft border-t border-rule">{t('results.changed')}</p> : (
              <table className="w-full text-left border-t border-rule"><thead className="text-soft text-[0.9rem]"><tr><th scope="col" className="font-semibold px-4 sm:px-5 py-2">{t('results.question')}</th><th scope="col" className="font-semibold pr-4 sm:pr-5 py-2 w-32 sm:w-56">{t('results.missed')}</th></tr></thead>
                <tbody>{[...q.questions].sort((a, b) => b.wrong - a.wrong).map((x) => (
                  <tr key={x.id} className="border-t border-rule align-top">
                    <td className="px-4 sm:px-5 py-2.5"><p className="font-semibold" lang={langTag(tx(x.text))}>{tx(x.text)}</p><p className="text-soft text-[0.94rem]">{t('quiz.rightIs')}: {tx(x.answer)}</p>{x.slip && <p className="text-[0.94rem]">{t('results.slip', { count: x.slip.count, option: tx(x.slip.option) })}</p>}</td>
                    <td className="pr-4 sm:pr-5 py-2.5"><span className="tabular-nums">{t('results.of', { n: num(x.wrong), of: num(x.asked) })}</span><span className="block h-2 rounded-full bg-wash mt-1.5" aria-hidden="true"><span className="block h-2 rounded-full bg-ink" style={{ width: `${(x.wrong / x.asked) * 100}%` }} /></span></td>
                  </tr>))}</tbody></table>
            )}
          </details>))}
        </div>
      ) : <Empty title={t('results.none')} art="star pencil">{t('results.noneText')}</Empty>)}</Live>
    </>
  );
}
