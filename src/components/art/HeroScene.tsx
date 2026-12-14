"use client";

import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect } from "react";
import { mulberry32 } from "@/lib/random";
import { Fireflies, Petals, Stars } from "./Atmosphere";
import { Blossoms, cloudPath, Conifers, FlowerBush, Pagoda, qPoint } from "./scene-parts";
import { useUid } from "./useUid";

/**
 * The NAKULA hero landscape: an original layered illustration of a hillside
 * shrine, a torii gate, an arched bridge and a moonlit valley. Each layer is
 * its own composited element so pointer and scroll parallax stay smooth.
 */

const VB = "0 0 1600 1000";

function Layer({
  depth,
  sx,
  sy,
  scroll,
  children,
  className = "",
}: {
  depth: number;
  sx: MotionValue<number>;
  sy: MotionValue<number>;
  scroll: MotionValue<number>;
  children: React.ReactNode;
  className?: string;
}) {
  const x = useTransform(sx, (v) => v * depth * -26);
  const y = useTransform([sy, scroll], ([a, s]: number[]) => a * depth * -12 + s * depth * 0.32);
  return (
    <motion.div className={`absolute inset-0 will-change-transform ${className}`} style={{ x, y }}>
      {children}
    </motion.div>
  );
}

function Svg({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox={VB} preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" overflow="visible">
      {children}
    </svg>
  );
}

function Sky({ u }: { u: string }) {
  return (
    <Svg>
      <defs>
        <linearGradient id={`${u}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#21113c" />
          <stop offset="0.24" stopColor="#47287a" />
          <stop offset="0.42" stopColor="#8a58a8" />
          <stop offset="0.55" stopColor="#d08ec0" />
          <stop offset="0.64" stopColor="#efb2cf" />
          <stop offset="0.74" stopColor="#c99ad3" />
          <stop offset="1" stopColor="#6f50a0" />
        </linearGradient>
        <radialGradient id={`${u}horizon`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffc4dd" stopOpacity="0.75" />
          <stop offset="0.5" stopColor="#f3a7cf" stopOpacity="0.28" />
          <stop offset="1" stopColor="#f3a7cf" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-200" y="-200" width="2000" height="1400" fill={`url(#${u}sky)`} />
      <ellipse cx="720" cy="430" rx="760" ry="270" fill={`url(#${u}horizon)`} />
    </Svg>
  );
}

function Moon({ u }: { u: string }) {
  return (
    <Svg>
      <defs>
        <radialGradient id={`${u}halo`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffe0ee" stopOpacity="0.7" />
          <stop offset="0.38" stopColor="#f4b4d6" stopOpacity="0.26" />
          <stop offset="1" stopColor="#f4b4d6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${u}moon`} cx="0.42" cy="0.38" r="0.7">
          <stop offset="0" stopColor="#fff8f5" />
          <stop offset="0.6" stopColor="#fcdce7" />
          <stop offset="1" stopColor="#f1bad5" />
        </radialGradient>
      </defs>
      <circle className="anim-glow" cx="700" cy="292" r="380" fill={`url(#${u}halo)`} />
      <circle cx="700" cy="292" r="118" fill={`url(#${u}moon)`} />
      <g fill="#eebfd6" opacity="0.4">
        <circle cx="664" cy="262" r="17" />
        <circle cx="736" cy="318" r="11" />
        <circle cx="690" cy="330" r="7" />
        <circle cx="748" cy="252" r="6" />
      </g>
      <g fill="#f8cfe0">
        <path d="M486 322C590 314 700 312 880 318C900 319 900 328 880 329C700 334 590 334 486 330C470 329 470 323 486 322Z" opacity="0.82" />
        <path d="M600 350C680 345 780 346 940 351C956 352 956 359 940 360C780 364 680 363 600 358C588 357 588 351 600 350Z" opacity="0.6" />
        <path d="M560 268C610 265 660 265 720 268C730 269 730 274 720 275C660 277 610 277 560 274C552 273 552 269 560 268Z" opacity="0.45" />
      </g>
    </Svg>
  );
}

function Clouds({ u }: { u: string }) {
  return (
    <Svg>
      <defs>
        <linearGradient id={`${u}cloud`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a983cf" />
          <stop offset="1" stopColor="#f2b6d2" />
        </linearGradient>
        <linearGradient id={`${u}cloud2`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8c68bf" />
          <stop offset="1" stopColor="#d79cc9" />
        </linearGradient>
      </defs>
      <g className="anim-mist" style={{ "--dur": "38s" } as React.CSSProperties}>
        <path d={cloudPath(1060, 236, [[70, 0.9], [110, 1.1], [150, 1.25], [120, 1], [100, 0.9], [140, 1.1], [90, 0.8]])} fill={`url(#${u}cloud2)`} opacity="0.85" />
        <path d={cloudPath(1130, 262, [[90, 1], [130, 1.3], [110, 1.1], [150, 1.2], [120, 0.9], [100, 0.8]])} fill={`url(#${u}cloud)`} />
        <path d={cloudPath(-80, 176, [[110, 0.9], [130, 1.15], [100, 1], [120, 0.9]])} fill={`url(#${u}cloud2)`} opacity="0.7" />
        <path d={cloudPath(-40, 204, [[90, 1], [120, 1.2], [90, 0.9]])} fill={`url(#${u}cloud)`} opacity="0.8" />
        <path d={cloudPath(960, 120, [[50, 0.8], [70, 1], [60, 0.8]])} fill={`url(#${u}cloud)`} opacity="0.45" />
      </g>
    </Svg>
  );
}

function FarMountains({ u }: { u: string }) {
  return (
    <Svg>
      <defs>
        <linearGradient id={`${u}far`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b48ad1" />
          <stop offset="0.6" stopColor="#d3a5d9" />
          <stop offset="1" stopColor="#e7b8dc" />
        </linearGradient>
        <linearGradient id={`${u}ray`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff0f7" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff0f7" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M-160 640L-160 470L-40 455L60 440L120 415L170 432L230 388L300 330L350 358L410 300L470 262L520 228L562 260L600 286L640 298L700 340L760 312L820 282L862 262L905 290L960 318L1020 338L1080 316L1140 296L1190 304L1240 328L1300 346L1380 356L1450 336L1540 318L1620 332L1760 350L1760 640Z"
        fill={`url(#${u}far)`}
      />
      <g fill="#f3d0ea" opacity="0.5">
        <path d="M520 228L562 260L600 286L566 284L538 258Z" />
        <path d="M862 262L820 282L760 312L800 308L842 284Z" />
        <path d="M300 330L350 358L410 300L380 340L340 352Z" opacity="0.6" />
        <path d="M1140 296L1190 304L1240 328L1196 318Z" opacity="0.6" />
      </g>
      <g opacity="0.85">
        <Pagoda x={224} base={398} width={30} tiers={4} tierH={12} fill="#a47ec6" roof="#9472bb" />
      </g>
      <g className="anim-glow" style={{ mixBlendMode: "screen" }} opacity="0.26">
        <path d="M760 250L1180 760L1060 760L700 300Z" fill={`url(#${u}ray)`} />
        <path d="M800 240L1440 700L1330 720L760 290Z" fill={`url(#${u}ray)`} opacity="0.7" />
        <path d="M660 260L520 760L420 760L620 300Z" fill={`url(#${u}ray)`} opacity="0.5" />
      </g>
    </Svg>
  );
}

function MidMountains({ u }: { u: string }) {
  return (
    <Svg>
      <defs>
        <linearGradient id={`${u}mid`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a56a6" />
          <stop offset="1" stopColor="#ad86c8" />
        </linearGradient>
        <radialGradient id={`${u}mist`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f7e1f4" stopOpacity="0.65" />
          <stop offset="1" stopColor="#f7e1f4" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path
        d="M-160 740L-160 540L-40 528L40 512L110 486L170 500L230 470L300 494L380 516L460 506L540 528L620 518L700 540L780 524L860 506L930 476L1000 446L1060 408L1120 362L1180 318L1240 284L1300 262L1350 250L1400 270L1450 300L1510 296L1580 318L1640 330L1760 345L1760 740Z"
        fill={`url(#${u}mid)`}
      />
      <path d="M1350 250L1300 262L1240 284L1180 318L1232 316L1290 288L1330 266Z" fill="#c7a1dc" opacity="0.55" />
      <path d="M1000 446L1060 408L1120 362L1090 410L1040 438Z" fill="#c7a1dc" opacity="0.35" />
      <Pagoda x={1342} base={256} width={78} tiers={3} tierH={24} fill="#5f4189" roof="#4b3277" glow="#ffcf8a" />
      <rect x="1296" y="254" width="92" height="12" fill="#563b80" />
      <g className="anim-mist" style={{ "--dur": "26s" } as React.CSSProperties}>
        <ellipse cx="420" cy="560" rx="620" ry="46" fill={`url(#${u}mist)`} />
        <ellipse cx="1180" cy="540" rx="560" ry="54" fill={`url(#${u}mist)`} />
      </g>
    </Svg>
  );
}

function NearForest({ u }: { u: string }) {
  const hill = (x: number) => {
    // Approximate ridge height for tree placement.
    if (x < 840) return 612 - (x / 840) * 16;
    return 600 + Math.sin((x - 840) / 160) * 8;
  };
  return (
    <Svg>
      <defs>
        <linearGradient id={`${u}near`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4c3379" />
          <stop offset="1" stopColor="#6a4f99" />
        </linearGradient>
        <linearGradient id={`${u}torii`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c0566a" />
          <stop offset="1" stopColor="#8c3550" />
        </linearGradient>
        <linearGradient id={`${u}fog`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9a2dc" stopOpacity="0" />
          <stop offset="1" stopColor="#c9a2dc" stopOpacity="0.75" />
        </linearGradient>
      </defs>
      <path
        d="M-160 780L-160 640C0 610 120 600 240 612C360 624 460 640 560 636C660 632 740 600 840 596C960 592 1060 610 1160 604C1260 598 1360 580 1460 590C1560 600 1640 612 1760 610L1760 780Z"
        fill={`url(#${u}near)`}
      />
      <Conifers seed={21} count={34} x0={860} x1={1720} baseAt={hill} minH={34} maxH={86} fill="#3f2a68" />
      <Conifers seed={22} count={14} x0={-120} x1={240} baseAt={hill} minH={30} maxH={70} fill="#3f2a68" />
      <Pagoda x={1548} base={604} width={46} tiers={4} tierH={22} fill="#4f3683" roof="#3e2a6c" glow="#ffc07a" />

      {/* Torii gate */}
      <g>
        <path d="M744 492L757 492L761 642L740 642Z" fill={`url(#${u}torii)`} />
        <path d="M823 492L836 492L840 642L819 642Z" fill={`url(#${u}torii)`} />
        <rect x="736" y="632" width="29" height="12" fill="#3a1830" />
        <rect x="815" y="632" width="29" height="12" fill="#3a1830" />
        <rect x="722" y="520" width="136" height="11" fill="#9c3d56" />
        <rect x="722" y="528" width="136" height="3" fill="#5e2238" />
        <rect x="785" y="495" width="10" height="26" fill="#7d2f47" />
        <path d="M708 494L872 494L867 484L713 484Z" fill="#a8445d" />
        <path d="M684 458Q720 470 790 470Q860 470 896 458L890 476Q858 484 790 484Q722 484 690 476Z" fill="#b04a62" />
        <path d="M680 456Q720 466 790 466Q860 466 900 456L899 462Q860 472 790 472Q720 472 681 462Z" fill="#3a1830" />
      </g>
      <rect x="-160" y="560" width="1920" height="220" fill={`url(#${u}fog)`} />
    </Svg>
  );
}

function WaterAndBridge({ u }: { u: string }) {
  const deck: [[number, number], [number, number], [number, number]] = [[880, 772], [1120, 522], [1360, 772]];
  const rail: [[number, number], [number, number], [number, number]] = [[884, 724], [1120, 472], [1356, 724]];
  const posts: React.ReactNode[] = [];
  const balusters: string[] = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const [dx, dy] = qPoint(deck[0], deck[1], deck[2], t);
    const [rx, ry] = qPoint(rail[0], rail[1], rail[2], t);
    if (i % 4 === 0) {
      posts.push(
        <g key={i}>
          <line x1={rx} y1={ry - 4} x2={dx} y2={dy} stroke="#8c4a5f" strokeWidth="7" />
          <line x1={rx - 2} y1={ry - 4} x2={dx - 2} y2={dy} stroke="#b06a7c" strokeWidth="1.6" />
          {(i === 0 || i === 32 || i === 16) && <ellipse cx={rx} cy={ry - 9} rx="6" ry="7" fill="#8c4a5f" />}
        </g>,
      );
    } else {
      balusters.push(`M${rx.toFixed(1)} ${(ry + 6).toFixed(1)}L${dx.toFixed(1)} ${dy.toFixed(1)}`);
    }
  }
  const piers = [0.18, 0.36, 0.64, 0.82].map((t) => qPoint([888, 786], [1120, 550], [1352, 786], t));

  const bridge = (
    <g>
      <path d="M888 786Q1120 550 1352 786L1340 792Q1120 568 900 792Z" fill="#3f1b30" />
      {piers.map(([x, y], i) => (
        <rect key={i} x={x - 6} y={y} width="12" height={808 - y} fill="#3a1a2c" />
      ))}
      <path d={balusters.join("")} stroke="#7a3d52" strokeWidth="2.6" />
      <path d="M880 772Q1120 522 1360 772L1352 786Q1120 550 888 786Z" fill="#7c3d52" />
      <path d="M880 772Q1120 522 1360 772" stroke="#b46c80" strokeWidth="2" fill="none" />
      {posts}
      <path d="M884 720Q1120 468 1356 720" stroke="#9a5669" strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M884 716Q1120 464 1356 716" stroke="#d08b9c" strokeWidth="2" fill="none" />
    </g>
  );

  const rng = mulberry32(77);
  const shimmer = Array.from({ length: 18 }, () => ({
    x: 640 + rng() * 1040,
    y: 800 + rng() * 170,
    w: 30 + rng() * 90,
    dur: 3 + rng() * 4,
    delay: -rng() * 5,
  }));

  return (
    <Svg>
      <defs>
        <linearGradient id={`${u}water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c597d6" />
          <stop offset="0.35" stopColor="#8a66b6" />
          <stop offset="1" stopColor="#35235f" />
        </linearGradient>
        <linearGradient id={`${u}reflectFade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.4" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${u}reflectMask`}>
          <rect x="800" y="790" width="640" height="210" fill={`url(#${u}reflectFade)`} />
        </mask>
      </defs>
      <path d="M560 806C700 778 900 768 1100 770C1300 772 1500 776 1760 774L1760 1000L560 1000Z" fill={`url(#${u}water)`} />
      <path d="M560 806C700 778 900 768 1100 770C1300 772 1500 776 1760 774" stroke="#f3cfe6" strokeOpacity="0.5" strokeWidth="2" fill="none" />
      <g mask={`url(#${u}reflectMask)`}>
        <g transform="matrix(1 0 0 -1 0 1590)">{bridge}</g>
      </g>
      <g fill="#ffe6f1">
        {shimmer.map((s, i) => (
          <rect
            key={i}
            className="anim-shimmer"
            x={s.x.toFixed(1)}
            y={s.y.toFixed(1)}
            width={s.w.toFixed(1)}
            height="2"
            rx="1"
            opacity="0.4"
            style={{ "--dur": `${s.dur}s`, "--delay": `${s.delay}s` } as React.CSSProperties}
          />
        ))}
      </g>
      {bridge}
    </Svg>
  );
}

function ShrineHill({ u }: { u: string }) {
  const L0: [number, number] = [548, 600];
  const L1: [number, number] = [770, 806];
  const R0: [number, number] = [612, 598];
  const R1: [number, number] = [848, 794];
  const lerp = (a: [number, number], b: [number, number], f: number): [number, number] => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  let steps = "";
  let noses = "";
  for (let i = 1; i < 18; i++) {
    const f = i / 18;
    const [ax, ay] = lerp(L0, L1, f);
    const [bx, by] = lerp(R0, R1, f);
    steps += `M${ax.toFixed(1)} ${ay.toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}`;
    noses += `M${ax.toFixed(1)} ${(ay - 2.2).toFixed(1)}L${bx.toFixed(1)} ${(by - 2.2).toFixed(1)}`;
  }
  const pillars = [280, 336, 394, 452, 508];
  return (
    <Svg>
      <defs>
        <linearGradient id={`${u}hill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3e3268" />
          <stop offset="1" stopColor="#1a1338" />
        </linearGradient>
        <linearGradient id={`${u}stairs`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9c6e2" />
          <stop offset="1" stopColor="#9a84b8" />
        </linearGradient>
        <linearGradient id={`${u}wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7d4338" />
          <stop offset="1" stopColor="#56292d" />
        </linearGradient>
        <linearGradient id={`${u}paper`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd394" />
          <stop offset="1" stopColor="#ff9850" />
        </linearGradient>
        <linearGradient id={`${u}roof`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a4183" />
          <stop offset="1" stopColor="#262046" />
        </linearGradient>
        <radialGradient id={`${u}warm`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffb870" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ffb870" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Hill */}
      <path d="M-160 1000L-160 700C-40 660 60 622 160 604L214 594L606 596C650 606 700 660 748 726C790 782 846 842 900 1000Z" fill={`url(#${u}hill)`} />
      <path d="M160 604L214 594L606 596C630 600 650 612 668 628" stroke="#6d8f8f" strokeOpacity="0.45" strokeWidth="5" fill="none" />
      <g fill="#2a2150" opacity="0.7">
        <path d="M40 720C120 700 200 704 280 690C220 716 140 722 40 740Z" />
        <path d="M300 680C380 668 460 676 540 664C480 690 400 692 300 700Z" opacity="0.6" />
        <path d="M120 820C220 796 300 806 400 790C320 822 230 830 120 846Z" />
        <path d="M480 760C560 744 620 752 690 736C640 770 560 776 480 784Z" opacity="0.6" />
      </g>
      <g fill="#3f5f66" opacity="0.55">
        <ellipse cx="190" cy="618" rx="60" ry="12" />
        <ellipse cx="560" cy="616" rx="40" ry="9" />
        <ellipse cx="660" cy="660" rx="30" ry="8" />
      </g>

      {/* Rock outcrops, grass and blooms on the slope */}
      <g fill="#2e2556">
        <path d="M30 764C52 732 108 722 150 736C172 744 178 762 170 774Z" />
        <path d="M370 748C392 724 444 718 476 730C494 738 496 754 488 762Z" />
        <path d="M610 690C624 674 652 670 672 680C684 688 686 700 680 706Z" />
      </g>
      <path d="M44 748C70 730 110 726 146 738M384 734C408 722 440 720 470 730M620 682C636 674 654 674 668 680" stroke="#5a4a90" strokeWidth="2" fill="none" />
      <path
        d="M168 606l-3 -10M171 606l2 -12M176 606l6 -9M300 600l-2 -9M304 600l3 -11M520 600l-3 -10M524 600l4 -9M640 616l-2 -10M644 618l4 -11M90 640l-3 -10M94 640l3 -12"
        stroke="#6e9a9c"
        strokeOpacity="0.55"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <FlowerBush seed={51} x={110} y={650} size={0.8} />
      <FlowerBush seed={52} x={262} y={706} size={0.85} />
      <FlowerBush seed={53} x={660} y={712} size={0.65} />
      <FlowerBush seed={54} x={470} y={800} size={0.9} />

      {/* Stairs */}
      <path d={`M${L0}L${R0}L${R1}L${L1}Z`} fill={`url(#${u}stairs)`} />
      <path d={steps} stroke="#7e68a0" strokeWidth="1.6" />
      <path d={noses} stroke="#f2e7f6" strokeOpacity="0.55" strokeWidth="1" />
      <path d={`M${L0[0]} ${L0[1]}L${L1[0]} ${L1[1]}L${L1[0] - 16} ${L1[1] + 6}L${L0[0] - 14} ${L0[1] + 4}Z`} fill="#463a72" />
      <path d={`M${R0[0]} ${R0[1]}L${R1[0]} ${R1[1]}L${R1[0] + 14} ${R1[1] - 2}L${R0[0] + 12} ${R0[1] - 1}Z`} fill="#5a4a88" />

      {/* Shrine platform */}
      <path d="M214 602L620 602L612 586L222 586Z" fill="#33295a" />
      <path d="M222 586L612 586" stroke="#6b5c98" strokeWidth="1.5" />
      <rect x="236" y="570" width="350" height="17" fill="#5c3036" />
      <rect x="236" y="570" width="350" height="2.5" fill="#94505a" />

      {/* Glow on the veranda */}
      <ellipse cx="405" cy="548" rx="260" ry="80" fill={`url(#${u}warm)`} className="anim-flicker" />

      {/* Hall body */}
      <rect x="280" y="452" width="240" height="120" fill={`url(#${u}wood)`} />
      {pillars.slice(0, -1).map((px, i) => {
        const next = pillars[i + 1];
        const w = next - px - 12 - 6;
        return (
          <g key={px}>
            <rect x={px + 15} y="470" width={w} height="96" fill={`url(#${u}paper)`} opacity={i === 1 || i === 2 ? 1 : 0.85} />
            <path
              d={Array.from({ length: 6 }, (_, k) => `M${px + 15} ${470 + (k + 1) * 14}h${w}`).join("") + Array.from({ length: 3 }, (_, k) => `M${px + 15 + ((k + 1) * w) / 4} 470v96`).join("")}
              stroke="#9a5630"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
          </g>
        );
      })}
      {pillars.map((px) => (
        <rect key={px} x={px} y="452" width="12" height="120" fill="#3a1b23" />
      ))}
      <rect x="270" y="444" width="262" height="11" fill="#4a2228" />
      <rect x="264" y="434" width="274" height="11" fill="#2b1b30" />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x={270 + i * 22.5} y="436" width="9" height="7" fill="#5a3a4a" />
      ))}

      {/* Railing */}
      <g fill="#7e4245">
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={238 + i * 33} y="538" width="5.5" height="34" />
        ))}
      </g>
      <rect x="234" y="535" width="306" height="6" fill="#9c5659" />
      <rect x="234" y="554" width="306" height="3" fill="#7e4245" />

      {/* Main roof */}
      <path
        d="M168 448C210 448 244 436 270 414L330 366C360 352 450 352 480 366L540 414C566 436 600 448 642 448C604 460 562 458 522 456L288 456C248 458 206 460 168 448Z"
        fill={`url(#${u}roof)`}
      />
      <path d="M168 448C206 460 248 458 288 456L522 456C562 458 604 460 642 448" stroke="#7a70b8" strokeWidth="2.2" fill="none" />
      <path
        d="M300 400L290 452M330 380L322 452M362 366L356 452M394 362L392 452M426 362L428 452M458 366L462 452M490 380L496 452M520 400L528 452"
        stroke="#38306a"
        strokeWidth="2"
        opacity="0.7"
      />
      <rect x="350" y="336" width="110" height="30" fill="#5a2c2c" />
      <rect x="380" y="344" width="50" height="14" fill={`url(#${u}paper)`} />
      <path
        d="M316 346C340 346 356 338 368 326L392 300C400 293 410 293 418 300L442 326C454 338 470 346 494 346C472 355 450 352 430 352L380 352C360 352 338 355 316 346Z"
        fill={`url(#${u}roof)`}
      />
      <path d="M316 346C338 355 360 352 380 352L430 352C450 352 472 355 494 346" stroke="#7a70b8" strokeWidth="1.8" fill="none" />
      <path d="M401 298L404 196L406 196L409 298Z" fill="#2b2547" />
      {[282, 268, 254, 240, 226, 212].map((y) => (
        <ellipse key={y} cx="405" cy={y} rx="6" ry="1.8" fill="none" stroke="#7a70b8" strokeWidth="1.3" />
      ))}
      <circle cx="405" cy="192" r="4" fill="#ffd9a6" />
      <circle cx="405" cy="192" r="14" fill={`url(#${u}warm)`} />

      {/* Hanging lanterns */}
      {[176, 634].map((x) => (
        <g key={x}>
          <line x1={x} y1="450" x2={x} y2="464" stroke="#2b1b30" strokeWidth="1.5" />
          <circle cx={x} cy="478" r="34" fill={`url(#${u}warm)`} className="anim-flicker" />
          <ellipse cx={x} cy="478" rx="8.5" ry="11.5" fill="#ffbe6e" />
          <rect x={x - 5} y="465" width="10" height="3" fill="#2b1b30" />
          <rect x={x - 5} y="489" width="10" height="3" fill="#2b1b30" />
        </g>
      ))}

      {/* Small stair lanterns */}
      {[0.35, 0.72].map((f) => {
        const [x, y] = lerp(R0, R1, f);
        return (
          <g key={f}>
            <circle cx={x + 22} cy={y - 26} r="22" fill={`url(#${u}warm)`} className="anim-flicker" />
            <rect x={x + 16} y={y - 14} width="12" height="16" fill="#4a3d70" />
            <rect x={x + 17} y={y - 32} width="10" height="14" fill="#ffcf7a" />
            <path d={`M${x + 10} ${y - 32}L${x + 34} ${y - 32}L${x + 22} ${y - 42}Z`} fill="#4a3d70" />
          </g>
        );
      })}
    </Svg>
  );
}

function Foreground({ u }: { u: string }) {
  return (
    <Svg>
      <defs>
        <linearGradient id={`${u}rock`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c2050" />
          <stop offset="1" stopColor="#120c25" />
        </linearGradient>
        <linearGradient id={`${u}stone`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6a5b97" />
          <stop offset="1" stopColor="#3d3263" />
        </linearGradient>
        <radialGradient id={`${u}lamp`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd28a" stopOpacity="0.85" />
          <stop offset="0.4" stopColor="#ffab5e" stopOpacity="0.28" />
          <stop offset="1" stopColor="#ffab5e" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Right rocks and stone lantern */}
      <path d="M980 1000C990 952 1040 930 1090 936C1140 942 1170 970 1178 1000Z" fill={`url(#${u}rock)`} />
      <path d="M1150 1000C1156 972 1180 958 1206 962C1232 966 1244 984 1246 1000Z" fill={`url(#${u}rock)`} />
      <path d="M1236 1000C1248 920 1308 878 1388 870C1468 862 1560 878 1760 898L1760 1000Z" fill={`url(#${u}rock)`} />
      <path d="M1248 950C1272 906 1320 884 1388 878C1450 872 1520 880 1600 892" stroke="#4b3a7c" strokeWidth="2" fill="none" opacity="0.8" />

      <circle cx="1462" cy="772" r="130" fill={`url(#${u}lamp)`} className="anim-flicker" />
      <path d="M1424 884L1500 884L1492 868L1432 868Z" fill="#3d3263" />
      <rect x="1449" y="812" width="26" height="57" fill={`url(#${u}stone)`} />
      <path d="M1428 812L1496 812L1489 798L1435 798Z" fill={`url(#${u}stone)`} />
      <rect x="1436" y="744" width="52" height="55" fill="#3d3263" />
      <rect x="1447" y="756" width="30" height="31" fill="#ffd283" />
      <rect x="1460.5" y="756" width="3" height="31" fill="#3d3263" />
      <path d="M1406 748C1428 746 1446 732 1452 716L1472 716C1478 732 1496 746 1518 748C1496 756 1428 756 1406 748Z" fill={`url(#${u}stone)`} />
      <path d="M1406 748Q1400 740 1404 734M1518 748Q1524 740 1520 734" stroke="#6a5b97" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="1462" cy="708" r="8" fill="#5a4b86" />
      <path d="M1462 694L1466 702L1458 702Z" fill="#5a4b86" />

      <FlowerBush seed={31} x={1300} y={900} size={1} />
      <FlowerBush seed={32} x={1600} y={900} size={1.1} />

      {/* Left rocks and flowers */}
      <path d="M-160 1000L-160 820C-60 790 20 784 80 800C140 816 190 860 214 920C226 952 230 980 232 1000Z" fill={`url(#${u}rock)`} />
      <path d="M-60 808C0 792 60 794 110 812" stroke="#4b3a7c" strokeWidth="2" fill="none" />
      <path d="M150 1000C158 930 210 886 282 884C352 882 404 920 424 970L432 1000Z" fill={`url(#${u}rock)`} />
      <path d="M190 916C220 892 260 886 300 888" stroke="#4b3a7c" strokeWidth="2" fill="none" />
      <path d="M420 1000C430 960 470 940 510 946C550 952 572 976 578 1000Z" fill={`url(#${u}rock)`} />
      <FlowerBush seed={33} x={60} y={812} size={1.15} />
      <FlowerBush seed={34} x={300} y={892} size={1} />
      <FlowerBush seed={35} x={-30} y={920} size={1.2} />
      <FlowerBush seed={36} x={500} y={952} size={0.8} />
    </Svg>
  );
}

function Sakura({ u }: { u: string }) {
  return (
    <Svg>
      <defs>
        <linearGradient id={`${u}branch`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2c1830" />
          <stop offset="1" stopColor="#4a2840" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${u}branch)`} fill="none" strokeLinecap="round">
        <path d="M-120 70C40 44 160 74 260 62C340 54 420 30 540 44" strokeWidth="17" />
        <path d="M120 64C160 112 172 172 214 232" strokeWidth="9" />
        <path d="M262 62C300 102 330 142 340 206" strokeWidth="7" />
        <path d="M382 44C422 70 462 72 506 100" strokeWidth="5" />
        <path d="M-80 170C20 172 80 204 122 262" strokeWidth="11" />
        <path d="M40 18C80 -10 140 -22 210 -32" strokeWidth="8" />
        <path d="M200 160C226 150 250 160 268 150" strokeWidth="4" />
        <path d="M1760 410C1700 420 1660 440 1612 470" strokeWidth="10" />
        <path d="M1640 452C1620 490 1612 520 1590 548" strokeWidth="5" />
      </g>
      <Blossoms
        seed={41}
        centers={[
          [40, 40], [130, 62], [210, 34], [280, 74], [336, 40], [420, 26], [486, 64], [534, 96],
          [206, 210], [168, 140], [318, 140], [344, 206], [112, 244], [52, 178], [-10, 118],
          [92, -4], [252, -6], [384, -8], [470, 10],
        ]}
      />
      <Blossoms seed={42} centers={[[1640, 420], [1600, 470], [1580, 530], [1700, 400], [1690, 470]]} spread={40} />
    </Svg>
  );
}

export function HeroScene({ className = "" }: { className?: string }) {
  const u = useUid("hs");
  const reduce = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 38, damping: 16, mass: 0.8 });
  const sy = useSpring(py, { stiffness: 38, damping: 16, mass: 0.8 });
  const { scrollY } = useScroll();
  const scroll = useTransform(scrollY, (v) => (reduce ? 0 : Math.min(v, 1200)));

  useEffect(() => {
    if (reduce) return;
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (!fine) return;
    const onMove = (e: PointerEvent) => {
      px.set((e.clientX / window.innerWidth - 0.5) * 2);
      py.set((e.clientY / window.innerHeight - 0.5) * 2);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [px, py, reduce]);

  const p = { sx, sy, scroll };
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <div className="scene-frame absolute bottom-0 h-full">
        <Layer depth={0} {...p}>
          <Sky u={u} />
        </Layer>
        <Stars count={46} seed={5} className="!bottom-auto h-[38%]" />
        <Layer depth={0.04} {...p}>
          <Moon u={u} />
        </Layer>
        <Layer depth={0.08} {...p}>
          <Clouds u={u} />
        </Layer>
        <Layer depth={0.12} {...p}>
          <FarMountains u={u} />
        </Layer>
        <Layer depth={0.2} {...p}>
          <MidMountains u={u} />
        </Layer>
        <Layer depth={0.32} {...p}>
          <NearForest u={u} />
        </Layer>
        <Layer depth={0.45} {...p}>
          <WaterAndBridge u={u} />
        </Layer>
        <Layer depth={0.55} {...p}>
          <ShrineHill u={u} />
        </Layer>
        <Layer depth={0.85} {...p}>
          <Foreground u={u} />
        </Layer>
        <Fireflies count={16} seed={9} className="top-[45%]" />
        <Layer depth={1.1} {...p}>
          <Sakura u={u} />
        </Layer>
      </div>
      <Petals count={20} seed={4} />
    </div>
  );
}
