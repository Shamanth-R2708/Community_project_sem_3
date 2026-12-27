import { memo } from 'react';

// The picture behind the start page and the headings: a government school in
// its valley. Every colour is a CSS variable, so night falls with the theme.
const Palm = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 0c3-34 2-62-6-96" fill="none" stroke="var(--trunk)" strokeWidth="8" strokeLinecap="round" />
    <g className="sway" fill="var(--crown)"><path d="M-6-96c-22-18-44-12-54 6 20-8 38-8 54-6zM-6-96c18-22 42-20 56-4-20-6-40-2-56 4zM-6-96c-8-26-28-34-44-26 20 4 34 14 44 26zM-6-96c6-28 24-38 42-32-20 6-32 18-42 32zM-6-96c-20-4-40 10-44 30 14-16 28-24 44-30zM-6-96c22-2 38 12 42 32-14-18-26-26-42-32z" /><circle cx="-10" cy="-90" r="6" fill="var(--trunk)" /><circle cx="1" cy="-88" r="6" fill="var(--trunk)" /></g>
  </g>
);
const Tree = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-5 2c2-16 2-26 0-38h10c-2 12-2 22 0 38z" fill="var(--trunk)" />
    <path d="M0-92c-20-4-32 10-28 24-20 2-22 32 0 36 10 8 46 8 56 0 22-4 20-34 0-36 4-14-8-28-28-24z" fill="var(--crown)" /><path d="M-6-84c-14 0-20 10-16 20-12 0-16 14-8 22 0-10 6-14 14-14-4-12 0-20 10-28z" fill="var(--crown2)" />
  </g>
);
const Child = ({ x, y, c, s = 1, arm = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} stroke="var(--line)" strokeWidth="2.500" strokeLinejoin="round" strokeLinecap="round">
    <path d="M-5 0v-12M5 0v-12" /><path d="M-10-10l4-24h12l4 24z" fill={c} />
    <path d={arm ? 'M6-31l14-15M-6-30l-8 12' : 'M6-30l8 12M-6-30l-8 12'} fill="none" /><circle cy="-42" r="8" fill="#c98f68" /><path d="M-8-43c0-12 16-12 16 0-5-3-11-3-16 0z" fill="var(--line)" />
  </g>
);

const School = () => (
  <>
    <g stroke="var(--line)" strokeWidth="4" strokeLinejoin="round">
      <path d="M620 560V430h430v130z" fill="var(--wall)" /><path d="M594 432l44-58h394l44 58z" fill="var(--roof)" />
      <path d="M760 560V400h150v160z" fill="var(--wall)" /><path d="M738 402l97-72 97 72z" fill="var(--roof)" />
      <path d="M804 560v-86c0-34 62-34 62 0v86z" fill="var(--trunk)" /><path d="M835 450v110" />
      {[646, 700, 928, 984].map((x) => <g key={x}><rect x={x} y="468" width="40" height="44" rx="3" fill="var(--glass)" /><path d={`M${x + 20} 468v44M${x} 490h40`} strokeWidth="3" /></g>)}
      <circle cx="835" cy="374" r="13" fill="var(--glass)" />
      <path d="M600 562h470" strokeWidth="8" strokeLinecap="round" />
      <path d="M1102 566V318" strokeWidth="5" strokeLinecap="round" />
    </g>
    <g className="sway" style={{ transformOrigin: '0 50%' }}><path d="M1104 322h66v14h-66z" fill="#f59d35" /><path d="M1104 336h66v14h-66z" fill="#fff" /><path d="M1104 350h66v14h-66z" fill="#2f8f4e" /><circle cx="1137" cy="343" r="5" fill="none" stroke="#1f3f8f" strokeWidth="1.500" /></g>
    <rect x="776" y="418" width="118" height="22" rx="4" fill="var(--line)" /><text x="835" y="435" textAnchor="middle" fontSize="16" fontWeight="700" fill="#fff" fontFamily="Tamma">ನಮ್ಮ ಶಾಲೆ</text>
  </>
);
/** On a phone the school stands on top of the card, below the name. */
export const SmallSchool = ({ className }) => (
  <svg className={`land ${className}`} viewBox="560 312 620 252" aria-hidden="true">
    <School /><Child x="576" y="563" c="#d8404a" s="1.100" arm="1" /><Child x="1076" y="563" c="#4f83d8" />
  </svg>
);

const STARS = Array.from({ length: 46 }, (_, i) => [(i * 397) % 1440, (i * 151) % 300, 1 + (i % 3) * 0.7]);

export const Landscape = memo(({ className = '', front }) => (
  <svg className={`land ${className}`} viewBox={front ? '0 0 1440 760' : '0 270 1440 400'} preserveAspectRatio={front ? 'xMidYMax slice' : 'xMidYMid slice'} aria-hidden="true">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--sky1)" /><stop offset=".75" stopColor="var(--sky2)" /></linearGradient></defs>
    <rect width="1440" height="760" fill="url(#sky)" />
    <g className="dark-only" fill="#fff">{STARS.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} opacity={0.4 + r / 5} />)}</g>
    <g className={front ? 'max-lg:-translate-x-[345px]' : undefined}>
    <g className="day"><circle cx="820" cy="130" r="86" fill="#fff" opacity=".35" /><circle cx="820" cy="130" r="56" fill="#ffd257" /></g>
    <g className="dark-only"><circle cx="820" cy="130" r="82" fill="#fff" opacity=".07" /><path d="M840 74a58 58 0 1 0 34 96 50 50 0 0 1-34-96z" fill="#f6eecb" /></g></g>
    <g className="drift" fill="#fff" opacity=".85"><g className="day"><path d="M430 156c-40 0-38-44-2-46 4-44 68-48 78-10 44-6 48 56 6 56z" /><path d="M1130 96c-30 0-28-32-2-34 4-32 50-36 58-8 32-4 36 42 4 42z" /></g></g>
    <path d="M0 420c120-130 210-60 300-120s170-60 280 40 190-20 300-60 200 40 300 20 180-30 260 40v420H0z" fill="var(--far)" />
    <path d="M0 480c180-90 330-20 520-60s360-70 540 0 260 10 380-20v360H0z" fill="var(--hill1)" />
    <path d="M0 560c220-110 420-40 640-60s420-70 800 10v250H0z" fill="var(--hill2)" />
    <Tree x="110" y="520" s=".8" /><Tree x="200" y="505" s=".6" /><Tree x="1310" y="520" s=".85" />
    <g className={front ? 'max-lg:hidden' : undefined}>
      <g transform={front ? 'translate(-140 0)' : undefined}>
        <path d="M806 560c-10 40-90 90-120 200h230c-30-90-60-150-56-200z" fill="var(--path)" />
        <School />
      </g>
    </g>
    <path d="M0 640c200-90 420-50 600-20s300 60 470 20 260-60 370-20v140H0z" fill="var(--hill3)" />
    <Palm x="1230" y="640" s="1.500" /><Palm x="1330" y="650" s="1.150" />
    <g transform={front ? 'translate(-150 0)' : undefined} className={front ? 'max-lg:hidden' : undefined}>
      <Child x="560" y="650" c="#d8404a" s="1.250" arm="1" /><Child x="620" y="660" c="#4f83d8" s="1.150" /><Child x={front ? 940 : 980} y="670" c="#f7bd2c" s="1.200" />
      <g className="sway" style={{ transformOrigin: '20% 90%' }}><path d="M585 592C600 500 610 400 640 300" fill="none" stroke="var(--line)" strokeWidth="2" /><g transform="translate(228 -50)"><path d="M400 250l52 50-32 66-62-46z" fill="#d8404a" stroke="var(--line)" strokeWidth="3" strokeLinejoin="round" /><path d="M400 250l20 116M358 320l94-20" stroke="var(--line)" strokeWidth="2.500" /><path d="M420 366c-10 18 12 24 2 44" fill="none" stroke="#f7bd2c" strokeWidth="5" strokeLinecap="round" /></g></g>
    </g>
    <path d="M0 720c240-70 500-10 760-20s460-60 680 0v60H0z" fill="var(--hill4)" />
  </svg>
));
