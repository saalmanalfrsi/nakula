import { Fireflies, Petals, Stars } from "@/components/art/Atmosphere";
import { Wordmark } from "@/components/brand/Wordmark";
import { NotFoundBody } from "@/components/site/NotFoundBody";

export default function NotFound() {
  return (
    <main className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden bg-[radial-gradient(120%_90%_at_50%_0%,#39235C,#100B20_70%)] px-6 text-center">
      <Stars count={60} seed={404} />
      <Fireflies count={12} seed={8} />
      <Petals count={12} seed={4} />
      <div className="relative">
        <div className="absolute -inset-16 rounded-full bg-gold/10 blur-3xl" aria-hidden />
        <svg viewBox="0 0 100 100" className="anim-float relative mx-auto h-28 w-28" aria-hidden>
          <use href="#nk-lantern" />
        </svg>
      </div>
      <NotFoundBody />
      <Wordmark className="absolute bottom-8 h-4 w-auto text-ivory/30" />
    </main>
  );
}
