import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { useLang } from '../lib/i18n.js';
import { Icon } from '../ui/icons.jsx';
import { LangToggle, Notice, ThemeToggle } from '../ui/parts.jsx';
import { Driver, Stopped } from './driver.js';
import { steps } from './script.js';

const SIDES = ['teacher', 'student'];

/** The whole app, shown by itself: a teacher and a student side by side. */
export default function Simulation() {
  const { t, lang, num } = useLang();
  const [, leave] = useLocation();
  const L = lang === 'kn' ? 1 : 0;
  const [school, setSchool] = useState(null); // { id, upTo }: a practice school, and the step to stand on
  const [n, setN] = useState(0);
  const [busy, setBusy] = useState(true); // the curtain is down
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(null);
  const [cursor, setCursor] = useState({});
  const frames = useRef({}), driver = useRef(null), work = useRef(Promise.resolve()), head = useRef(), at = useRef(0);

  const begin = useCallback(async (upTo) => {
    driver.current?.stop();
    setBusy(true); setError(null); setCursor({}); setPlaying(false); at.current = upTo; setN(upTo); setSchool(null);
    try {
      const r = await fetch('/sim/new', { method: 'POST' });
      if (!r.ok) throw new Error();
      setSchool({ id: (await r.json()).id, upTo });
    } catch { setError('sim.noServer'); }
  }, []);
  useEffect(() => { document.title = `${t('front.sim')} · ${t('app')}`; begin(0); return () => driver.current?.stop(); }, [begin]);

  const play = useCallback((d, i) => {
    work.current = work.current.catch(() => {}).then(async () => {
      setPlaying(true);
      try { await steps[i].run(d); } finally { d.fast = false; setPlaying(false); setCursor({}); }
    });
    work.current.catch((e) => { if (e instanceof Stopped || d.stopped) return; console.error(e); setError('sim.stuck'); });
    return work.current;
  }, []);

  // A new practice school: play the earlier steps quickly behind the curtain,
  // which is how Back can show any step again from a clean start.
  useEffect(() => {
    if (!school) return;
    const d = driver.current = new Driver({ frames: frames.current, point: (as, spot) => setCursor((c) => ({ as, ...(spot.press ? { ...c, press: (c.press ?? 0) + 1 } : { ...spot, press: 0 }) })) });
    work.current = (async () => {
      d.fast = true;
      for (const s of steps.slice(0, school.upTo)) await s.run(d);
      await d.see('teacher', 'main'); await d.see('student', 'main');
      d.fast = false;
    })();
    work.current.then(() => { setBusy(false); play(d, school.upTo); }, (e) => { if (!(e instanceof Stopped)) { console.error(e); setError('sim.stuck'); } });
  }, [school, play]);

  const next = () => {
    const d = driver.current;
    if (!d || busy || error || at.current >= steps.length - 1) return;
    d.fast = true; // whatever is still moving finishes at once
    at.current += 1;
    const i = at.current;
    setN(i);
    work.current = work.current.catch(() => {}).then(() => { d.fast = false; });
    play(d, i);
    head.current?.focus({ preventScroll: true });
  };
  const back = () => { if (at.current > 0) begin(at.current - 1); };
  const exit = () => { driver.current?.stop(); leave('/'); };
  // Arrow keys and presentation remotes, also when a frame has taken the focus.
  const keys = useRef();
  keys.current = (e) => {
    if (['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); next(); }
    if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); if (!busy) back(); }
  };
  useEffect(() => { const k = (e) => e.isTrusted && keys.current(e); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const onLoad = (as) => () => frames.current[as]?.contentWindow.addEventListener('keydown', (e) => e.isTrusted && keys.current(e));
  useEffect(() => { for (const s of SIDES) frames.current[s]?.contentWindow?.sim?.lang(lang); }, [lang]);

  const step = steps[n];
  return (
    <div className="h-dvh flex flex-col bg-[#16204a] text-white overflow-hidden">
      <header className="flex items-center gap-2 px-3 sm:px-5 py-2 text-ink">
        <img src="/icon.svg" alt="" width="34" height="34" className="rounded-lg ring-1 ring-white/40" />
        <h1 className="!text-[1.15rem] text-white grow truncate pt-0.5 max-sm:invisible">{t('front.sim')}</h1>
        <LangToggle /><ThemeToggle />
        <button type="button" onClick={exit} className="btn btn-small bg-white/15 text-white hover:!bg-white/25" data-sim="exit"><Icon name="cross" size={18} />{t('sim.exit')}</button>
      </header>
      <main id="main" className="grow min-h-0 flex flex-col">
        <div className="grow min-h-0 relative flex max-md:flex-col gap-3 px-3 sm:px-5 pb-3">
          {SIDES.map((as) => <Pane key={as} as={as} shown={step.show === 'both' || step.show === as} alone={step.show === as} school={school} lang={lang} frame={(el) => { frames.current[as] = el; }} onLoad={onLoad(as)} cursor={cursor.as === as && cursor.x != null ? cursor : null} />)}
          {(busy || error) && (
            <div className="absolute inset-0 z-10 grid place-items-center bg-[#16204a]/95 text-center px-6" role="status">
              {error ? <div className="max-w-md space-y-4"><Notice kind="bad"><p className="text-ink">{t(error)}</p></Notice><button type="button" className="btn btn-go" onClick={() => begin(0)}>{t('sim.restart')}</button></div>
                : <p className="font-display text-xl">{t(n ? 'sim.goingBack' : 'sim.setting')}</p>}
            </div>
          )}
        </div>
        <section className="bg-card text-ink px-4 sm:px-6 pt-3.5 pb-4 grid md:grid-cols-[1fr_auto] gap-x-8 gap-y-3 items-center" aria-label={t('sim.explain')}>
          <div aria-live="polite" className="md:min-h-26">
            <h2 ref={head} tabIndex={-1} className="outline-none"><span className="text-soft tabular-nums font-body text-[1rem] font-semibold mr-2" data-sim="step">{num(n + 1)} / {num(steps.length)}</span>{step.title[L]}</h2>
            <p className="text-[1.05rem] sm:text-[1.12rem] leading-snug mt-1 max-w-[88ch]">{step.words[L]}</p>
          </div>
          <div className="flex items-center gap-2 max-md:justify-between">
            <button type="button" className="btn btn-plain btn-small" onClick={() => begin(0)} data-sim="restart"><Icon name="again" size={18} /><span className="max-sm:sr-only">{t('sim.restart')}</span></button>
            <button type="button" className="btn btn-line" onClick={back} disabled={n === 0 || busy} data-sim="step-back"><Icon name="left" size={20} />{t('back')}</button>
            <button type="button" className="btn btn-go min-w-32" onClick={next} disabled={busy || !!error || n === steps.length - 1} data-sim="step-next" data-playing={playing}>{t('next')}<Icon name="right" size={20} /></button>
          </div>
          <div className="md:col-span-2 flex gap-1" aria-hidden="true">{steps.map((s, i) => <span key={s.title[0]} className={`h-1.5 grow rounded-full ${i < n ? 'bg-ink' : i === n ? 'bg-turmeric' : 'bg-rule'}`} />)}</div>
        </section>
      </main>
    </div>
  );
}

/** One screen, drawn at a size where the whole page fits, then scaled to its space. */
function Pane({ as, shown, alone, school, lang, frame, onLoad, cursor }) {
  const { t } = useLang();
  const box = useRef();
  const [size, setSize] = useState({ w: 900, h: 600 });
  const [theme] = useState(() => document.documentElement.dataset.theme);
  useLayoutEffect(() => {
    const seen = new ResizeObserver(([e]) => { const { width: w, height: h } = e.contentRect; if (w > 40 && h > 40) setSize({ w, h }); });
    seen.observe(box.current);
    return () => seen.disconnect();
  }, []);
  const k = size.w < 560 ? size.w / 440 : Math.min(1, size.w / (alone ? 1180 : 900));
  return (
    <figure className={`min-w-0 min-h-0 flex flex-col ${shown ? 'grow basis-0' : 'absolute -left-[200vw] w-[700px] h-[500px]'}`} aria-hidden={!shown}>
      <figcaption className="font-display flex items-center gap-2 pb-1"><Icon name={as === 'teacher' ? 'people' : 'person'} size={20} />{t(`role.${as}`)}</figcaption>
      <div ref={box} className="relative grow min-h-0 rounded-xl overflow-hidden bg-paper ring-2 ring-white/25">
        {/* The demonstration has the controls, so a stray click cannot derail it. */}
        {school && <iframe key={school.id} ref={frame} onLoad={onLoad} title={t(`role.${as}`)} tabIndex={-1} src={`/?sim=${school.id}&as=${as}&lang=${lang}&theme=${theme}`} className="absolute top-0 left-0 border-0 pointer-events-none" style={{ width: size.w / k, height: size.h / k, transform: `scale(${k})`, transformOrigin: '0 0' }} />}
        {cursor && (
          <span className="absolute left-0 top-0 pointer-events-none z-10 transition-transform duration-500 ease-in-out motion-reduce:transition-none" style={{ transform: `translate(${cursor.x * k}px, ${cursor.y * k}px)` }} aria-hidden="true">
            {cursor.press > 0 && <span key={cursor.press} className="absolute -left-6 -top-6 size-12 rounded-full bg-turmeric/60 animate-ping [animation-iteration-count:1]" />}
            <svg width="30" height="36" viewBox="0 0 20 24" className="relative drop-shadow-md"><path d="M2 1l15 12-6.500 1 4 8-3.500 1.500-3.800-8L2 20z" fill="#f7bd2c" stroke="#1b2a5b" strokeWidth="1.700" strokeLinejoin="round" /></svg>
          </span>
        )}
      </div>
    </figure>
  );
}
