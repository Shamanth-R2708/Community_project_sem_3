import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'wouter';
import { useApp } from '../lib/state.js';
import { useLang } from '../lib/i18n.js';
import { local } from '../lib/env.js';
import { fileUrl, partsOf } from '../lib/library.js';
import { notePage } from '../lib/work.js';
import { useItem } from '../lib/use-item.js';
import { LANGUAGES } from '../../../shared/languages.js';
import { Art, Title, Waiting, Choice, Dialog, svgUrl } from '../ui/parts.jsx';
import { CannotOpen, FromDevice, Download } from '../ui/keep.jsx';
import { Passage, useVoice } from '../ui/text.jsx';
import { Try } from '../ui/try.jsx';
import { Icon } from '../ui/icons.jsx';
import { useTrail } from './trail.js';

const PdfView = lazy(() => import('../ui/pdf-view.jsx'));

export function Reader({ id }) {
  const { item, error } = useItem(id);
  if (error) return <CannotOpen error={error} />;
  if (!item) return <Waiting />;
  return item.kind === 'pdf' ? <Pdf key={item.fileId} item={item} /> : <Lesson item={item} />;
}
/** What to do after the last page. */
function After({ book }) {
  const { t } = useLang();
  const catalog = useApp((s) => s.catalog);
  const { quizzes, media } = partsOf(catalog, book.id);
  return (
    <div className="flex flex-wrap gap-3 mt-7">
      {quizzes[0] && <Link href={`/quiz/${quizzes.at(-1).id}`} className="btn btn-go">{t('book.toQuiz')}<Icon name="right" size={20} /></Link>}
      {media[0] && <Link href={`/book/${book.id}/photos`} className="btn btn-line">{t('book.photos')}</Link>}
    </div>
  );
}

function Pdf({ item }) {
  const { t, tx } = useLang();
  const trail = useTrail();
  const record = useApp((s) => s.record);
  const [start] = useState(() => { const r = record?.reading.find((x) => x.bookId === item.id); return r && !r.done ? r.page : 1; });
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let made;
    fileUrl(item).then((u) => { made = u; setUrl(u); });
    return () => { if (made?.startsWith('blob:')) URL.revokeObjectURL(made); };
  }, [item.fileId]);
  return (
    <div className="max-w-4xl mx-auto">
      <Title trail={trail({ book: item })} here={t('book.readPdf')} side={<span className="flex items-center gap-2">{item.here && <FromDevice />}<Download item={item} className="btn btn-line btn-small" /></span>}>{tx(item.title)}</Title>
      <Suspense fallback={<Waiting />}>{url && <PdfView url={url} start={start} title={tx(item.title)} onPage={(n, of) => notePage(item.id, n, of, n === of)} />}</Suspense>
      <After book={item} />
    </div>
  );
}

function Lesson({ item }) {
  const { t, tx, lang, num } = useLang();
  const trail = useTrail();
  const record = useApp((s) => s.record);
  const { pages, glossary = {}, words = [] } = item.body;
  const [n, setN] = useState(() => {
    const r = record?.reading.find((x) => x.bookId === item.id);
    return r && !r.done ? Math.min(r.page, pages.length) - 1 : 0;
  });
  const [mode, setMode] = useState(() => local.get('readMode') ?? lang);
  const [big, setBig] = useState(() => Number(local.get('readSize')) || 1);
  const [term, setTerm] = useState(null);
  const top = useRef();
  const page = pages[Math.min(n, pages.length - 1)];
  const last = n >= pages.length - 1;
  const has = LANGUAGES.filter((l) => pages.some((p) => p.blocks.some((b) => typeof b.text === 'object' && b.text?.[l.code])));
  const voice = useVoice(mode === 'both' ? lang : mode);

  useEffect(() => { notePage(item.id, n + 1, pages.length, last); }, [n]);
  const turn = (to) => { voice.stop(); setN(to); top.current?.focus({ preventScroll: true }); top.current?.scrollIntoView({ block: 'nearest' }); };
  const keep = (k, v, f) => { f(v); local.set(k, v); };
  const spoken = [page.title, ...page.blocks.flatMap((b) => [b.text, b.caption])].filter((x) => x && Object.keys(x).length);

  return (
    <div className="max-w-4xl mx-auto" data-subject={item.subject}>
      <Title trail={trail({ book: item })} here={t('book.read')} side={item.here && <FromDevice />}>{tx(item.title)}</Title>
      <div className="flex flex-wrap items-center gap-2 mb-4 no-print">
        {has.length > 1 && <Choice label={t('reader.language')} value={mode} onChange={(v) => { voice.stop(); keep('readMode', v, setMode); }}
          options={[...has.map((l) => ({ value: l.code, label: l.name, lang: l.code })), { value: 'both', label: t('reader.both') }]} />}
        <span className="flex gap-2">
        <button type="button" className="btn btn-line btn-small" disabled={big <= 1} onClick={() => keep('readSize', +(big - 0.2).toFixed(1), setBig)} aria-label={t('smaller')}><Icon name="minus" size={18} /></button>
        <button type="button" className="btn btn-line btn-small" disabled={big >= 1.6} onClick={() => keep('readSize', +(big + 0.2).toFixed(1), setBig)} aria-label={t('bigger')}><Icon name="plus" size={18} /></button>
        </span>
        {voice.can(spoken[0]) && <button type="button" className="btn btn-line btn-small" onClick={() => (voice.speaking ? voice.stop() : voice.say(spoken))}><Icon name={voice.speaking ? 'stop' : 'audio'} size={20} />{t(voice.speaking ? 'reader.stop' : 'reader.listen')}</button>}
      </div>

      <article ref={top} tabIndex={-1} className="leaf pl-9 pr-4 sm:pl-[4.6rem] sm:pr-10 py-6 sm:py-9 outline-none scroll-mt-24" style={{ fontSize: `${1.12 * big}rem` }}>
        <div key={n} className="rise">
          <Passage text={page.title} mode={mode} as="h2" className="mb-4 !text-[1.45em]" />
          <div className="space-y-5 leading-[1.7]">
            {page.blocks.map((b, i) => <Block key={`${n}-${i}`} b={b} mode={mode} onTerm={setTerm} />)}
            {last && words.length > 0 && (
              <section className="rounded-2xl p-4 sm:p-5" style={{ background: 'var(--tint)' }}><h3 className="!text-[1.1em] mb-2">{t('reader.words')}</h3>
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5">{words.map((w) => <div key={w.word} className="contents"><dt className="font-semibold" lang={langOfWord(w.word)}>{w.word}</dt><dd>{w.en}{w.en && w.kn && ' · '}<span lang="kn">{w.kn}</span></dd></div>)}</dl>
              </section>
            )}
          </div>
        </div>
      </article>

      <nav className="flex items-center justify-between gap-3 mt-5 no-print" aria-label={t('reader.pages')}>
        <button type="button" className="btn btn-line" disabled={n === 0} onClick={() => turn(n - 1)}><Icon name="left" size={20} />{t('prev')}</button>
        <span className="tabular-nums text-center" aria-live="polite">{t('pageOf', { n: num(n + 1), of: num(pages.length) })}</span>
        <button type="button" className={`btn ${last ? 'btn-line' : 'btn-go'}`} disabled={last} data-sim="next-page" onClick={() => turn(n + 1)}>{t('next')}<Icon name="right" size={20} /></button>
      </nav>
      {last && <After book={item} />}

      <Dialog open={!!glossary[term]} onClose={() => setTerm(null)} title={t('reader.word')}>
        {glossary[term] && LANGUAGES.filter((l) => glossary[term].word[l.code]).map((l) => (
          <div key={l.code} lang={l.code} className="mb-4 last:mb-0"><p className="font-display text-2xl">{glossary[term].word[l.code]}</p><p className="text-lg">{glossary[term].meaning[l.code]}</p></div>
        ))}
      </Dialog>
    </div>
  );
}
const langOfWord = (w) => (/[\u0900-\u097F]/.test(w) ? 'sa' : /[\u0C80-\u0CFF]/.test(w) ? 'kn' : 'en');

function Block({ b, mode, onTerm }) {
  const { tx } = useLang();
  switch (b.type) {
    case 'art': return <div className="panel rounded-2xl p-4 sm:p-5"><Art of={b.art} className="h-36 sm:h-44" /></div>;
    case 'p': return <Passage text={b.text} mode={mode} onTerm={onTerm} />;
    case 'h': return <Passage text={b.text} mode={mode} as="h3" className="!text-[1.2em] pt-2" />;
    case 'tip': return <div className="border-l-4 border-turmeric bg-turmeric/15 rounded-r-lg px-4 py-3"><Passage text={b.text} mode={mode} onTerm={onTerm} /></div>;
    case 'figure': return (
      <figure>
        <img src={svgUrl(b.svg)} alt={tx(b.caption)} className="w-full max-w-xl mx-auto max-h-[26rem] object-contain rounded-xl bg-[#f3f6fb]" />
        <figcaption className="text-soft text-[0.88em] text-center mt-1.5"><Passage text={b.caption} mode={mode} as="span" className="block" /></figcaption>
      </figure>
    );
    case 'try': return <Try widget={b.widget} props={b.props} />;
    default: return null;
  }
}
