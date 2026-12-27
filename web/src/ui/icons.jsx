// One hand-drawn set, 24px grid, 2px round strokes. Meaning is always in the text beside it.
const P = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  shelf: 'M4 20h16M6 20V6h4v14M10 20V4h4v16M15 8l3.6-1 3 12.4',
  card: 'M3 6h18v13H3zM7 11h5M7 15h8M16.5 10.5v1',
  down: 'M12 4v11M7 11l5 5 5-5M4 20h16',
  done: 'M4 12.5l5.5 5.5L20 7',
  cross: 'M6 6l12 12M18 6L6 18',
  right: 'M9 5l7 7-7 7', left: 'M15 5l-7 7 7 7',
  search: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM16 16l5 5',
  book: 'M12 6.5C9.5 4.6 6.4 4.200 3 4.500v14c3.400-.3 6.500.1 9 2 2.500-1.900 5.600-2.300 9-2v-14c-3.400-.3-6.500.1-9 2zM12 6.500v14',
  note: 'M5 3h10l4 4v14H5zM9 11h6M9 15h6',
  pdf: 'M5 3h10l4 4v14H5zM15 3v4h4M9 17v-5h1.500a1.500 1.500 0 0 1 0 3H9',
  video: 'M3 5h18v14H3zM10 9l5 3-5 3z',
  audio: 'M4 10v4h4l5 4V6L8 10zM16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11',
  quiz: 'M5 4h14v16H5zM8.500 9l1.200 1.200L12 8M8.500 15l1.200 1.200L12 14M14.500 9.500h2M14.500 15.500h2',
  stop: 'M7 7h10v10H7z',
  offline: 'M4 4l16 16M8.500 12.500a6 6 0 0 1 2-1.200M5 9a11 11 0 0 1 3-2M12 6c2.700 0 5.100 1.100 7 3M15 12.200l.6.4M12 18h.01',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.400 3.600-7 8-7s8 2.600 8 7',
  people: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-4 2.900-6 6.500-6s6.500 2 6.500 6M15.500 4.500a3.500 3.500 0 0 1 0 6.200M18 14.600c2.200.8 3.500 2.600 3.500 5.400',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  up: 'M12 20V8M7 12l5-5 5 5M4 4h16',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  edit: 'M4 20l1-4L16 5l3 3L8 19z',
  print: 'M7 9V4h10v5M5 9h14v8h-3M8 17H5V9M8 14h8v6H8z',
  shield: 'M12 3l8 3v6c0 4.500-3.200 7.500-8 9-4.800-1.500-8-4.500-8-9V6zM9 12l2.200 2.200L15 10',
  box: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  out: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9',
  sync: 'M5 12a7 7 0 0 1 12-5l2 2M19 4v5h-5M19 12a7 7 0 0 1-12 5l-2-2M5 20v-5h5',
  again: 'M5 12a7 7 0 1 0 2-5L5 9M5 4v5h5',
};
export function Icon({ name, size = 22, className = '' }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d={P[name]} />
    </svg>
  );
}

const K = '#1b2a5b', Y = '#f2b41b', R = '#c2253b', G = '#2e7d4f', B = '#8ec5e8', M = '#a9713f', W = '#fff';
const s = { stroke: K, strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' };
const PICTURES = {
  mango: <><path {...s} fill={Y} d="M30 12c10 4 13 16 6 24S14 42 11 32 20 8 30 12z" /><path {...s} fill={G} d="M29 12c0-6 5-8 11-7-1 6-6 9-11 7z" /></>,
  fish: <><path {...s} fill={B} d="M6 24c7-11 21-12 29-1l8-8v18l-8-8C27 36 13 35 6 24z" /><circle cx="15" cy="22" r="2" fill={K} /></>,
  kite: <><path {...s} fill={R} d="M24 5l13 14-13 17L11 19z" /><path {...s} fill="none" d="M24 5v31M11 19h26M24 36c-5 3 5 5 0 9" /></>,
  drum: <><path {...s} fill={R} d="M8 16v16c0 9 32 9 32 0V16z" /><ellipse {...s} fill={W} cx="24" cy="16" rx="16" ry="6" /><path {...s} fill="none" d="M8 18l8 19 8-15 8 15 8-19" /></>,
  leaf: <><path {...s} fill={G} d="M9 39C5 19 19 7 41 7c1 21-11 36-32 32z" /><path {...s} fill="none" stroke={W} d="M12 36L32 16M20 28v-9M20 28h9" /></>,
  lamp: <><path {...s} fill={M} d="M5 28h38c-2 9-9 13-19 13S7 37 5 28z" /><path {...s} fill={Y} d="M24 27c-8-7-2-12 0-21 3 8 8 14 0 21z" /></>,
  cow: <><path {...s} fill={W} d="M13 14h22v14c0 15-22 15-22 0z" /><path {...s} fill={M} d="M13 16c-6-1-9 2-9 6 4 1 7 0 9-2M35 16c6-1 9 2 9 6-4 1-7 0-9-2M16 31h16c0 11-16 11-16 0z" /><path {...s} fill="none" d="M14 14c-4-3-4-6-3-9M34 14c4-3 4-6 3-9" /><circle cx="19" cy="22" r="2" fill={K} /><circle cx="29" cy="22" r="2" fill={K} /></>,
  boat: <><path {...s} fill={M} d="M5 31h38l-6 10H11z" /><path {...s} fill={W} d="M23 6v22H9z" /><path {...s} fill={R} d="M27 11l12 17H27z" /></>,
  sun: <><circle {...s} fill={Y} cx="24" cy="24" r="10" /><path {...s} fill="none" d="M24 5v5M24 38v5M5 24h5M38 24h5M11 11l3 3M34 34l3 3M37 11l-3 3M14 34l-3 3" /></>,
  pot: <><path {...s} fill={M} d="M17 12c0 4-10 8-10 18 0 14 34 14 34 0 0-10-10-14-10-18z" /><path {...s} fill={M} d="M14 7h20v5H14z" /><path {...s} fill="none" stroke={W} d="M10 27c9 4 19 4 28 0" /></>,
  bell: <><path {...s} fill={Y} d="M24 8c-10 0-10 12-12 24h24C34 20 34 8 24 8z" /><path {...s} fill={Y} d="M8 32h32v4H8z" /><circle {...s} fill={R} cx="24" cy="40" r="3.500" /><path {...s} fill="none" d="M24 8V4" /></>,
  bird: <><path {...s} fill={G} d="M8 20c2-10 16-12 20-2l15 12c-8 9-27 11-31-2z" /><path {...s} fill={R} d="M9 17l-6 3 6 4z" /><circle cx="16" cy="18" r="2" fill={K} /><path {...s} fill="none" d="M22 38v5M28 37v5" /></>,
};
export const Picture = ({ name, size = 48 }) => <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">{PICTURES[name]}</svg>;

const STAMP_ART = {
  'first-book': P.book, 'first-quiz': P.quiz, 'tried-again': P.again, 'full-marks': 'M12 4l2.500 5.200 5.500.8-4 4 1 5.700-5-2.700-5 2.700 1-5.700-4-4 5.500-.8z',
  'five-books': P.shelf, 'three-subjects': 'M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM16 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 20a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'five-days': 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
};
/** A rubber stamp. Unearned ones are only an outline waiting for ink. */
export function StampMark({ id, earned = true, size = 76 }) {
  const tilt = (id.length * 7) % 19 - 9;
  return (
    <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden="true" style={{ transform: earned ? `rotate(${tilt}deg)` : 'none' }} className={earned ? 'text-kumkum' : 'text-rule'}>
      <circle cx="30" cy="30" r="27" fill="none" stroke="currentColor" strokeWidth={earned ? 3 : 2} strokeDasharray={earned ? 'none' : '4 4'} />
      {earned && <circle cx="30" cy="30" r="22.500" fill="none" stroke="currentColor" strokeWidth="1.300" />}
      <g transform="translate(16 16) scale(1.170)" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={STAMP_ART[id]} /></g>
    </svg>
  );
}
