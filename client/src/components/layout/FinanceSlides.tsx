import { FC } from 'react';

// Five finance illustrations drawn as inline SVG so they work offline and
// stay sharp at any size. Each slide fills its frame (slice) and is tinted
// to sit behind the dark auth panel.
const frame = { viewBox: '0 0 520 800', preserveAspectRatio: 'xMidYMid slice', className: 'w-full h-full' } as const;

const grid = (
  <g stroke="#ffffff" strokeOpacity="0.07">
    {[160, 260, 360, 460, 560, 660].map((y) => (
      <line key={y} x1="0" x2="520" y1={y} y2={y} />
    ))}
  </g>
);

const bg = (id: string, a: string, b: string) => (
  <>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={a} />
        <stop offset="1" stopColor={b} />
      </linearGradient>
    </defs>
    <rect width="520" height="800" fill={`url(#${id})`} />
  </>
);

// 1. Candlestick market chart
const Candles = () => (
  <svg {...frame} aria-hidden="true">
    {bg('g1', '#0b2a3a', '#06151f')}
    {grid}
    {[
      [40, 520, 430, 560, 'u'], [90, 470, 400, 520, 'd'], [140, 450, 360, 500, 'u'],
      [190, 400, 330, 450, 'u'], [240, 420, 340, 470, 'd'], [290, 340, 270, 390, 'u'],
      [340, 300, 220, 350, 'u'], [390, 320, 240, 370, 'd'], [440, 240, 160, 290, 'u'],
    ].map(([x, top, wickTop, bottom, dir]) => {
      const up = dir === 'u';
      const c = up ? '#34d399' : '#f87171';
      return (
        <g key={x as number}>
          <line x1={(x as number) + 14} x2={(x as number) + 14} y1={wickTop as number} y2={(bottom as number) + 30} stroke={c} strokeWidth="2" />
          <rect x={x as number} y={top as number} width="28" height={(bottom as number) - (top as number)} rx="3" fill={c} fillOpacity="0.85" />
        </g>
      );
    })}
    <polyline points="54,540 104,490 154,470 204,420 254,430 304,350 354,310 404,330 454,250" fill="none" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// 2. Stacked coins
const Coins = () => (
  <svg {...frame} aria-hidden="true">
    {bg('g2', '#2a1f08', '#120d03')}
    {grid}
    {[
      [120, 640, 4], [230, 640, 7], [340, 640, 5], [175, 640, 2], [285, 640, 3],
    ].map(([x, y, n], i) => (
      <g key={i} transform={`translate(${(x as number) + 20} 0)`}>
        {Array.from({ length: n as number }).map((_, k) => (
          <g key={k}>
            <ellipse cx="60" cy={(y as number) - k * 26 + 12} rx="58" ry="20" fill="#92661a" />
            <ellipse cx="60" cy={(y as number) - k * 26} rx="58" ry="20" fill="#fbbf24" stroke="#fde68a" strokeOpacity="0.6" />
            <ellipse cx="60" cy={(y as number) - k * 26} rx="38" ry="12" fill="none" stroke="#b45309" strokeOpacity="0.5" />
          </g>
        ))}
      </g>
    ))}
    <text x="260" y="150" textAnchor="middle" fontSize="120" fontWeight="700" fill="#fbbf24" fillOpacity="0.18">TSh</text>
  </svg>
);

// 3. Growth bars with trend arrow
const Growth = () => (
  <svg {...frame} aria-hidden="true">
    {bg('g3', '#06281f', '#03120e')}
    {grid}
    {[120, 190, 170, 280, 340, 430, 520].map((h, i) => (
      <rect key={i} x={36 + i * 66} y={700 - h} width="44" height={h} rx="5" fill="#10b981" fillOpacity={0.25 + i * 0.1} />
    ))}
    <polyline points="58,540 124,470 190,500 256,380 322,320 388,230 454,150" fill="none" stroke="#6ee7b7" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    <polygon points="454,120 486,170 430,168" fill="#6ee7b7" transform="rotate(20 454 150)" />
  </svg>
);

// 4. Pie / allocation chart
const Allocation = () => {
  const slices = [
    { d: 'M260 330 L260 150 A180 180 0 0 1 430 390 Z', c: '#38bdf8' },
    { d: 'M260 330 L430 390 A180 180 0 0 1 150 470 Z', c: '#a78bfa' },
    { d: 'M260 330 L150 470 A180 180 0 0 1 260 150 Z', c: '#34d399' },
  ];
  return (
    <svg {...frame} aria-hidden="true">
      {bg('g4', '#13183a', '#090b1e')}
      {grid}
      {slices.map((s, i) => (
        <path key={i} d={s.d} fill={s.c} fillOpacity="0.85" stroke="#0b1020" strokeWidth="4" />
      ))}
      <circle cx="260" cy="330" r="70" fill="#0b1020" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="90" y={580 + i * 44} width="14" height="14" rx="3" fill={slices[i].c} />
          <rect x="120" y={582 + i * 44} width={260 - i * 50} height="10" rx="5" fill="#ffffff" fillOpacity="0.2" />
        </g>
      ))}
    </svg>
  );
};

// 5. Ledger / invoice sheet with a bank facade
const Ledger = () => (
  <svg {...frame} aria-hidden="true">
    {bg('g5', '#1f1230', '#0d0716')}
    {grid}
    <polygon points="260,110 430,200 90,200" fill="#c4b5fd" fillOpacity="0.8" />
    <rect x="90" y="206" width="340" height="16" fill="#c4b5fd" fillOpacity="0.8" />
    {[120, 190, 260, 330, 400].map((x) => (
      <rect key={x} x={x - 14} y="236" width="28" height="140" rx="4" fill="#ddd6fe" fillOpacity="0.55" />
    ))}
    <rect x="80" y="384" width="360" height="22" fill="#c4b5fd" fillOpacity="0.8" />
    <rect x="110" y="470" width="300" height="250" rx="10" fill="#ffffff" fillOpacity="0.08" stroke="#ffffff" strokeOpacity="0.25" />
    {[0, 1, 2, 3, 4].map((i) => (
      <g key={i}>
        <rect x="132" y={500 + i * 40} width="120" height="8" rx="4" fill="#ffffff" fillOpacity="0.3" />
        <rect x="330" y={500 + i * 40} width="60" height="8" rx="4" fill={i % 2 ? '#f87171' : '#34d399'} fillOpacity="0.8" />
      </g>
    ))}
  </svg>
);

export const SLIDES: FC[] = [Candles, Coins, Growth, Allocation, Ledger];
