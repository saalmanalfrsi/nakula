import { MONOGRAM_PATH, MONOGRAM_VIEWBOX, WORDMARK_PATH, WORDMARK_VIEWBOX } from "./paths";

interface Props {
  className?: string;
  title?: string;
}

/** The NAKULA wordmark. The word itself is the whole logo. */
export function Wordmark({ className, title = "NAKULA" }: Props) {
  return (
    <svg viewBox={WORDMARK_VIEWBOX} className={className} role="img" aria-label={title}>
      <path d={WORDMARK_PATH} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

/** Outlines per letter, left to right. A counter (the hole in an A) starts inside its letter. */
const LETTERS: string[] = (() => {
  const parts = WORDMARK_PATH.split(/(?=M)/).map((d) => {
    const xs = (d.match(/-?\d*\.?\d+/g) ?? []).map(Number).filter((_, i) => i % 2 === 0);
    return { d, min: Math.min(...xs), max: Math.max(...xs) };
  });
  const outlines = parts.filter((p) => !parts.some((o) => o !== p && o.min < p.min && o.max > p.max && p.max - p.min < 60));
  return outlines
    .sort((a, b) => a.min - b.min)
    .map((o) => [o, ...parts.filter((p) => p !== o && !outlines.includes(p) && p.min > o.min && p.max < o.max)].map((p) => p.d).join(""));
})();

/** The wordmark with each letter rising on its own. Decorative; pair it with real text. */
export function RisingWordmark({ className }: { className?: string }) {
  return (
    <svg viewBox={WORDMARK_VIEWBOX} className={className} aria-hidden>
      {LETTERS.map((d, i) => (
        <path key={i} d={d} fill="currentColor" fillRule="evenodd" className="hero-letter" style={{ "--i": i, transformBox: "fill-box" } as React.CSSProperties} />
      ))}
    </svg>
  );
}

/** The N monogram, used for the favicon and compact spaces. */
export function Monogram({ className, title = "NAKULA" }: Props) {
  return (
    <svg viewBox={MONOGRAM_VIEWBOX} className={className} role="img" aria-label={title}>
      <path d={MONOGRAM_PATH} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
