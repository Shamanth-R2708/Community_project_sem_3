import { useState } from 'react';
import { Icon } from './icons.jsx';
import { useLang } from '../lib/i18n.js';

// Things to do inside a lesson. Each is plain SVG and a few buttons, so it
// works on an old lab PC, by touch or by keyboard.
const K = '#1b2a5b', Y = '#f2b41b', B = '#8ec5e8', R = '#c2253b';

function Stepper({ label, value, min, max, onChange }) {
  const { t } = useLang();
  return (
    <div className="flex items-center gap-2">
      <span className="font-semibold min-w-24">{label}</span>
      <button type="button" className="btn btn-line btn-small !px-2.5" disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`${label}: ${t('less')}`}><Icon name="minus" size={18} /></button>
      <output className="w-9 text-center font-display text-xl tabular-nums">{String(value).replace('-', '−')}</output>
      <button type="button" className="btn btn-line btn-small !px-2.5" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`${label}: ${t('more')}`}><Icon name="plus" size={18} /></button>
    </div>
  );
}
const Says = ({ children }) => <p className="font-display text-xl mt-3" aria-live="polite">{children}</p>;

function FractionBar({ parts: p0 = 4, taken: t0 = 1 }) {
  const { t } = useLang();
  const [parts, setParts] = useState(p0);
  const [taken, setTaken] = useState(t0);
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const g = gcd(taken, parts) || 1;
  const w = 300 / parts;
  return (
    <>
      <svg viewBox="0 0 304 60" className="bg-[#eef3fb] rounded-lg w-full max-w-lg" role="img" aria-label={`${taken}/${parts}`}>
        {Array.from({ length: parts }, (_, i) => <rect key={i} x={2 + i * w} y="4" width={w} height="52" fill={i < taken ? Y : '#fff'} stroke={K} strokeWidth="2.5" onClick={() => setTaken(i + 1 === taken ? i : i + 1)} className="cursor-pointer" />)}
      </svg>
      <div className="flex flex-wrap gap-x-8 gap-y-2 mt-3">
        <Stepper label={t('try.parts')} value={parts} min={1} max={12} onChange={(v) => { setParts(v); setTaken(Math.min(taken, v)); }} />
        <Stepper label={t('try.taken')} value={taken} min={0} max={parts} onChange={setTaken} />
      </div>
      <Says>{taken}/{parts}{taken > 0 && g > 1 ? ` = ${taken / g}/${parts / g}` : ''}{taken === parts ? ` = 1 (${t('try.whole')})` : ''}</Says>
    </>
  );
}

function AreaGrid({ length: l0 = 5, breadth: b0 = 4 }) {
  const { t } = useLang();
  const [l, setL] = useState(l0);
  const [b, setB] = useState(b0);
  return (
    <>
      <svg viewBox="-4 -4 368 188" className="bg-[#eef3fb] rounded-lg w-full max-w-md" role="img" aria-label={`${l} × ${b}`}>
        {Array.from({ length: l * b }, (_, i) => <rect key={i} x={(i % l) * 30} y={Math.floor(i / l) * 30} width="30" height="30" fill={Y} stroke={K} strokeWidth="1.5" />)}
        <rect width={l * 30} height={b * 30} fill="none" stroke={R} strokeWidth="5" />
      </svg>
      <div className="flex flex-wrap gap-x-8 gap-y-2 mt-3">
        <Stepper label={t('try.length')} value={l} min={1} max={12} onChange={setL} />
        <Stepper label={t('try.breadth')} value={b} min={1} max={6} onChange={setB} />
      </div>
      <Says>{t('try.area')}: {l} × {b} = {l * b}<br />{t('try.perimeter')}: 2 × ({l} + {b}) = {2 * (l + b)}</Says>
    </>
  );
}

function RatioMixer({ syrup: s0 = 1, water: w0 = 3 }) {
  const { t } = useLang();
  const [s, setS] = useState(s0);
  const [w, setW] = useState(w0);
  const taste = w === 3 * s ? 'right' : w < 3 * s ? 'sour' : 'thin';
  const cup = (x, fill, k) => <path key={k} d={`M${x} 6h22l-3 28h-16z`} fill={fill} stroke={K} strokeWidth="2" strokeLinejoin="round" />;
  return (
    <>
      <svg viewBox="0 0 330 82" className="bg-[#eef3fb] rounded-lg w-full max-w-lg" role="img" aria-label={`${s} : ${w}`}>
        {Array.from({ length: s }, (_, i) => cup(4 + i * 27, Y, i))}
        <g transform="translate(0 42)">{Array.from({ length: w }, (_, i) => cup(4 + i * 27, B, i))}</g>
      </svg>
      <div className="flex flex-wrap gap-x-8 gap-y-2 mt-3">
        <Stepper label={t('try.syrup')} value={s} min={1} max={4} onChange={setS} />
        <Stepper label={t('try.water')} value={w} min={1} max={12} onChange={setW} />
      </div>
      <Says>{s} : {w} · {t(`try.${taste}`)}</Says>
    </>
  );
}

function NumberLine({ start: s0 = -4, move: m0 = 3 }) {
  const { t } = useLang();
  const [a, setA] = useState(s0);
  const [m, setM] = useState(m0);
  const x = (n) => 170 + n * 15.5;
  const end = a + m;
  const minus = (n) => String(n).replace('-', '−');
  return (
    <>
      <svg viewBox="0 0 340 86" className="bg-[#eef3fb] rounded-lg w-full max-w-2xl" role="img" aria-label={`${a} + ${m} = ${end}`}>
        <path d="M6 58H334" stroke={K} strokeWidth="2.5" />
        {Array.from({ length: 21 }, (_, i) => i - 10).map((n) => (
          <g key={n}><path d={`M${x(n)} 53v10`} stroke={K} strokeWidth={n ? 1.5 : 3} />
            <text x={x(n)} y="78" textAnchor="middle" fontSize="10" fontWeight={n === end ? 800 : 500} fill={K}>{minus(n)}</text></g>
        ))}
        {m !== 0 && <path d={`M${x(a)} 50Q${(x(a) + x(end)) / 2} ${50 - 14 - Math.abs(m) * 3} ${x(end)} 48m${m > 0 ? '-8 -4l8 4 -1 -9' : '8 -4l-8 4 1 -9'}`} fill="none" stroke={R} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
        <circle cx={x(a)} cy="58" r="5" fill="#fff" stroke={K} strokeWidth="2.5" />
        <circle cx={x(end)} cy="58" r="6" fill={Y} stroke={K} strokeWidth="2.5" />
      </svg>
      <div className="flex flex-wrap gap-x-8 gap-y-2 mt-3">
        <Stepper label={t('try.start')} value={a} min={-5} max={5} onChange={setA} />
        <Stepper label={t('try.move')} value={m} min={-5} max={5} onChange={setM} />
      </div>
      <Says>{minus(a)} + {m < 0 ? `(${minus(m)})` : m} = {minus(end)}</Says>
    </>
  );
}

function Magnets() {
  const { t } = useLang();
  const [flip, setFlip] = useState([false, false]);
  const pull = flip[0] === flip[1];
  const bar = (f) => (f ? ['S', 'N'] : ['N', 'S']).map((p, i) => (
    <g key={p}><rect x={i * 50} width="50" height="34" fill={p === 'N' ? R : B} stroke={K} strokeWidth="2.500" /><text x={i * 50 + 25} y="23" textAnchor="middle" fontSize="17" fontWeight="800" fill={p === 'N' ? '#fff' : K}>{p}</text></g>
  ));
  return (
    <>
      <svg viewBox="0 0 340 60" className="bg-[#eef3fb] rounded-lg w-full max-w-lg" role="img" aria-label={t(pull ? 'try.attract' : 'try.repel')}>
        <g style={{ transform: `translate(${pull ? 68 : 22}px, 12px)`, transition: 'transform .5s' }}>{bar(flip[0])}</g>
        <g style={{ transform: `translate(${pull ? 171 : 217}px, 12px)`, transition: 'transform .5s' }}>{bar(flip[1])}</g>
      </svg>
      <div className="flex flex-wrap gap-3 mt-3">
        <button type="button" className="btn btn-line btn-small" onClick={() => setFlip([!flip[0], flip[1]])}>{t('try.turnLeft')}</button>
        <button type="button" className="btn btn-line btn-small" onClick={() => setFlip([flip[0], !flip[1]])}>{t('try.turnRight')}</button>
      </div>
      <Says>{t(pull ? 'try.attract' : 'try.repel')}</Says>
    </>
  );
}

const ALL = { 'fraction-bar': FractionBar, 'area-grid': AreaGrid, 'ratio-mixer': RatioMixer, 'number-line': NumberLine, magnets: Magnets };
export function Try({ widget, props }) {
  const { t } = useLang();
  const W = ALL[widget];
  if (!W) return null; // from a newer pack than this app
  return (
    <section className="rounded-lg bg-wash p-4 sm:p-5" aria-label={t('try.title')}><W {...props} /></section>
  );
}
