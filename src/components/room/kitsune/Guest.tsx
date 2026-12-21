import { maskId } from "@/components/games/kitsune/parts";

/**
 * Someone kneeling at the table in a festival kimono, wearing their mask and
 * holding their cards fanned, backs toward you. Drawn on a 240 by 300 grid
 * with the floor at the bottom; the table top cuts across at y 190.
 */

interface Look {
  kimono: string;
  /** The lining that shows at the cuffs and the collar. */
  lining: string;
  obi: string;
  cord: string;
  cushion: string;
  pattern: string;
  hair: 0 | 1 | 2 | 3;
  /** Hairpin, headband or ribbon. */
  accent: string;
}

const LOOKS: Look[] = [
  { kimono: "#2b3f7a", lining: "#e7c58a", obi: "#c8963e", cord: "#c4202e", cushion: "#6a1f2e", pattern: "nk-pat-fox", hair: 0, accent: "#e0525a" },
  { kimono: "#6e2140", lining: "#f2d6b8", obi: "#efe2c6", cord: "#2c5db2", cushion: "#22305e", pattern: "nk-pat-back", hair: 1, accent: "#e7c58a" },
  { kimono: "#35593a", lining: "#e9c9a0", obi: "#b3262f", cord: "#e7c58a", cushion: "#432a63", pattern: "nk-pat-green", hair: 2, accent: "#f6ead8" },
  { kimono: "#55307a", lining: "#f0c27a", obi: "#d9a441", cord: "#1d6b5a", cushion: "#6b2c1f", pattern: "nk-pat-fox", hair: 3, accent: "#33925a" },
  { kimono: "#8c4220", lining: "#f6e3c4", obi: "#233b6b", cord: "#efe2c6", cushion: "#28402c", pattern: "nk-pat-back", hair: 1, accent: "#cf3a40" },
  { kimono: "#1d5c66", lining: "#f3d2b0", obi: "#d24a50", cord: "#f6ead8", cushion: "#4a2140", pattern: "nk-pat-red", hair: 0, accent: "#e6a72c" },
  { kimono: "#3a3346", lining: "#e7c58a", obi: "#c6383f", cord: "#e7c58a", cushion: "#20334f", pattern: "nk-pat-fox", hair: 2, accent: "#c6383f" },
  { kimono: "#7a1d24", lining: "#f6e3c4", obi: "#1f2a4a", cord: "#e6a72c", cushion: "#2a3d2a", pattern: "nk-pat-red", hair: 3, accent: "#f6ead8" },
];

/** The same look for the same player on every phone. */
export function lookOf(id: string): number {
  let h = 7;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % LOOKS.length;
}

const TORSO = "M120 95C108 95 99 98 89 103C73 110 62 121 59 137L55 232H185L181 137C178 121 167 110 151 103C141 98 132 95 120 95Z";
const SLEEVE_L = "M66 118C53 127 47 146 46 170C45 196 47 218 53 236H97C99 222 100 208 101 196L105 191C107 183 104 176 97 172C88 166 82 152 80 136Z";
const SLEEVE_R = "M174 118C187 127 193 146 194 170C195 196 193 218 187 236H143C141 222 140 208 139 196L135 191C133 183 136 176 143 172C152 166 158 152 160 136Z";
const LAP = "M32 293C28 262 42 232 68 214C92 203 148 203 172 214C198 232 212 262 208 293Z";

function Hair({ style, accent }: { style: Look["hair"]; accent: string }) {
  const cap = "M80 58C76 30 94 11 120 11C146 11 164 30 160 58C159 64 157 70 154 74H86C83 70 81 64 80 58Z";
  switch (style) {
    case 0:
      // Hair up in a bun with a pin through it.
      return (
        <>
          <circle cx="120" cy="13" r="14" fill="url(#nk-fig-hair)" />
          <path d={cap} fill="url(#nk-fig-hair)" />
          <path d="M98 6L146 20" stroke="#e7c58a" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="146" cy="20" r="4.5" fill={accent} />
          <circle cx="146" cy="20" r="1.8" fill="#fff2d8" />
        </>
      );
    case 1:
      // Straight cut to the jaw.
      return <path d="M78 60C74 29 93 9 120 9C147 9 166 29 162 60C161 76 160 88 158 96H82C80 88 79 76 78 60Z" fill="url(#nk-fig-hair)" />;
    case 2:
      // A cloth band tied round the head, its ends at the side.
      return (
        <>
          <path d={cap} fill="url(#nk-fig-hair)" />
          <path d="M81 33Q120 21 159 33L160 42Q120 30 80 42Z" fill={accent} />
          <path d="M158 35L172 28L170 40ZM158 38L174 46L163 48Z" fill={accent} />
        </>
      );
    default:
      // Tied back in a long tail over one shoulder.
      return (
        <>
          <path d="M146 54C162 66 166 92 160 118C158 126 152 130 148 126C152 104 150 80 140 62Z" fill="url(#nk-fig-hair)" />
          <path d={cap} fill="url(#nk-fig-hair)" />
          <path d="M140 60L152 58L150 68Z" fill={accent} />
        </>
      );
  }
}

/** The fan of cards a player holds, backs toward you. At most nine are drawn. */
function Fan({ count }: { count: number }) {
  const n = Math.min(count, 9);
  const spread = n > 1 ? Math.min(70, 10 * (n - 1)) : 0;
  return (
    <g className="kit-fan">
      {Array.from({ length: n }, (_, i) => {
        const a = n > 1 ? -spread / 2 + (spread * i) / (n - 1) : 0;
        return (
          <g key={i} transform={`translate(120 189) rotate(${a.toFixed(1)})`}>
            <rect x="-15" y="-46" width="30" height="44" rx="3.5" fill="#3a1b5e" stroke="#0e0619" strokeWidth="1" />
            <rect x="-12" y="-43" width="24" height="38" rx="2" fill="none" stroke="#e7c58a" strokeOpacity=".8" strokeWidth="1.1" />
            <path d="M0 -31L5 -24L0 -17L-5 -24Z" fill="#e7c58a" opacity=".85" />
          </g>
        );
      })}
    </g>
  );
}

export function Guest({ id, mask, count }: { id: string; mask: number; count: number }) {
  const k = LOOKS[lookOf(id)];
  return (
    <svg viewBox="0 0 240 300" className="kit-guest-art" aria-hidden>
      {/* Cushion and lap: only those beside the table show them. */}
      <path d="M26 268Q120 258 214 268L224 291Q120 300 16 291Z" fill={k.cushion} />
      <path d="M16 291Q120 300 224 291L223 297Q120 306 17 297Z" fill="#05020c" opacity=".55" />
      <path d={LAP} fill={k.kimono} />
      <path d={LAP} fill="url(#nk-fig-shade)" />
      {/* The front panel folds over from the obi to the knees; the knees catch the light. */}
      <path d="M116 200C112 232 106 262 102 292" stroke="#05020c" strokeOpacity=".4" strokeWidth="2.2" fill="none" />
      <path d="M58 244C66 232 80 224 96 221M182 244C174 232 160 224 144 221" stroke="#ffd6a0" strokeOpacity=".22" strokeWidth="3" fill="none" strokeLinecap="round" />

      <Hair style={maskId(mask) === "nk-hyottoko" ? 1 : k.hair} accent={k.accent} />
      <path d="M109 80H131V106H109Z" fill="url(#nk-fig-skin)" />

      <path d={TORSO} fill={k.kimono} />
      <path d={TORSO} fill={`url(#${k.pattern})`} opacity=".9" />
      {/* Collar: the white under robe in a V, the left panel over the right. */}
      <path d="M104 99L136 99L121 150Z" fill="#f4ead8" />
      <path d="M99 101L106 99L124 148L119 158Z" fill={k.lining} />
      <path d="M141 99L134 99L104 176L113 178Z" fill={k.lining} />
      <path d="M58 170H182V198H57Z" fill={k.obi} />
      <path d="M57 183H183" stroke={k.cord} strokeWidth="3" />
      <path d={TORSO} fill="url(#nk-fig-shade)" />
      <path d={TORSO} fill="url(#nk-fig-side)" />

      {[SLEEVE_L, SLEEVE_R].map((d) => (
        <g key={d}>
          <path d={d} fill={k.kimono} />
          <path d={d} fill={`url(#${k.pattern})`} opacity=".9" />
          <path d={d} fill="url(#nk-fig-shade)" />
        </g>
      ))}
      {/* Where the arms fold in over the body. */}
      <path d="M80 138C83 154 89 166 97 172M160 138C157 154 151 166 143 172" stroke="#05020c" strokeOpacity=".4" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {/* Moonlight from the open door behind catches the shoulders. */}
      <path d="M62 128C64 116 74 108 89 103M178 128C176 116 166 108 151 103" stroke="#bcd0ff" strokeOpacity=".45" strokeWidth="2.2" fill="none" strokeLinecap="round" />

      {count > 0 && (
        <>
          <Fan count={count} />
          {/* Both arms come in to the fist that grips the foot of the fan, its fingers curled round toward you. */}
          <path d="M97 177C102 182 105 188 106 196M143 177C138 182 135 188 134 196" stroke={k.lining} strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <path
            d="M105 190C105 184 107 182 110 182C111 180 114 180 115.5 181.5C117 179.5 120 179.5 121.5 181.5C123 179.5 126 179.5 127.5 181.5C129 180 132 180.5 133 183C135 185 135 188 134 192C133 196 129 199 123 199H114C108 199 105 196 105 190Z"
            fill="#e8bc97"
          />
          <path d="M106 193C108 197 111 199 115 199H123C128 199 132 197 133.6 193.5C129 195.5 112 195.5 106 193Z" fill="#b9826a" opacity=".55" />
          <path d="M115.5 182.5V189M121.5 182.5V189.5M127.5 182.5V189" stroke="#a8705a" strokeOpacity=".6" strokeWidth="1.1" strokeLinecap="round" />
        </>
      )}

      <use href={`#${maskId(mask)}`} x="83" y="15" width="74" height="74" />
    </svg>
  );
}

/** A cushion waiting for someone. */
export function EmptySeat() {
  return (
    <svg viewBox="0 0 240 300" className="kit-guest-art" aria-hidden>
      <path d="M26 268Q120 258 214 268L224 291Q120 300 16 291Z" fill="#3b2a52" />
      <path d="M16 291Q120 300 224 291L223 297Q120 306 17 297Z" fill="#05020c" opacity=".55" />
      <path d="M118 272Q120 268 122 272Q120 276 118 272Z" fill="#e7c58a" opacity=".6" />
    </svg>
  );
}
