import { useState } from 'react';
import { Link } from 'wouter';
import { useApp, toast } from '../lib/state.js';
import { useLang } from '../lib/i18n.js';
import { itemsOf, saveAll, removeAll } from '../lib/library.js';
import { percent } from '../../../shared/grading.js';
import { Cover, Title, Empty, useAction, Problem } from '../ui/parts.jsx';
import { Icon } from '../ui/icons.jsx';

// Browsers allow a page to work offline only on https (or on this very computer).
const canKeep = 'serviceWorker' in navigator;

export function Chapter({ id }) {
  const { t, tx, size, num } = useLang();
  const catalog = useApp((s) => s.catalog);
  const record = useApp((s) => s.record);
  const saved = useApp((s) => s.saved);
  const online = useApp((s) => s.online);
  const [step, setStep] = useState(null);
  const act = useAction();
  const chapter = catalog?.chapters.find((c) => c.id === id);
  if (!chapter) return <Empty title={t('missingTitle')} />;
  const { resources, quizzes } = itemsOf(catalog, id);
  const all = [...resources, ...quizzes];
  const left = all.filter((x) => !saved[x.id]);
  const need = left.reduce((n, x) => n + x.size, 0);

  const save = () => act.run(async () => {
    try { await saveAll(all, (n, of) => setStep([n, of])); toast(t('chapter.savedToast')); } finally { setStep(null); }
  });
  const status = (x) => {
    if (!x.kind) {
      const best = Math.max(-1, ...(record?.attempts ?? []).filter((a) => a.quizId === x.id).map((a) => percent(a.correct, a.total)));
      return best >= 0 ? t('chapter.best', { n: num(best) }) : t('chapter.questions', { count: x.questions });
    }
    const r = record?.reading.find((y) => y.resourceId === x.id);
    return r?.done ? t('chapter.finished') : r ? t('pageOf', { n: num(r.page), of: num(r.pages) }) : t(`kind.${x.kind}`);
  };
  return (
    <div className="grid md:grid-cols-[15rem_1fr] gap-6 md:gap-10">
      <div className="max-md:hidden"><Cover chapter={chapter} size="big" /></div>
      <div>
        <Title back="/library" sub={tx(chapter.summary)}>{tx(chapter.title)}</Title>
        <ul className="sheet divide-y divide-rule mb-6 overflow-hidden">
          {all.map((x) => {
            const out = !online && !saved[x.id];
            return (
              <li key={x.id}>
                <Link href={x.kind ? `/item/${x.id}` : `/quiz/${x.id}`} className={`flex items-center gap-4 px-4 py-3.5 hover:bg-wash ${out ? 'text-soft' : ''}`}>
                  <span className="size-12 grid place-items-center rounded-lg shrink-0" style={{ background: `var(--color-${chapter.subject})` }}><Icon name={x.kind ?? 'quiz'} size={26} className="text-ink" /></span>
                  <span className="grow min-w-0">
                    <span className="font-display text-lg leading-tight block">{x.kind === 'book' ? t('chapter.read') : x.kind ? tx(x.title) : x.author === 'Pustaka' ? t('chapter.quiz') : tx(x.title)}</span>
                    <span className="text-soft text-[0.93rem]">{out ? t('chapter.notHere') : status(x)}{x.author && x.author !== 'Pustaka' ? ` · ${x.author}` : ''}</span>
                  </span>
                  <span className="text-soft text-[0.9rem] whitespace-nowrap">{saved[x.id] ? <span className="inline-flex items-center gap-1"><Icon name="done" size={18} /><span className="max-sm:sr-only">{t('saved')}</span></span> : size(x.size)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        {!canKeep ? <p className="notice border-turmeric">{t('chapter.noOffline')}</p> : left.length > 0 ? (
          <button type="button" className="btn btn-go w-full sm:w-auto" disabled={act.busy || !online} onClick={save}>
            <Icon name="down" />{step ? t('chapter.saving', { n: size(step[0]), of: size(step[1]) }) : t('chapter.save', { size: size(need) })}
          </button>
        ) : (
          <p className="flex flex-wrap items-center gap-x-3"><span className="inline-flex items-center gap-2 font-semibold text-leaf"><Icon name="done" />{t('chapter.allSaved')}</span>
            <button type="button" className="btn btn-plain btn-small" onClick={() => removeAll(all.map((x) => x.id))}>{t('chapter.remove')}</button></p>
        )}
        {step && <progress className="block w-full max-w-sm h-2 mt-3 accent-ink" value={step[0]} max={step[1] || 1} aria-label={t('chapter.saving', { n: size(step[0]), of: size(step[1]) })} />}
        {!online && left.length > 0 && <p className="text-soft mt-2">{t('chapter.saveLater')}</p>}
        <div className="mt-3"><Problem error={act.error} /></div>
      </div>
    </div>
  );
}
