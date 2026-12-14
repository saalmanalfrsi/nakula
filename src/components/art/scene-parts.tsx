import { mulberry32 } from "@/lib/random";

/**
 * Reusable drawing helpers for NAKULA illustrations. All of them are pure and
 * deterministic, so they render identically on the server and the client.
 */

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Multi tier pagoda or castle keep silhouette with optional glowing windows. */
export function Pagoda({
  x,
  base,
  width,
  tiers,
  tierH,
  fill,
  roof,
  glow,
  spire = true,
}: {
  x: number;
  base: number;
  width: number;
  tiers: number;
  tierH: number;
  fill: string;
  roof: string;
  glow?: string;
  spire?: boolean;
}) {
  const parts: React.ReactNode[] = [];
  for (let i = 0; i < tiers; i++) {
    const w = width * (1 - i * 0.15);
    const y = base - i * tierH;
    const bodyW = w * 0.62;
    const bodyH = tierH * 0.56;
    const eave = y - bodyH;
    const rise = tierH * 0.42;
    parts.push(
      <g key={i}>
        <rect x={r1(x - bodyW / 2)} y={r1(eave)} width={r1(bodyW)} height={r1(bodyH)} fill={fill} />
        {glow && (
          <rect x={r1(x - bodyW * 0.28)} y={r1(eave + bodyH * 0.3)} width={r1(bodyW * 0.56)} height={r1(bodyH * 0.38)} fill={glow} opacity={0.85} />
        )}
        <path
          d={`M${r1(x - w / 2)} ${r1(eave)}Q${r1(x - w * 0.36)} ${r1(eave + 1)} ${r1(x - w * 0.28)} ${r1(eave - rise)}L${r1(x + w * 0.28)} ${r1(eave - rise)}Q${r1(x + w * 0.36)} ${r1(eave + 1)} ${r1(x + w / 2)} ${r1(eave)}Q${r1(x)} ${r1(eave + tierH * 0.16)} ${r1(x - w / 2)} ${r1(eave)}Z`}
          fill={roof}
        />
      </g>,
    );
  }
  const top = base - tiers * tierH + tierH * 0.02;
  return (
    <g>
      {parts}
      {spire && (
        <path d={`M${r1(x - 1.5)} ${r1(top + tierH * 0.1)}L${r1(x)} ${r1(top - tierH * 0.9)}L${r1(x + 1.5)} ${r1(top + tierH * 0.1)}Z`} fill={roof} />
      )}
    </g>
  );
}

/** Two tier conifer silhouettes scattered along a ridge. */
export function Conifers({
  seed,
  count,
  x0,
  x1,
  baseAt,
  minH,
  maxH,
  fill,
}: {
  seed: number;
  count: number;
  x0: number;
  x1: number;
  baseAt: (x: number) => number;
  minH: number;
  maxH: number;
  fill: string;
}) {
  const rng = mulberry32(seed);
  let d = "";
  for (let i = 0; i < count; i++) {
    const x = x0 + rng() * (x1 - x0);
    const h = minH + rng() * (maxH - minH);
    const w = h * (0.32 + rng() * 0.12);
    const y = baseAt(x) + 6;
    d +=
      `M${r1(x)} ${r1(y - h)}L${r1(x + w * 0.42)} ${r1(y - h * 0.52)}L${r1(x + w * 0.24)} ${r1(y - h * 0.52)}` +
      `L${r1(x + w * 0.62)} ${r1(y)}L${r1(x - w * 0.62)} ${r1(y)}L${r1(x - w * 0.24)} ${r1(y - h * 0.52)}L${r1(x - w * 0.42)} ${r1(y - h * 0.52)}Z`;
  }
  return <path d={d} fill={fill} />;
}

/** Clusters of blossoms: shaded underside, bright mass, then tiny highlights. */
export function Blossoms({
  seed,
  centers,
  spread = 42,
  perCluster = 30,
}: {
  seed: number;
  centers: [number, number][];
  spread?: number;
  perCluster?: number;
}) {
  const rng = mulberry32(seed);
  const shade: React.ReactNode[] = [];
  const mass: React.ReactNode[] = [];
  const light: React.ReactNode[] = [];
  const massColors = ["#F4AFCF", "#EE9CC4", "#F9C6DD", "#E98DBB", "#FBD6E6"];
  centers.forEach(([cx, cy], c) => {
    for (let i = 0; i < 12; i++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * spread * 0.9;
      shade.push(
        <circle key={`s${c}-${i}`} cx={r1(cx + Math.cos(a) * d + 4)} cy={r1(cy + Math.sin(a) * d * 0.8 + 6)} r={r1(5 + rng() * 7)} fill="#C76A9E" opacity={r1(0.55 + rng() * 0.3)} />,
      );
    }
    for (let i = 0; i < perCluster; i++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * spread;
      mass.push(
        <circle key={`m${c}-${i}`} cx={r1(cx + Math.cos(a) * d)} cy={r1(cy + Math.sin(a) * d * 0.8)} r={r1(3 + rng() * 6.5)} fill={massColors[Math.floor(rng() * massColors.length)]} opacity={r1(0.78 + rng() * 0.22)} />,
      );
    }
    for (let i = 0; i < 7; i++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * spread * 0.8;
      light.push(<circle key={`l${c}-${i}`} cx={r1(cx + Math.cos(a) * d - 2)} cy={r1(cy + Math.sin(a) * d * 0.8 - 3)} r={r1(1.4 + rng() * 2)} fill="#FFF2F8" />);
    }
  });
  return (
    <g>
      <g>{shade}</g>
      <g>{mass}</g>
      <g>{light}</g>
    </g>
  );
}

/** A flowering shrub: leaves plus small violet blooms. */
export function FlowerBush({ seed, x, y, size = 1 }: { seed: number; x: number; y: number; size?: number }) {
  const rng = mulberry32(seed);
  const leaves: React.ReactNode[] = [];
  const blooms: React.ReactNode[] = [];
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI + rng() * Math.PI;
    const d = (10 + rng() * 34) * size;
    const lx = x + Math.cos(a) * d * 1.3;
    const ly = y + Math.sin(a) * d * 0.7;
    leaves.push(
      <ellipse
        key={`l${i}`}
        cx={r1(lx)}
        cy={r1(ly)}
        rx={r1((9 + rng() * 8) * size)}
        ry={r1((4 + rng() * 3) * size)}
        transform={`rotate(${Math.round(rng() * 180)} ${r1(lx)} ${r1(ly)})`}
        fill={rng() < 0.5 ? "#2B4450" : "#37566180"}
      />,
    );
  }
  const bloomColors = ["#A779E2", "#C39BF2", "#8C5FD2", "#D8B6FF"];
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI + rng() * Math.PI;
    const d = (6 + rng() * 30) * size;
    blooms.push(
      <circle
        key={`b${i}`}
        cx={r1(x + Math.cos(a) * d * 1.3)}
        cy={r1(y + Math.sin(a) * d * 0.7 - 6 * size)}
        r={r1((2.5 + rng() * 4.5) * size)}
        fill={bloomColors[Math.floor(rng() * bloomColors.length)]}
      />,
    );
  }
  return (
    <g>
      {leaves}
      {blooms}
    </g>
  );
}

/** Point on a quadratic Bezier curve. */
export function qPoint(p0: [number, number], c: [number, number], p2: [number, number], t: number): [number, number] {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p2[1]];
}

/** Soft cloud silhouette: a row of arcs on a flat base. */
export function cloudPath(x: number, y: number, bumps: [number, number][]): string {
  let d = `M${x} ${y}`;
  let cx = x;
  for (const [w, lift] of bumps) {
    const r = w * 0.62;
    d += `A${r1(r)} ${r1(r * lift)} 0 0 1 ${r1(cx + w)} ${y}`;
    cx += w;
  }
  d += `Q${r1((x + cx) / 2)} ${y + 14} ${x} ${y}Z`;
  return d;
}
