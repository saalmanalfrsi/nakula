/** A hanging scroll that unrolls. Its box keeps the full height, so nothing below it jumps. */
export function HangingScroll({ dark = false, children }: { dark?: boolean; children: React.ReactNode }) {
  return (
    <div className="kake" data-dark={dark || undefined}>
      <span aria-hidden className="kake-cord" />
      <span aria-hidden className="kake-rod" />
      <div className="kake-roll">
        <div className="kake-paper">{children}</div>
      </div>
      <span aria-hidden className="kake-rod" />
    </div>
  );
}
