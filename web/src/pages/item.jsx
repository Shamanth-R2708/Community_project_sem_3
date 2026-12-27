import { lazy, useEffect, useRef, useState } from 'react';
import { Link } from 'wouter';
import { useApp } from '../lib/state.js';
import { useLang } from '../lib/i18n.js';
import { openItem, fileUrl, itemsOf } from '../lib/library.js';
import { notePage } from '../lib/work.js';
import { LANGUAGES } from '../../../shared/languages.js';
import { Title, Empty, Waiting, Choice, Dialog, svgUrl } from '../ui/parts.jsx';
import { Passage, useVoice } from '../ui/text.jsx';
import { Try } from '../ui/try.jsx';
import { Icon } from '../ui/icons.jsx';

const PdfView = lazy(() => import('../ui/pdf-view.jsx'));

export function useItem(id) {
  const [state, setState] = useState({});
  const version = useApp((s) => [...(s.catalog?.resources ?? []), ...(s.catalog?.quizzes ?? [])].find((x) => x.id === id)?.version);
  useEffect(() => {
    let gone = false;
    openItem(id).then((item) => !gone && setState((old) => (old.item?.version === item.version ? old : { item })), (error) => !gone && setState((old) => (old.item ? old : { error })));
    return () => { gone = true; };
  }, [id, version]);
  return state;
}
export function CannotOpen({ error }) {
  const { t, why } = useLang();
  return <Empty title={why(error)} icon={error.code === 'not_saved' ? 'offline' : 'book'}>{error.code === 'not_saved' && t('notSavedText')}<div><Link href="/kept" className="btn mt-4">{t('nav.kept')}</Link></div></Empty>;
}

export function Item({ id }) {
  const { item, error } = useItem(id);
  if (error) return <CannotOpen error={error} />;
  if (!item) return <Waiting />;
  return item.body ? <Reader item={item} /> : <Media item={item} />;
}

function Media({ item }) {
  const { t, tx } = useLang();
  const [url, setUrl] = useState(null);
  const [bad, setBad] = useState(false);
  const online = useApp((s) => s.online);
  useEffect(() => {
    let made;
    fileUrl(item).then((u) => { made = u; setUrl(u); });
    return () => { if (made?.startsWith('blob:')) URL.revokeObjectURL(made); };
  }, [item.fileId]);
  const watched = () => notePage(item.id, 1, 1, true);
  if (bad) return <CannotOpen error={{ code: online ? 'file' : 'not_saved' }} />;
  return (
    <div className="max-w-4xl mx-auto">
      <Title back={`/chapter/${item.chapterId}`}>{tx(item.title)}</Title>
      {url && item.kind === 'video' && <video src={url} controls playsInline onError={() => setBad(true)} onEnded={watched} className="w-full rounded-lg bg-ink aspect-video" />}
      {url && item.kind === 'audio' && <audio src={url} controls onError={() => setBad(true)} onEnded={watched} className="w-full" />}
      {url && item.kind === 'pdf' && <PdfView url={url} onPage={(n, of) => notePage(item.id, n, of, n === of)} />}
      <Credit item={item} />
    </div>
  );
}

const Credit = ({ item }) => { const { t } = useLang(); return <p className="text-soft text-[0.9rem] mt-6">{t('credit', { author: item.author, licence: item.licence })}</p>; };

function Reader({ item }) {
  const { t, tx, lang, num } = useLang();
  const catalog = useApp((s) => s.catalog);
  const record = useApp((s) => s.record);
  const { pages, glossary = {} } = item.body;
  const [n, setN] = useState(() => {
    const r = record?.reading.find((x) => x.resourceId === item.id);
    return r && !r.done ? Math.min(r.page, pages.length) - 1 : 0;
  });
  const [mode, setMode] = useState(() => localStorage.getItem('readMode') ?? lang);
  const [big, setBig] = useState(() => Number(localStorage.getItem('readSize')) || 1);
  const [term, setTerm] = useState(null);
  const top = useRef();
  const page = pages[Math.min(n, pages.length - 1)];
  const last = n >= pages.length - 1;
  const has = LANGUAGES.filter((l) => pages.some((p) => p.blocks.some((b) => b.text?.[l.code])));
  const voice = useVoice(mode === 'both' ? lang : mode);
  const quiz = catalog ? itemsOf(catalog, item.chapterId).quizzes[0] : null;

  useEffect(() => { notePage(item.id, n + 1, pages.length, last); }, [n]);
  const turn = (to) => { voice.stop(); setN(to); top.current?.focus({ preventScroll: true }); top.current?.scrollIntoView({ block: 'start' }); };
  const keep = (k, v, f) => { f(v); localStorage.setItem(k, v); };
  const spoken = [page.title, ...page.blocks.flatMap((b) => [b.text, b.caption])].filter((x) => x && Object.keys(x).length);

  return (
    <div className="max-w-4xl mx-auto">
      <Title back={`/chapter/${item.chapterId}`}>{tx(item.title)}</Title>
      <div className="flex flex-wrap items-center gap-2 mb-4 no-print">
        {has.length > 1 && <Choice label={t('reader.language')} value={mode} onChange={(v) => { voice.stop(); keep('readMode', v, setMode); }}
          options={[...has.map((l) => ({ value: l.code, label: l.name, lang: l.code })), { value: 'both', label: t('reader.both') }]} />}
        <button type="button" className="btn btn-line btn-small" disabled={big <= 1} onClick={() => keep('readSize', +(big - 0.2).toFixed(1), setBig)} aria-label={t('smaller')}><Icon name="minus" size={18} /></button>
        <button type="button" className="btn btn-line btn-small" disabled={big >= 1.6} onClick={() => keep('readSize', +(big + 0.2).toFixed(1), setBig)} aria-label={t('bigger')}><Icon name="plus" size={18} /></button>
        {voice.can && <button type="button" className="btn btn-line btn-small" onClick={() => (voice.speaking ? voice.stop() : voice.say(spoken))}><Icon name={voice.speaking ? 'stop' : 'audio'} size={20} />{t(voice.speaking ? 'reader.stop' : 'reader.listen')}</button>}
      </div>

      <article ref={top} tabIndex={-1} className="leaf pl-9 pr-4 sm:pl-[4.6rem] sm:pr-10 py-6 sm:py-9 outline-none scroll-mt-4" style={{ fontSize: `${1.1 * big}rem` }}>
        {Object.keys(page.title).length > 0 && <Passage text={page.title} mode={mode} as="h2" className="mb-4 !text-[1.45em]" />}
        <div className="space-y-5 leading-[1.7]">
          {page.blocks.map((b, i) => <Block key={`${n}-${i}`} b={b} mode={mode} onTerm={setTerm} />)}
        </div>
      </article>

      <nav className="flex items-center justify-between gap-3 mt-5 no-print" aria-label={t('reader.pages')}>
        <button type="button" className="btn btn-line" disabled={n === 0} onClick={() => turn(n - 1)}><Icon name="left" size={20} />{t('prev')}</button>
        <span className="tabular-nums text-center" aria-live="polite">{t('pageOf', { n: num(n + 1), of: num(pages.length) })}</span>
        {!last ? <button type="button" className="btn btn-go" onClick={() => turn(n + 1)}>{t('next')}<Icon name="right" size={20} /></button>
          : quiz ? <Link href={`/quiz/${quiz.id}`} className="btn btn-go">{t('reader.toQuiz')}<Icon name="right" size={20} /></Link>
            : <Link href={`/chapter/${item.chapterId}`} className="btn btn-go">{t('done')}</Link>}
      </nav>
      <Credit item={item} />

      <Dialog open={!!glossary[term]} onClose={() => setTerm(null)} title={t('reader.word')}>
        {glossary[term] && LANGUAGES.filter((l) => glossary[term].word[l.code]).map((l) => (
          <div key={l.code} lang={l.code} className="mb-4 last:mb-0">
            <p className="font-display text-2xl">{glossary[term].word[l.code]}</p>
            <p className="text-lg">{glossary[term].meaning[l.code]}</p>
          </div>
        ))}
      </Dialog>
    </div>
  );
}

function Block({ b, mode, onTerm }) {
  const { tx } = useLang();
  const caption = b.caption && Object.keys(b.caption).length > 0;
  switch (b.type) {
    case 'p': return <Passage text={b.text} mode={mode} onTerm={onTerm} />;
    case 'h': return <Passage text={b.text} mode={mode} as="h3" className="!text-[1.2em] pt-2" />;
    case 'tip': return <div className="border-l-4 border-turmeric bg-turmeric/15 rounded-r-lg px-4 py-3"><Passage text={b.text} mode={mode} onTerm={onTerm} /></div>;
    case 'figure': case 'image': return (
      <figure>
        <img src={b.svg ? svgUrl(b.svg) : b.src} alt={caption ? tx(b.caption) : ''} className="w-full max-w-xl mx-auto max-h-[26rem] object-contain" />
        {caption && <figcaption className="text-soft text-[0.88em] text-center mt-1.5"><Passage text={b.caption} mode={mode} as="span" className="block" /></figcaption>}
      </figure>
    );
    case 'try': return <Try widget={b.widget} props={b.props} />;
    default: return null;
  }
}
