import { useEffect, useRef, useState } from 'react';
import { Icon } from './icons.jsx';
import { Art } from './parts.jsx';
import { plain, useVoice } from './text.jsx';
import { useLang, lang as langTag } from '../lib/i18n.js';

const OUTDOORS = ['evs', 'english', 'kannada', 'sanskrit', 'social'];
/** An animated lesson: drawings that come alive, with captions and, where the
    device has a voice for the language, somebody reading them out. */
export function Film({ film, subject, onDone }) {
  const { t, tx, num, lang } = useLang();
  const { slides } = film.body;
  const [n, setN] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [mute, setMute] = useState(false);
  const voice = useVoice(lang);
  const timer = useRef();
  const slide = slides[n], caption = plain(tx(slide.text)), speaks = voice.can(slide.text);

  useEffect(() => {
    if (!playing) return undefined;
    let gone = false;
    const on = () => {
      if (gone) return;
      if (n < slides.length - 1) setN(n + 1); else { setPlaying(false); setEnded(true); onDone?.(); }
    };
    if (speaks && !mute) voice.say([slide.text], () => { timer.current = setTimeout(on, 500); });
    // Without a voice each picture stays as long as it takes to read.
    else timer.current = setTimeout(on, Math.max(2800, [...caption].length * 75));
    return () => { gone = true; clearTimeout(timer.current); voice.stop(); };
  }, [playing, n, mute, lang]);

  const go = (to) => { setEnded(false); setN(Math.max(0, Math.min(slides.length - 1, to))); };
  const play = () => { if (ended) go(0); setPlaying(!playing); };
  return (
    <section data-subject={subject} className="rounded-3xl overflow-hidden border border-rule bg-card" aria-label={tx(film.title)}>
      <div className="film panel relative aspect-[4/3] sm:aspect-[16/8.4] overflow-hidden">
        <svg viewBox="0 0 800 420" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full" aria-hidden="true">
          <circle cx={120 + n * 40} cy="90" r="34" fill="#fff" opacity=".75" />
          {OUTDOORS.includes(subject) && <path d="M0 300c140-70 240 10 400-20s260-50 400 10v130H0z" fill="var(--bright)" opacity=".35" />}
          <path d="M0 356c180-40 330 10 500-10s200-20 300 0v74H0z" fill="var(--deep)" opacity=".45" />
        </svg>
        <div key={n} className={`absolute inset-x-[6%] top-[7%] bottom-[10%] ${playing ? 'bob' : ''}`}><Art of={slide.art ?? slide.svg ?? 'book'} max={460} className={`size-full ${slide.svg ? 'pop rounded-2xl' : ''}`} /></div>
        {!playing && <button type="button" onClick={play} aria-label={t(ended ? 'film.again' : 'film.play')} className="absolute inset-0 m-auto size-20 rounded-full bg-turmeric text-[#1b2a5b] grid place-items-center ring-4 ring-white hover:scale-105 transition-transform" data-sim="film-play"><Icon name={ended ? 'again' : 'play'} size={36} /></button>}
      </div>
      <div className="h-1.5 bg-wash"><div className="h-full bg-turmeric transition-[width] duration-300" style={{ width: `${((n + 1) / slides.length) * 100}%` }} /></div>
      <div className="p-4 sm:p-5">
        <p lang={langTag(caption)} className="text-[1.2rem] sm:text-[1.35rem] leading-snug font-semibold min-h-[4.2em] sm:min-h-[2.8em]" aria-live={playing && speaks ? 'off' : 'polite'}>{caption}</p>
        <div className="flex flex-wrap items-center gap-2 mt-3">
          <button type="button" className="btn btn-line btn-small" disabled={n === 0} onClick={() => go(n - 1)}><Icon name="left" size={18} />{t('prev')}</button>
          <button type="button" className="btn btn-go btn-small min-w-28" onClick={play}><Icon name={playing ? 'pause' : ended ? 'again' : 'play'} size={18} />{t(playing ? 'film.pause' : ended ? 'film.again' : 'film.play')}</button>
          <button type="button" className="btn btn-line btn-small" disabled={n === slides.length - 1} onClick={() => go(n + 1)}>{t('next')}<Icon name="right" size={18} /></button>
          <span className="tabular-nums text-soft px-1">{num(n + 1)} / {num(slides.length)}</span>
          {speaks
            ? <button type="button" className="btn btn-plain btn-small ml-auto" aria-pressed={!mute} onClick={() => setMute(!mute)}><Icon name="audio" size={18} />{t(mute ? 'film.voiceOff' : 'film.voiceOn')}</button>
            : <span className="text-soft text-[0.92rem] basis-full sm:basis-auto sm:ml-auto">{t('film.noVoice')}</span>}
        </div>
      </div>
    </section>
  );
}
