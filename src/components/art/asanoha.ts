/** The hemp leaf pattern: six triangles, each split from its center to its corners. */

const S = 24; // asanoha triangle side
const H = +((S * Math.sqrt(3)) / 2).toFixed(3);

function asanohaPath(): string {
  const tris: [number, number][][] = [
    [
      [0, 0],
      [S, 0],
      [S / 2, H],
    ],
    [
      [-S / 2, H],
      [S / 2, H],
      [0, 0],
    ],
    [
      [S / 2, H],
      [S * 1.5, H],
      [S, 0],
    ],
    [
      [S / 2, H],
      [0, 2 * H],
      [S, 2 * H],
    ],
    [
      [-S / 2, H],
      [S / 2, H],
      [0, 2 * H],
    ],
    [
      [S / 2, H],
      [S * 1.5, H],
      [S, 2 * H],
    ],
  ];
  const f = (n: number) => +n.toFixed(2);
  let d = "";
  for (const t of tris) {
    const cx = (t[0][0] + t[1][0] + t[2][0]) / 3;
    const cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
    d += `M${f(t[0][0])} ${f(t[0][1])}L${f(t[1][0])} ${f(t[1][1])}L${f(t[2][0])} ${f(t[2][1])}Z`;
    for (const [x, y] of t) d += `M${f(cx)} ${f(cy)}L${f(x)} ${f(y)}`;
  }
  return d;
}

export const ASANOHA_PATH = asanohaPath();
export const ASANOHA_TILE = { width: S, height: +(2 * H).toFixed(3) };
