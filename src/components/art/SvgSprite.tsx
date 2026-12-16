/**
 * Shared SVG symbols and paint servers, rendered once in the root layout.
 * The layout is never hidden by route Activity, so references to these ids
 * always resolve, even while a previous page is kept mounted in the background.
 */

const S = 24; // asanoha triangle side
const H = +(S * Math.sqrt(3) / 2).toFixed(3);

function asanohaPath(): string {
  const tris: [number, number][][] = [
    [[0, 0], [S, 0], [S / 2, H]],
    [[-S / 2, H], [S / 2, H], [0, 0]],
    [[S / 2, H], [S * 1.5, H], [S, 0]],
    [[S / 2, H], [0, 2 * H], [S, 2 * H]],
    [[-S / 2, H], [S / 2, H], [0, 2 * H]],
    [[S / 2, H], [S * 1.5, H], [S, 2 * H]],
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

function seigaiha(): string {
  // Rows of concentric half rings for the Blue Team crest.
  const rings: string[] = [];
  const r = 12;
  for (let row = 0; row < 5; row++) {
    const y = 58 + row * 9;
    const offset = row % 2 ? r : 0;
    for (let x = -r + offset; x <= 100 + r; x += r * 2) {
      for (const rr of [r, r * 0.68, r * 0.36]) {
        rings.push(`M${x - rr} ${y}A${rr} ${rr} 0 0 1 ${x + rr} ${y}`);
      }
    }
  }
  return rings.join("");
}

export const ASANOHA_PATH = asanohaPath();
export const ASANOHA_TILE = { width: S, height: +(2 * H).toFixed(3) };

export function SvgSprite() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="0"
      height="0"
      style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}
    >
      <defs>
        <pattern id="nk-asanoha" width={ASANOHA_TILE.width} height={ASANOHA_TILE.height} patternUnits="userSpaceOnUse">
          <path d={ASANOHA_PATH} fill="none" stroke="currentColor" strokeWidth="0.7" />
        </pattern>

        <radialGradient id="nk-lantern-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFC37A" stopOpacity="0.85" />
          <stop offset="55%" stopColor="#FF9B57" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#FF9B57" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="nk-lantern-paper" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#E9C79B" />
          <stop offset="45%" stopColor="#FFF1D9" />
          <stop offset="100%" stopColor="#D7A877" />
        </linearGradient>
        <linearGradient id="nk-oni-face" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4A1426" />
          <stop offset="100%" stopColor="#1A0610" />
        </linearGradient>
        <radialGradient id="nk-ember" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE2A8" />
          <stop offset="45%" stopColor="#FF8A4C" />
          <stop offset="100%" stopColor="#FF4D2E" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="nk-wave-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2C5FAE" />
          <stop offset="100%" stopColor="#0E2149" />
        </linearGradient>
        <clipPath id="nk-wave-clip">
          <circle cx="50" cy="50" r="41" />
        </clipPath>
      </defs>

      {/* Red Team: kitsune mask */}
      <symbol id="nk-kitsune" viewBox="0 0 100 100">
        <path
          d="M50 94C41 92 33 83 29 71C25 60 22 48 24 37L18 8C27 12 34 18 39 25C46 22 54 22 61 25C66 18 73 12 82 8L76 37C78 48 75 60 71 71C67 83 59 92 50 94Z"
          fill="#FBF4F7"
        />
        <path d="M50 94C59 92 67 83 71 71C75 60 78 48 76 37L82 8C79 30 77 53 69 73C64 85 57 91 50 94Z" fill="#E6D3E1" />
        <path d="M23 14L28 33L35 27Z" fill="#D93A55" />
        <path d="M77 14L72 33L65 27Z" fill="#D93A55" />
        <path d="M50 28C45 35 46 41 50 47C54 41 55 35 50 28Z" fill="#D93A55" />
        <path d="M43 31C41 35 42 38 44 40M57 31C59 35 58 38 56 40" stroke="#D93A55" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M29 51C34 45 41 45 46 51C41 54 34 54 29 51Z" fill="#2A1530" />
        <path d="M71 51C66 45 59 45 54 51C59 54 66 54 71 51Z" fill="#2A1530" />
        <path d="M26 47C32 40 41 41 47 46M74 47C68 40 59 41 53 46" stroke="#D93A55" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M31 63C34 67 38 67 41 64M69 63C66 67 62 67 59 64" stroke="#D93A55" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M45 79Q50 83 55 79Q50 76.5 45 79Z" fill="#2A1530" />
        <path d="M50 83V86.5M45 88Q50 91 55 88" stroke="#2A1530" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </symbol>

      {/* Blue Team: moon over waves crest */}
      <symbol id="nk-wave" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="45" fill="url(#nk-wave-sea)" />
        <g clipPath="url(#nk-wave-clip)">
          <circle cx="50" cy="36" r="15" fill="#EAF4FF" />
          <circle cx="57" cy="31" r="13" fill="#1D3F7A" />
          <path d={seigaiha()} fill="none" stroke="#A9D2FF" strokeWidth="2" />
        </g>
        <circle cx="50" cy="50" r="45" fill="none" stroke="#CBE5FF" strokeWidth="3" />
        <circle cx="50" cy="50" r="39.5" fill="none" stroke="#CBE5FF" strokeOpacity="0.35" strokeWidth="1" />
      </symbol>

      {/* Neutral: paper lantern */}
      <symbol id="nk-lantern" viewBox="0 0 100 100">
        <circle cx="50" cy="52" r="46" fill="url(#nk-lantern-glow)" />
        <path d="M50 8V14" stroke="#3A2633" strokeWidth="2" />
        <rect x="38" y="13" width="24" height="8" rx="2.5" fill="#3A2633" />
        <path d="M50 20C71 20 78 36 78 51C78 67 71 82 50 82C29 82 22 67 22 51C22 36 29 20 50 20Z" fill="url(#nk-lantern-paper)" />
        <path
          d="M27 33Q50 29 73 33M23.5 42Q50 38 76.5 42M22.2 51Q50 47 77.8 51M23.5 60Q50 56 76.5 60M27 69Q50 65 73 69M33 77Q50 74 67 77"
          stroke="#B98B5E"
          strokeOpacity="0.7"
          strokeWidth="1.3"
          fill="none"
        />
        <path d="M44 40H56M47 46H53M50 40V60M43 56L50 52L57 56" stroke="#B0463F" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <rect x="38" y="81" width="24" height="7" rx="2.5" fill="#3A2633" />
        <path d="M50 88V97M47 97H53" stroke="#B0463F" strokeWidth="2" strokeLinecap="round" />
      </symbol>

      {/* Assassin: oni mask */}
      <symbol id="nk-oni" viewBox="0 0 100 100">
        <path d="M31 33C24 22 22 12 27 3C31 13 38 20 42 26Z" fill="#E9DCC9" />
        <path d="M69 33C76 22 78 12 73 3C69 13 62 20 58 26Z" fill="#E9DCC9" />
        <path d="M31 33C27 25 26 19 27 13C30 20 34 24 38 28Z" fill="#B9A58C" />
        <path d="M69 33C73 25 74 19 73 13C70 20 66 24 62 28Z" fill="#B9A58C" />
        <path
          d="M50 95C33 95 20 83 18 64C16 47 23 31 38 25C46 22 54 22 62 25C77 31 84 47 82 64C80 83 67 95 50 95Z"
          fill="url(#nk-oni-face)"
          stroke="#FF8A4C"
          strokeOpacity="0.55"
          strokeWidth="1.5"
        />
        <path d="M24 44L45 50L42 54L23 49Z" fill="#0D0308" />
        <path d="M76 44L55 50L58 54L77 49Z" fill="#0D0308" />
        <circle cx="35" cy="57" r="9" fill="url(#nk-ember)" />
        <circle cx="65" cy="57" r="9" fill="url(#nk-ember)" />
        <path d="M29 57Q35 52 41 57Q35 61 29 57Z" fill="#FFE7B0" />
        <path d="M59 57Q65 52 71 57Q65 61 59 57Z" fill="#FFE7B0" />
        <circle cx="35" cy="57" r="1.8" fill="#2A0A10" />
        <circle cx="65" cy="57" r="1.8" fill="#2A0A10" />
        <path d="M46 63Q50 69 54 63" stroke="#0D0308" strokeWidth="2" fill="none" />
        <path d="M30 76Q50 70 70 76Q62 88 50 89Q38 88 30 76Z" fill="#0D0308" />
        <path d="M33 76L37 85L40 75ZM67 76L63 85L60 75Z" fill="#F4EBDD" />
        <path d="M43 74L46 79L49 73ZM57 74L54 79L51 73Z" fill="#F4EBDD" />
      </symbol>

      {/* Noh masks: young woman, round faced Okame, whistling Hyottoko, old Okina */}
      <symbol id="nk-mask" viewBox="0 0 100 100">
        <path d="M50 8C72 8 80 26 80 46C80 70 67 93 50 93C33 93 20 70 20 46C20 26 28 8 50 8Z" fill="#f8efe8" />
        <path d="M50 8C72 8 80 26 80 46C80 70 67 93 50 93C62 84 70 66 70 46C70 26 64 12 50 8Z" fill="#e3d2cb" />
        <path d="M20 42C18 18 34 6 50 6C66 6 82 18 80 42C74 24 64 17 50 17C36 17 26 24 20 42Z" fill="#231430" />
        <ellipse cx="37" cy="30" rx="5" ry="2.4" fill="#b9a3ad" opacity="0.7" />
        <ellipse cx="63" cy="30" rx="5" ry="2.4" fill="#b9a3ad" opacity="0.7" />
        <path d="M29 47Q37 41 45 47Q37 51 29 47ZM71 47Q63 41 55 47Q63 51 71 47Z" fill="#231430" />
        <path d="M50 46C49 55 46 60 47 63Q50 65 53 63" stroke="#c9aea8" strokeWidth="1.8" fill="none" />
        <path d="M41 73Q46 69 50 72Q54 69 59 73Q50 81 41 73Z" fill="#c4374a" />
      </symbol>
      <symbol id="nk-okame" viewBox="0 0 100 100">
        <path d="M50 12C70 12 78 26 82 44C88 66 74 90 50 90C26 90 12 66 18 44C22 26 30 12 50 12Z" fill="#fbf2ec" />
        <path d="M50 12C70 12 78 26 82 44C88 66 74 90 50 90C66 84 76 66 72 46C68 28 62 16 50 12Z" fill="#ead8d0" />
        <path d="M17 46C14 22 32 8 50 8C68 8 86 22 83 46C78 30 66 25 50 19C34 25 22 30 17 46Z" fill="#231430" />
        <circle cx="38" cy="34" r="3.4" fill="#231430" />
        <circle cx="62" cy="34" r="3.4" fill="#231430" />
        <path d="M29 50Q37 43 45 50M55 50Q63 43 71 50" stroke="#231430" strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="29" cy="64" r="9" fill="#f2a3b4" opacity="0.65" />
        <circle cx="71" cy="64" r="9" fill="#f2a3b4" opacity="0.65" />
        <path d="M44 72Q50 67 56 72Q50 79 44 72Z" fill="#c4374a" />
      </symbol>
      <symbol id="nk-hyottoko" viewBox="0 0 100 100">
        <path d="M50 14C72 14 82 30 80 52C78 76 66 92 50 92C34 92 22 76 20 52C18 30 28 14 50 14Z" fill="#e9b995" />
        <path d="M50 14C72 14 82 30 80 52C78 76 66 92 50 92C62 84 70 70 70 52C70 32 62 18 50 14Z" fill="#cf966f" />
        <path d="M16 40C14 18 32 6 50 6C68 6 86 18 84 40C70 30 30 30 16 40Z" fill="#f6ead8" />
        <g fill="#33558f">
          <circle cx="30" cy="24" r="3.6" />
          <circle cx="44" cy="14" r="3.6" />
          <circle cx="50" cy="26" r="3.6" />
          <circle cx="60" cy="14" r="3.6" />
          <circle cx="70" cy="24" r="3.6" />
        </g>
        <path d="M27 46Q35 38 44 45M56 42Q66 36 74 45" stroke="#3a1f1a" strokeWidth="3.4" fill="none" strokeLinecap="round" />
        <circle cx="36" cy="53" r="5.4" fill="#fff8f0" />
        <circle cx="64" cy="52" r="5.4" fill="#fff8f0" />
        <circle cx="37.5" cy="54" r="2.6" fill="#231430" />
        <circle cx="65.5" cy="53" r="2.6" fill="#231430" />
        <path d="M50 52C46 60 46 66 52 66C57 66 57 60 54 54" fill="#cf966f" />
        <ellipse cx="60" cy="77" rx="9" ry="7" fill="#c4374a" />
        <ellipse cx="63" cy="77" rx="4" ry="3.2" fill="#4a0f1c" />
      </symbol>
      <symbol id="nk-okina" viewBox="0 0 100 100">
        <path d="M50 8C70 8 78 24 78 42C78 58 70 70 50 70C30 70 22 58 22 42C22 24 30 8 50 8Z" fill="#e6cda6" />
        <path d="M50 8C70 8 78 24 78 42C78 58 70 70 50 70C64 64 69 54 69 42C69 26 62 13 50 8Z" fill="#cdae80" />
        <path d="M34 20Q50 13 66 20M36 27Q50 20 64 27" stroke="#a9834f" strokeWidth="2" fill="none" strokeLinecap="round" />
        <circle cx="34" cy="33" r="7" fill="#fbf6ee" />
        <circle cx="66" cy="33" r="7" fill="#fbf6ee" />
        <path d="M27 46Q36 37 45 46M55 46Q64 37 73 46" stroke="#3a2418" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M50 42C47 50 45 54 50 55C55 54 53 50 50 42Z" fill="#bd9763" />
        <path d="M36 60Q50 68 64 60" stroke="#8f2c3a" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M36 66C38 78 44 88 50 99C56 88 62 78 64 66Q50 74 36 66Z" fill="#fbf6ee" />
        <path d="M44 72L48 90M50 73V94M56 72L52 90" stroke="#d8cdbd" strokeWidth="1.4" />
      </symbol>

      {/* Card back sigil: crescent and star inside a diamond */}
      <symbol id="nk-sigil" viewBox="0 0 100 100">
        <path d="M50 4L96 50L50 96L4 50Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M50 14L86 50L50 86L14 50Z" fill="none" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.6" />
        <path d="M58 30A22 22 0 1 0 70 66A17 17 0 1 1 58 30Z" fill="currentColor" fillOpacity="0.9" />
        <path d="M50 38C51 47 53 49 62 50C53 51 51 53 50 62C49 53 47 51 38 50C47 49 49 47 50 38Z" fill="currentColor" />
      </symbol>
    </svg>
  );
}
