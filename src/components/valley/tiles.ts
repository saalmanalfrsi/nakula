import { mulberry32 } from "@/lib/random";

/**
 * Seamless landscape strips for the valley road, drawn once as data URIs and
 * repeated sideways. A strip costs one composited element however long the
 * road is, and it never stretches on unusual screens.
 */

const f = (n: number) => n.toFixed(1);
const uri = (w: number, h: number, body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`)}")`;

/** Smooth ridge that starts and ends at the same height. */
function ridge(w: number, h: number, base: number, swing: number, seed: number, points: number) {
  const rng = mulberry32(seed);
  const ys = Array.from({ length: points }, () => base + (rng() - 0.5) * 2 * swing);
  ys.push(ys[0]);
  const step = w / points;
  let d = `M0 ${h}V${f(ys[0])}`;
  for (let i = 0; i < points; i++) {
    const x = i * step;
    d += `C${f(x + step * 0.45)} ${f(ys[i])} ${f(x + step * 0.55)} ${f(ys[i + 1])} ${f(x + step)} ${f(ys[i + 1])}`;
  }
  const at = (x: number) => {
    const i = Math.min(points - 1, Math.floor(x / step));
    const t = x / step - i;
    const e = t * t * (3 - 2 * t);
    return ys[i] + (ys[i + 1] - ys[i]) * e;
  };
  return { path: `${d}V${h}Z`, at };
}

function pine(x: number, y: number, h: number) {
  const w = h * 0.2;
  let d = "";
  for (let k = 0; k < 4; k++) {
    const top = y - h + k * h * 0.2;
    const half = w * (0.55 + k * 0.36);
    d += `M${f(x)} ${f(top)}Q${f(x + half * 0.4)} ${f(top + h * 0.24)} ${f(x + half)} ${f(top + h * 0.34)}Q${f(x)} ${f(top + h * 0.28)} ${f(x - half)} ${f(top + h * 0.34)}Q${f(x - half * 0.4)} ${f(top + h * 0.24)} ${f(x)} ${f(top)}Z`;
  }
  return `${d}M${f(x - 2)} ${f(y - h * 0.16)}H${f(x + 2)}V${f(y + 6)}H${f(x - 2)}Z`;
}

function farStrip() {
  const w = 1500;
  const h = 300;
  const a = ridge(w, h, 130, 78, 5, 7);
  const b = ridge(w, h, 205, 40, 8, 9);
  return uri(w, h, `<path d="${a.path}" fill="#2a1748" fill-opacity=".38"/><path d="${b.path}" fill="#22123e" fill-opacity=".5"/>`);
}

function woodStrip(pagoda: boolean) {
  const w = 1700;
  const h = 340;
  const g = ridge(w, h, 236, 26, 13, 8);
  const rng = mulberry32(44);
  let trees = "";
  for (let i = 0; i < 46; i++) {
    const x = 30 + rng() * (w - 60);
    trees += pine(x, g.at(x) + 4, 58 + rng() * 104);
  }
  // A lit pagoda every lap keeps the distance inhabited.
  const px = 1180;
  const py = g.at(px);
  let tower = "";
  for (let k = 0; k < 4; k++) {
    const y = py - k * 36;
    const half = 44 - k * 7;
    tower += `<path d="M${px - half * 0.58} ${f(y)}V${f(y - 22)}H${px + half * 0.58}V${f(y)}Z" fill="#1d1038"/><path d="M${px - half * 0.3} ${f(y - 5)}V${f(y - 17)}H${px + half * 0.3}V${f(y - 5)}Z" fill="#ffc67c"/><path d="M${px - half} ${f(y - 19)}Q${px - half * 0.55} ${f(y - 22)} ${px - half * 0.44} ${f(y - 37)}H${px + half * 0.44}Q${px + half * 0.55} ${f(y - 22)} ${px + half} ${f(y - 19)}Q${px} ${f(y - 14)} ${px - half} ${f(y - 19)}Z" fill="#170c2e"/>`;
  }
  tower += `<path d="M${px - 2} ${f(py - 142)}L${px} ${f(py - 196)}L${px + 2} ${f(py - 142)}Z" fill="#170c2e"/>`;
  return uri(w, h, `<path d="${trees}" fill="#1f1139"/>${pagoda ? tower : ""}<path d="${g.path}" fill="#1f1139"/>`);
}

function roadStrip() {
  const w = 1400;
  const h = 260;
  const g = ridge(w, h, 26, 9, 21, 10);
  const rng = mulberry32(90);
  let grass = "";
  for (let i = 0; i < 190; i++) {
    const x = rng() * w;
    const y = g.at(x) + 3;
    const tall = 7 + rng() * 15;
    const lean = (rng() - 0.5) * 9;
    grass += `M${f(x - 1.6)} ${f(y)}Q${f(x + lean * 0.3)} ${f(y - tall * 0.6)} ${f(x + lean)} ${f(y - tall)}Q${f(x + lean * 0.5 + 1.4)} ${f(y - tall * 0.5)} ${f(x + 1.6)} ${f(y)}Z`;
  }
  let stones = "";
  for (let x = 46; x < w - 30; x += 78 + rng() * 34) {
    const y = 148 + rng() * 14;
    const rx = 25 + rng() * 13;
    stones += `<ellipse cx="${f(x)}" cy="${f(y + 4)}" rx="${f(rx)}" ry="${f(rx * 0.26)}" fill="#0a0517"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(rx * 0.25)}" fill="#4a3a6b"/><ellipse cx="${f(x - rx * 0.15)}" cy="${f(y - 1.6)}" rx="${f(rx * 0.7)}" ry="${f(rx * 0.13)}" fill="#63518a"/>`;
  }
  return uri(
    w,
    h,
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#271846"/><stop offset=".55" stop-color="#160d2b"/><stop offset="1" stop-color="#0d0819"/></linearGradient></defs><path d="${grass}" fill="#2f1e52"/><path d="${g.path}" fill="url(#g)"/>${stones}`,
  );
}

function reedStrip() {
  const w = 1900;
  const h = 260;
  const rng = mulberry32(7);
  let d = "";
  const clump = (cx: number) => {
    for (let i = 0; i < 15; i++) {
      const x = cx + (rng() - 0.5) * 120;
      const tall = 90 + rng() * 150;
      const lean = (rng() - 0.5) * 80;
      d += `M${f(x - 3)} ${h}Q${f(x + lean * 0.2)} ${f(h - tall * 0.6)} ${f(x + lean)} ${f(h - tall)}Q${f(x + lean * 0.4 + 4)} ${f(h - tall * 0.5)} ${f(x + 4)} ${h}Z`;
    }
  };
  [160, 620, 760, 1330, 1700].forEach(clump);
  return uri(w, h, `<path d="${d}" fill="#07040f"/>`);
}

export const STRIPS = { far: farStrip(), wood: woodStrip(true), pines: woodStrip(false), road: roadStrip(), reeds: reedStrip() };
