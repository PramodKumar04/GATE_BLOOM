import { memo, useEffect, useMemo, useState } from 'react';

/**
 * A layered SVG riverbank: a girl studying on a bench under blossom trees.
 * All motion is CSS (transform/opacity only) so it stays light on the GPU,
 * and it is disabled automatically under reduced-motion.
 */
function blossomCluster(cx: number, cy: number, spread: number, count: number, seed: number) {
  const out: { x: number; y: number; r: number; c: string }[] = [];
  const colors = ['#f9cfdc', '#f4b3c8', '#fbe0e8', '#eea2bb', '#f7c2d3', '#fde9ef'];
  let s = seed;
  const rand = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * spread;
    out.push({ x: cx + Math.cos(a) * d * 1.25, y: cy + Math.sin(a) * d * 0.8, r: 26 + rand() * 46, c: colors[Math.floor(rand() * colors.length)] });
  }
  return out;
}

function Tree({ x, base, height, spread, seed, scale = 1 }: { x: number; base: number; height: number; spread: number; seed: number; scale?: number }) {
  const top = base - height;
  const blobs = useMemo(() => blossomCluster(x, top, spread, 34, seed), [x, top, spread, seed]);
  const dots = useMemo(() => blossomCluster(x, top, spread * 1.05, 40, seed + 7), [x, top, spread, seed]);
  return (
    <g className="anim-sway" style={{ transformOrigin: 'bottom center', animationDelay: `${seed % 5}s` }}>
      <path
        d={`M${x - 26 * scale} ${base} C${x - 18 * scale} ${base - height * 0.4}, ${x - 30 * scale} ${base - height * 0.7}, ${x - 6} ${top + 40}
            L${x + 8} ${top + 40} C${x + 22 * scale} ${base - height * 0.65}, ${x + 14 * scale} ${base - height * 0.35}, ${x + 30 * scale} ${base} Z`}
        fill="#8a6a63"
      />
      <path d={`M${x - 4} ${top + 120} Q${x - 90 * scale} ${top + 60} ${x - 150 * scale} ${top + 20}`} stroke="#8a6a63" strokeWidth={12 * scale} fill="none" strokeLinecap="round" />
      <path d={`M${x + 6} ${top + 150} Q${x + 90 * scale} ${top + 90} ${x + 160 * scale} ${top + 50}`} stroke="#8a6a63" strokeWidth={11 * scale} fill="none" strokeLinecap="round" />
      <g className="anim-bloom">
        {blobs.map((b, i) => (
          <circle key={i} cx={b.x} cy={b.y} r={b.r * scale} fill={b.c} opacity={0.92} />
        ))}
        {dots.map((b, i) => (
          <circle key={`d${i}`} cx={b.x} cy={b.y} r={4 + (i % 4)} fill={i % 3 ? '#fff4f7' : '#e98aab'} opacity={0.85} />
        ))}
      </g>
    </g>
  );
}

function Girl() {
  return (
    <g>
      {/* bench back */}
      <rect x="800" y="628" width="320" height="14" rx="7" fill="#b08672" />
      <rect x="800" y="652" width="320" height="14" rx="7" fill="#a97d69" />
      <rect x="818" y="628" width="10" height="160" rx="4" fill="#94695a" />
      <rect x="1092" y="628" width="10" height="160" rx="4" fill="#94695a" />

      <g className="anim-breathe">
        {/* hair back */}
        <path d="M908 520 C890 580 896 640 912 668 L988 668 C1004 640 1010 580 992 520 Z" fill="#4b3237" />
        {/* torso / sweater */}
        <path d="M904 596 C904 584 920 576 950 576 C980 576 996 584 996 596 L1004 704 L896 704 Z" fill="#cdbbe9" />
        <path d="M930 578 Q950 592 970 578" stroke="#b9a5dc" strokeWidth="4" fill="none" />
        {/* neck */}
        <rect x="940" y="560" width="20" height="22" rx="8" fill="#f2cdbb" />
        {/* head */}
        <circle cx="950" cy="530" r="38" fill="#f7d8c8" />
        {/* hair front + bun */}
        <path d="M912 528 C910 492 934 482 952 482 C976 482 992 498 990 528 C982 508 966 500 950 504 C936 506 920 514 912 528 Z" fill="#4b3237" />
        <circle cx="952" cy="478" r="19" fill="#4b3237" />
        <path d="M936 470 Q952 458 968 470" stroke="#f2a7c0" strokeWidth="5" fill="none" strokeLinecap="round" />
        {/* face looking down at notebook */}
        <path d="M930 538 Q936 543 942 538" stroke="#4b3237" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M958 538 Q964 543 970 538" stroke="#4b3237" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <ellipse cx="928" cy="550" rx="7" ry="4" fill="#f4a9bd" opacity="0.6" />
        <ellipse cx="972" cy="550" rx="7" ry="4" fill="#f4a9bd" opacity="0.6" />
        <path d="M945 556 Q950 559 955 556" stroke="#c97b84" strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>

      {/* lap + legs */}
      <path d="M892 696 L1008 696 L1014 722 L886 722 Z" fill="#8f9cc6" />
      <rect x="908" y="718" width="30" height="66" rx="12" fill="#8f9cc6" />
      <rect x="962" y="718" width="30" height="66" rx="12" fill="#8f9cc6" />
      <ellipse cx="920" cy="790" rx="20" ry="9" fill="#f6eef0" />
      <ellipse cx="980" cy="790" rx="20" ry="9" fill="#f6eef0" />

      {/* seat */}
      <rect x="790" y="716" width="340" height="16" rx="8" fill="#b88d78" />
      <rect x="812" y="730" width="12" height="62" rx="4" fill="#94695a" />
      <rect x="1096" y="730" width="12" height="62" rx="4" fill="#94695a" />

      {/* open notebook on lap */}
      <g>
        <path d="M896 676 L950 686 L950 712 L894 702 Z" fill="#fffaf6" stroke="#ecd9df" strokeWidth="1.5" />
        <path className="anim-pageflip" d="M950 686 L1006 676 L1008 702 L950 712 Z" fill="#fff" stroke="#ecd9df" strokeWidth="1.5" />
        {[0, 1, 2, 3].map((i) => (
          <g key={i} stroke="#f2b7c9" strokeWidth="1.2">
            <line x1={904} y1={685 + i * 5} x2={942} y2={692 + i * 5} />
            <line x1={958} y1={692 + i * 5} x2={998} y2={685 + i * 5} />
          </g>
        ))}
        <line x1="950" y1="686" x2="950" y2="712" stroke="#e5c5cf" strokeWidth="2" />
      </g>
      {/* arms + hands */}
      <path d="M906 604 C890 640 892 672 906 690" stroke="#cdbbe9" strokeWidth="20" fill="none" strokeLinecap="round" />
      <path d="M994 604 C1010 640 1006 668 988 684" stroke="#cdbbe9" strokeWidth="20" fill="none" strokeLinecap="round" />
      <circle cx="908" cy="694" r="9" fill="#f7d8c8" />
      <circle cx="984" cy="686" r="9" fill="#f7d8c8" />
      <line x1="984" y1="688" x2="972" y2="670" stroke="#d46a91" strokeWidth="3.5" strokeLinecap="round" />

      {/* books + tea on the bench */}
      <rect x="1030" y="700" width="78" height="16" rx="3" fill="#f2a7c0" />
      <rect x="1036" y="686" width="68" height="15" rx="3" fill="#b3a0e6" />
      <rect x="1028" y="672" width="74" height="15" rx="3" fill="#a8cdb0" />
      <text x="1065" y="683" fontSize="9" fontFamily="Inter, sans-serif" fontWeight="700" fill="#ffffff" textAnchor="middle" letterSpacing="1">GATE</text>
      <rect x="832" y="690" width="24" height="26" rx="5" fill="#fff6f0" stroke="#ecd0d8" />
      <path d="M856 698 q10 2 0 12" stroke="#ecd0d8" strokeWidth="3" fill="none" />
      <path d="M838 684 q4 -8 0 -14 M848 684 q4 -8 0 -14" stroke="#ffffff" strokeWidth="2" fill="none" opacity="0.8" className="anim-shimmer" />
    </g>
  );
}

function DreamCampus() {
  // A soft, glowing campus gate on the far hills — the future she is walking toward.
  return (
    <g opacity="0.9" transform="translate(690 0)">
      <circle cx="560" cy="430" r="140" fill="url(#dreamGlow)" className="anim-rays" />
      <g fill="#d9b9d8">
        <rect x="470" y="430" width="180" height="90" />
        <rect x="455" y="420" width="210" height="14" rx="3" />
        <path d="M520 520 L520 470 Q560 440 600 470 L600 520 Z" fill="#f6e4ef" />
        <rect x="480" y="380" width="22" height="50" />
        <rect x="618" y="380" width="22" height="50" />
        <path d="M476 380 L491 360 L506 380 Z" />
        <path d="M614 380 L629 360 L644 380 Z" />
        <rect x="545" y="372" width="30" height="50" />
        <path d="M540 372 L560 344 L580 372 Z" />
        {[485, 505, 615, 635].map((x) => <rect key={x} x={x - 6} y={450} width="10" height="18" rx="5" fill="#f6e4ef" />)}
      </g>
    </g>
  );
}

function RiverSceneBase({ dream = false, hour }: { dream?: boolean; hour?: number }) {
  const h = hour ?? new Date().getHours();
  const tint = h >= 19 || h < 5 ? 'night' : h >= 16 ? 'evening' : 'day';
  const [portrait, setPortrait] = useState(() => typeof window !== "undefined" && window.innerWidth < window.innerHeight);
  useEffect(() => {
    const on = () => setPortrait(window.innerWidth < window.innerHeight);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg viewBox={portrait ? "150 0 1600 900" : "0 0 1600 900"} preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={tint === 'night' ? '#d9cdec' : '#f3e2f1'} />
            <stop offset="0.55" stopColor={tint === 'night' ? '#efd3e3' : '#fde3ea'} />
            <stop offset="1" stopColor={tint === 'evening' ? '#fcd9cc' : '#fdebe2'} />
          </linearGradient>
          <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fffaf0" stopOpacity="1" />
            <stop offset="0.35" stopColor="#fff0e2" stopOpacity="0.7" />
            <stop offset="1" stopColor="#ffe6ea" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="dreamGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fff7e8" stopOpacity="0.95" />
            <stop offset="1" stopColor="#fbe1ee" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="river" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e9def4" />
            <stop offset="0.5" stopColor="#f2d9e8" />
            <stop offset="1" stopColor="#d9e3f2" />
          </linearGradient>
          <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e4eed8" />
            <stop offset="1" stopColor="#f5eadf" />
          </linearGradient>
          <linearGradient id="ray" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect width="1600" height="900" fill="url(#sky)" />
        {tint === 'night' && (
          <g fill="#fff" className="anim-shimmer">
            {[[120, 80], [340, 140], [520, 60], [760, 120], [980, 70], [1320, 110], [1480, 60], [660, 200], [220, 220]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={i % 3 ? 1.6 : 2.4} />
            ))}
          </g>
        )}
        <circle cx="1180" cy="230" r="280" fill="url(#sun)" />
        <circle cx="1180" cy="230" r="58" fill={tint === 'night' ? '#fdf6fb' : '#fff6ea'} opacity="0.9" />

        <g className="anim-drift" fill="#ffffff" opacity="0.75">
          <ellipse cx="300" cy="150" rx="120" ry="28" />
          <ellipse cx="360" cy="132" rx="70" ry="30" />
          <ellipse cx="900" cy="100" rx="140" ry="24" />
          <ellipse cx="960" cy="86" rx="60" ry="24" />
        </g>
        <g className="anim-drift-slow" fill="#ffffff" opacity="0.55">
          <ellipse cx="1400" cy="320" rx="130" ry="22" />
          <ellipse cx="620" cy="250" rx="100" ry="18" />
        </g>

        {/* far hills */}
        <path d="M0 470 C180 400 340 430 480 410 C640 386 760 440 900 420 C1060 396 1220 430 1380 404 C1480 390 1560 410 1600 420 L1600 600 L0 600 Z" fill="#ecd6e7" />
        <path d="M0 520 C200 470 360 500 540 480 C720 460 860 510 1040 490 C1220 470 1400 500 1600 476 L1600 600 L0 600 Z" fill="#e3d2e4" />
        {dream && <DreamCampus />}

        {/* light rays */}
        <g className="anim-rays">
          <polygon points="1120,180 1180,180 900,900 700,900" fill="url(#ray)" opacity="0.35" />
          <polygon points="1200,180 1240,180 1240,900 1080,900" fill="url(#ray)" opacity="0.25" />
          <polygon points="1060,200 1100,200 560,900 440,900" fill="url(#ray)" opacity="0.18" />
        </g>

        {/* far bank with tiny blossom trees */}
        <path d="M0 560 C300 540 600 556 900 546 C1200 536 1400 552 1600 544 L1600 590 L0 590 Z" fill="#d3e2c8" />
        {[120, 260, 430, 690, 1260, 1390, 1530].map((x, i) => (
          <g key={x}>
            <rect x={x - 3} y={528} width="6" height="26" fill="#9c7f78" />
            <circle cx={x} cy={520} r={18 + (i % 3) * 5} fill={i % 2 ? '#f4c1d2' : '#f9d6e1'} />
          </g>
        ))}

        {/* river */}
        <rect x="0" y="584" width="1600" height="150" fill="url(#river)" />
        <ellipse cx="1180" cy="620" rx="160" ry="10" fill="#fff8f0" className="anim-shimmer" />
        <ellipse cx="1180" cy="648" rx="90" ry="6" fill="#fff8f0" className="anim-shimmer" style={{ animationDelay: '1.2s' }} />
        <g className="anim-flow" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.6">
          {Array.from({ length: 10 }, (_, i) => -200 + i * 200).map((x) => (
            <g key={x}>
              <line x1={x + 20} y1="606" x2={x + 80} y2="606" />
              <line x1={x + 120} y1="640" x2={x + 170} y2="640" />
              <line x1={x + 60} y1="680" x2={x + 140} y2="680" />
            </g>
          ))}
        </g>
        <g className="anim-flow-slow">
          {Array.from({ length: 10 }, (_, i) => -200 + i * 200).map((x, i) => (
            <ellipse key={x} cx={x + 90} cy={620 + (i % 3) * 30} rx="6" ry="3.5" fill="#f4a9c0" opacity="0.8" />
          ))}
          {Array.from({ length: 10 }, (_, i) => -200 + i * 200).map((x) => (
            <line key={`l${x}`} x1={x} y1="710" x2={x + 60} y2="710" stroke="#ffffff" strokeWidth="2" opacity="0.5" strokeLinecap="round" />
          ))}
        </g>

        {/* near bank */}
        <path d="M0 724 C260 708 520 730 800 716 C1080 702 1340 726 1600 712 L1600 900 L0 900 Z" fill="url(#ground)" />
        {[[80, 760], [210, 820], [380, 780], [640, 850], [1240, 800], [1380, 850], [1500, 770], [720, 770]].map(([x, y], i) => (
          <g key={i}>
            <path d={`M${x} ${y} q-4 -16 -10 -22 M${x} ${y} q2 -18 0 -26 M${x} ${y} q6 -14 12 -20`} stroke="#a9c79f" strokeWidth="3" fill="none" strokeLinecap="round" />
            <circle cx={x + 14} cy={y - 4} r="4" fill={i % 2 ? '#f7b9cc' : '#fff1f5'} />
          </g>
        ))}
        <ellipse cx="960" cy="800" rx="230" ry="18" fill="#c9b5a9" opacity="0.25" />

        <Tree x={250} base={780} height={520} spread={170} seed={11} />
        <Tree x={1490} base={760} height={470} spread={150} seed={29} scale={0.9} />

        <Girl />
      </svg>
      {tint !== 'day' && (
        <div className={`pointer-events-none absolute inset-0 ${tint === 'night' ? 'bg-lavender-200/20' : 'bg-peach-200/15'}`} />
      )}
    </div>
  );
}

export const RiverScene = memo(RiverSceneBase);
