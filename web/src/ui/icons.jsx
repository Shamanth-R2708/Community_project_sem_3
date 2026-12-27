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
  day: 'M12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400',
  moon: 'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z',
  photo: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M15.500 9.500h.01',
  play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14',
  key: 'M14.500 14a5 5 0 1 0-4.700-3.300L3 17.500V21h3.500v-2.500H9V16l2-2M16 8.500h.01',
  eye: 'M2.500 12c5-8 14-8 19 0-5 8-14 8-19 0zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  chart: 'M4 20h16M7 20v-7M12 20V5M17 20v-10',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.400 3.600-7 8-7s8 2.600 8 7',
  device: 'M7 3h10v18H7zM11 18h2',
  again: 'M5 12a7 7 0 1 0 2-5L5 9M5 4v5h5',
};
export function Icon({ name, size = 22, className = '' }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d={P[name]} />
    </svg>
  );
}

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
