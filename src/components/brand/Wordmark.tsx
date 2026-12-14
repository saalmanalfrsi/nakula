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

/** The N monogram, used for the favicon and compact spaces. */
export function Monogram({ className, title = "NAKULA" }: Props) {
  return (
    <svg viewBox={MONOGRAM_VIEWBOX} className={className} role="img" aria-label={title}>
      <path d={MONOGRAM_PATH} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
