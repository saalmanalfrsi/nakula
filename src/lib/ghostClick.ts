/**
 * A press and hold can outlive its own screen: the next one is already up when
 * the finger lifts, and the browser then clicks whatever sits under it. Call
 * this when such a press completes. That click is dropped; a fresh press ends
 * the guard.
 */
export function ignoreRelease(): void {
  const end = () => {
    window.removeEventListener("click", drop, true);
    window.removeEventListener("pointerdown", end, true);
  };
  const drop = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    end();
  };
  window.addEventListener("click", drop, true);
  window.addEventListener("pointerdown", end, true);
}
