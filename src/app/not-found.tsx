import { Compass, Home } from "lucide-react";
import { Fireflies, Petals, Stars } from "@/components/art/Atmosphere";
import { Wordmark } from "@/components/brand/Wordmark";
import { GlassButton } from "@/components/ui/GlassButton";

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
      <p className="eyebrow mt-10">Error 404</p>
      <h1 className="title-xl mt-4">Lost in the mist</h1>
      <p className="lead mx-auto mt-5 max-w-md">This path leads nowhere. Follow the lantern back to the shrine.</p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <GlassButton href="/" variant="primary" size="lg" icon={<Home className="h-4 w-4" />}>
          Back home
        </GlassButton>
        <GlassButton href="/games" variant="secondary" size="lg" icon={<Compass className="h-4 w-4" />}>
          Explore games
        </GlassButton>
      </div>
      <Wordmark className="absolute bottom-8 h-4 w-auto text-ivory/30" />
    </main>
  );
}
