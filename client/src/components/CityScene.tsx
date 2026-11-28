import { memo, useEffect, useMemo, useState } from 'react';

/**
 * Night-city rooftop: a boy studying on a laptop above a dark skyline,
 * with a moon, a sweeping searchlight and flickering windows.
 * 'dark' and 'light' palettes match the noir and mono themes.
 * Motion is CSS-only (transform/opacity) and disabled under reduced-motion.
 */
type Mode = 'dark' | 'light';

const PALETTE = {
  dark: {
    sky: ['#06070a', '#0e1118', '#1a1e28'], moon: '#ecebe4', moonGlow: '#c9d3e6', star: '#ffffff', cloud: '#1c2029',
    far: '#151922', mid: '#0d1016', windowOn: '#e8dfc4', beam: '#dfe7f5', beamOp: 0.16,
    roof: '#0a0b0e', parapet: '#15171d', parapetTop: '#23262e', tank: '#121419', tankLine: '#1e2128',
    skin: '#e0bc9f', skinShade: '#c9a286', hair: '#111113', hoodie: '#2a2e36', hoodieShade: '#1f2228', strings: '#d9dbe0',
    jeans: '#252b37', shoe: '#e7e8ea', laptop: '#3a3e47', laptopEdge: '#9aa1ad', screenGlow: '#cfe0ff', campus: '#2b303b', campusGlow: '#e8e2cc',
    mug: '#d9dbe0', bag: '#1c1f25',
  },
  light: {
    sky: ['#f6f6f7', '#ececee', '#dfe0e3'], moon: '#ffffff', moonGlow: '#ffffff', star: '#ffffff', cloud: '#ffffff',
    far: '#cdd0d5', mid: '#a7abb3', windowOn: '#f7f7f8', beam: '#ffffff', beamOp: 0.35,
    roof: '#8e9199', parapet: '#7b7e86', parapetTop: '#9c9fa7', tank: '#70737b', tankLine: '#80838b',
    skin: '#e8c8ae', skinShade: '#d2ad92', hair: '#1c1c1f', hoodie: '#2b2d33', hoodieShade: '#202227', strings: '#f2f2f3',
    jeans: '#3a404c', shoe: '#ffffff', laptop: '#4a4d55', laptopEdge: '#c4c8cf', screenGlow: '#ffffff', campus: '#bfc2c8', campusGlow: '#ffffff',
    mug: '#ffffff', bag: '#3b3e45',
  },
};

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

interface Building { x: number; w: number; h: number; top: 'flat' | 'spire' | 'step'; windows: { x: number; y: number; f: boolean }[] }

function makeSkyline(seed: number, base: number, minH: number, maxH: number, minW: number, maxW: number, windows: boolean): Building[] {
  const r = rng(seed);
  const out: Building[] = [];
  for (let x = -40; x < 1660;) {
    const w = minW + r() * (maxW - minW);
    const h = minH + r() * (maxH - minH);
    const kind = r();
    const b: Building = { x, w, h, top: kind > 0.85 ? 'spire' : kind > 0.7 ? 'step' : 'flat', windows: [] };
    if (windows) {
      for (let wx = x + 10; wx < x + w - 12; wx += 18) {
        for (let wy = base - h + 18; wy < base - 14; wy += 26) {
          if (r() < 0.22) b.windows.push({ x: wx, y: wy, f: r() < 0.08 });
        }
      }
    }
    out.push(b);
    x += w + r() * 6;
  }
  return out;
}

function Skyline({ buildings, base, fill, windowFill }: { buildings: Building[]; base: number; fill: string; windowFill?: string }) {
  return (
    <g>
      {buildings.map((b, i) => (
        <g key={i}>
          <rect x={b.x} y={base - b.h} width={b.w} height={b.h + 4} fill={fill} />
          {b.top === 'spire' && <path d={`M${b.x + b.w / 2 - 4} ${base - b.h} L${b.x + b.w / 2} ${base - b.h - 46} L${b.x + b.w / 2 + 4} ${base - b.h} Z`} fill={fill} />}
          {b.top === 'step' && <rect x={b.x + b.w * 0.2} y={base - b.h - 24} width={b.w * 0.6} height={26} fill={fill} />}
          {windowFill && b.windows.map((w, k) => (
            <rect key={k} x={w.x} y={w.y} width={7} height={10} rx={1} fill={windowFill} opacity={0.85} className={w.f ? 'anim-flicker' : undefined} style={w.f ? { animationDelay: `${(k % 7) * 0.9}s` } : undefined} />
          ))}
        </g>
      ))}
    </g>
  );
}

function Boy({ c }: { c: (typeof PALETTE)['dark'] }) {
  return (
    <g>
      <g className="anim-breathe">
        {/* hood behind the shoulders */}
        <path d="M912 588 C914 560 986 560 988 588 L980 600 L920 600 Z" fill={c.hoodieShade} />
        {/* torso / hoodie */}
        <path d="M898 606 C898 590 916 582 950 582 C984 582 1002 590 1002 606 L1010 712 L890 712 Z" fill={c.hoodie} />
        {/* arms reaching to the keyboard */}
        <path d="M904 610 C884 646 886 680 914 700" stroke={c.hoodie} strokeWidth="22" fill="none" strokeLinecap="round" />
        <path d="M996 610 C1016 646 1014 680 986 700" stroke={c.hoodie} strokeWidth="22" fill="none" strokeLinecap="round" />
        {/* neck + head */}
        <rect x="940" y="556" width="20" height="30" rx="8" fill={c.skinShade} />
        <circle cx="913" cy="534" r="7" fill={c.skinShade} />
        <circle cx="987" cy="534" r="7" fill={c.skinShade} />
        <circle cx="950" cy="530" r="37" fill={c.skin} />
        {/* short, slightly messy hair */}
        <path d="M913 526 C908 490 932 476 954 478 C980 478 996 494 989 528 C984 512 976 506 968 506 L962 514 L954 504 L944 514 L936 504 L926 516 C920 514 916 518 913 526 Z" fill={c.hair} />
        {/* eyes looking down at the screen */}
        <path d="M932 538 Q937 542 943 538" stroke={c.hair} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M957 538 Q963 542 968 538" stroke={c.hair} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M930 530 L944 528 M956 528 L970 530" stroke={c.hair} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M945 556 Q950 558 955 556" stroke={c.skinShade} strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>

      {/* lower legs hanging over the ledge + sneakers */}
      <rect x="912" y="722" width="30" height="70" rx="12" fill={c.jeans} />
      <rect x="958" y="722" width="30" height="70" rx="12" fill={c.jeans} />
      <path d="M904 790 h44 a8 8 0 0 1 0 14 h-44 z" fill={c.shoe} />
      <path d="M952 790 h44 a8 8 0 0 1 0 14 h-44 z" fill={c.shoe} />

      {/* laptop: open lid facing him, so we see the back of it */}
      <path d="M886 704 L1014 704 L1006 722 L894 722 Z" fill={c.laptop} />
      <path d="M902 626 L998 626 L1002 706 L898 706 Z" fill={c.laptop} stroke={c.laptopEdge} strokeWidth="1.5" />
      <circle cx="950" cy="664" r="9" fill="none" stroke={c.laptopEdge} strokeWidth="1.5" opacity="0.7" />
      <text x="950" y="694" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="8" fontWeight="700" letterSpacing="1.5" fill={c.laptopEdge} opacity="0.8">GATE 2027</text>
      {/* glow spilling over the lid edges */}
      <path d="M902 626 L998 626" stroke={c.screenGlow} strokeWidth="3" opacity="0.6" className="anim-screen" />
      {/* hands on the keyboard edge */}
      <circle cx="914" cy="704" r="8" fill={c.skin} />
      <circle cx="986" cy="704" r="8" fill={c.skin} />
    </g>
  );
}

function DreamCampus({ c }: { c: (typeof PALETTE)['dark'] }) {
  // A glowing campus on the far skyline — the future he is working toward.
  return (
    <g transform="translate(1180 82)">
      <circle cx="80" cy="520" r="150" fill="url(#campusGlow)" className="anim-rays" />
      <g fill={c.campus}>
        <rect x="-10" y="520" width="180" height="100" />
        <rect x="-22" y="510" width="204" height="14" rx="3" />
        <rect x="64" y="440" width="32" height="80" />
        <path d="M58 440 L80 404 L102 440 Z" />
        <circle cx="80" cy="462" r="9" fill={c.campusGlow} opacity="0.9" />
        <path d="M44 620 L44 572 Q80 540 116 572 L116 620 Z" fill={c.campusGlow} opacity="0.85" />
        {[4, 24, 136, 156].map((x) => <rect key={x} x={x} y={540} width="10" height="16" rx="5" fill={c.campusGlow} opacity="0.85" />)}
      </g>
    </g>
  );
}

function CitySceneBase({ mode = 'dark', dream = false }: { mode?: Mode; dream?: boolean }) {
  const c = PALETTE[mode];
  const far = useMemo(() => makeSkyline(7, 640, 110, 260, 50, 120, false), []);
  const mid = useMemo(() => makeSkyline(31, 700, 180, 400, 80, 170, true), []);
  const stars = useMemo(() => { const r = rng(91); return Array.from({ length: 60 }, () => ({ x: r() * 1600, y: r() * 360, s: 0.8 + r() * 1.6, d: r() * 3 })); }, []);
  const [portrait, setPortrait] = useState(() => typeof window !== 'undefined' && window.innerWidth < window.innerHeight);
  useEffect(() => {
    const on = () => setPortrait(window.innerWidth < window.innerHeight);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg viewBox={portrait ? '150 0 1600 900' : '0 0 1600 900'} preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <defs>
          <linearGradient id="citySky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={c.sky[0]} /><stop offset="0.6" stopColor={c.sky[1]} /><stop offset="1" stopColor={c.sky[2]} />
          </linearGradient>
          <radialGradient id="moonGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={c.moonGlow} stopOpacity="0.55" /><stop offset="1" stopColor={c.moonGlow} stopOpacity="0" />
          </radialGradient>
          <linearGradient id="beam" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor={c.beam} stopOpacity={c.beamOp} /><stop offset="1" stopColor={c.beam} stopOpacity="0" />
          </linearGradient>
          <radialGradient id="campusGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={c.campusGlow} stopOpacity="0.5" /><stop offset="1" stopColor={c.campusGlow} stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="1600" height="900" fill="url(#citySky)" />
        {mode === 'dark' && stars.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.s} fill={c.star} className={i % 4 === 0 ? 'anim-twinkle' : undefined} style={{ animationDelay: `${s.d}s` }} opacity={0.6} />
        ))}
        <circle cx="1180" cy="200" r="230" fill="url(#moonGlow)" />
        <circle cx="1180" cy="200" r="62" fill={c.moon} />
        {mode === 'dark' && <><circle cx="1160" cy="186" r="10" fill="#d6d4cc" opacity="0.6" /><circle cx="1200" cy="214" r="7" fill="#d6d4cc" opacity="0.5" /></>}

        <g className="anim-drift" fill={c.cloud} opacity={mode === 'dark' ? 0.9 : 0.8}>
          <ellipse cx="320" cy="170" rx="160" ry="22" /><ellipse cx="380" cy="152" rx="80" ry="26" />
          <ellipse cx="700" cy="330" rx="150" ry="18" />
        </g>

        {/* searchlight sweeping the sky from behind the skyline */}
        <g className="anim-sweep" style={{ transformOrigin: '430px 660px' }}>
          <polygon points="420,660 440,660 560,0 300,0" fill="url(#beam)" />
        </g>

        <Skyline buildings={far} base={640} fill={c.far} />
        <Skyline buildings={mid} base={700} fill={c.mid} windowFill={c.windowOn} />
        {dream && <DreamCampus c={c} />}

        {/* rooftop */}
        <rect x="0" y="712" width="1600" height="188" fill={c.roof} />
        {/* water tank */}
        <g>
          <rect x="140" y="560" width="120" height="120" rx="8" fill={c.tank} />
          <path d="M134 560 L200 524 L266 560 Z" fill={c.tank} />
          {[0, 1, 2, 3].map((i) => <line key={i} x1="140" x2="260" y1={588 + i * 24} y2={588 + i * 24} stroke={c.tankLine} strokeWidth="3" />)}
          <rect x="152" y="680" width="10" height="40" fill={c.tank} /><rect x="238" y="680" width="10" height="40" fill={c.tank} />
        </g>
        {/* antenna with a blinking light */}
        <g>
          <line x1="1460" y1="712" x2="1460" y2="520" stroke={c.tank} strokeWidth="5" />
          <line x1="1440" y1="560" x2="1480" y2="560" stroke={c.tank} strokeWidth="3" />
          <line x1="1446" y1="600" x2="1474" y2="600" stroke={c.tank} strokeWidth="3" />
          <circle cx="1460" cy="516" r="5" fill="#ff5252" className="anim-blink" />
        </g>
        {/* vent box */}
        <rect x="1250" y="660" width="110" height="56" rx="4" fill={c.tank} />
        {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={1262 + i * 20} x2={1262 + i * 20} y1="670" y2="706" stroke={c.tankLine} strokeWidth="3" />)}

        {/* ledge he sits on */}
        <rect x="0" y="712" width="1600" height="14" fill={c.parapetTop} />
        <rect x="0" y="726" width="1600" height="70" fill={c.parapet} />

        {/* mug and backpack on the ledge */}
        <rect x="846" y="688" width="24" height="26" rx="5" fill={c.mug} />
        <path d="M870 696 q10 2 0 12" stroke={c.mug} strokeWidth="3" fill="none" />
        <path d="M852 682 q4 -8 0 -14 M862 682 q4 -8 0 -14" stroke={c.mug} strokeWidth="2" fill="none" opacity="0.6" className="anim-shimmer" />
        <path d="M1036 714 L1040 668 Q1062 650 1084 668 L1088 714 Z" fill={c.bag} />
        <rect x="1046" y="684" width="32" height="18" rx="4" fill={c.hoodieShade} />

        <Boy c={c} />
      </svg>
    </div>
  );
}

export const CityScene = memo(CitySceneBase);
