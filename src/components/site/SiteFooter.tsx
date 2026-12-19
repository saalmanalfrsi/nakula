"use client";

import { useInView } from "motion/react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { createWater, MAX_RINGS, type Lamp, type Ring } from "@/components/valley/lakeWater";
import { STRIPS } from "@/components/valley/tiles";
import { useGames } from "@/lib/games/useGames";
import { defineCopy, useCopy } from "@/lib/i18n";
import { playSound } from "@/lib/sound";
import { useCalmMotion } from "@/lib/useCalmMotion";

const COPY = defineCopy({
  en: { nav: "Lanterns on the lake", champions: "Winners", about: "About" },
  id: { nav: "Lentera di danau", champions: "Juara", about: "Tentang" },
});

/** Where each lantern rests, as a share of the lake: wide screens, then tall ones. */
const BERTHS: { wide: [number, number]; tall: [number, number] }[] = [
  { wide: [0.09, 0.72], tall: [0.17, 0.42] },
  { wide: [0.23, 0.89], tall: [0.5, 0.47] },
  { wide: [0.37, 0.73], tall: [0.83, 0.42] },
  { wide: [0.5, 0.9], tall: [0.17, 0.64] },
  { wide: [0.63, 0.73], tall: [0.5, 0.66] },
  { wide: [0.77, 0.89], tall: [0.83, 0.64] },
  { wide: [0.91, 0.72], tall: [0.5, 0.85] },
];

/**
 * The road ends at a lake. The name floats on it as light, and the site links
 * are paper lanterns that drift, bump into ripples and find their way back.
 */
export function SiteFooter() {
  const t = useCopy(COPY);
  const games = useGames();
  const calm = useCalmMotion();
  const lake = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const boats = useRef<(HTMLAnchorElement | null)[]>([]);
  const visible = useInView(lake, { margin: "120px" });

  useEffect(() => {
    const el = lake.current;
    const cv = canvas.current;
    if (!el || !cv || !visible) return;
    const water = createWater(cv);
    const rings: Ring[] = [];
    const body = BERTHS.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }));
    let w = 0;
    let h = 0;
    let homes: { x: number; y: number; r: number }[] = [];

    const fit = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      const tall = w < 768 || w < h;
      homes = BERTHS.map((b, i) => {
        const [x, y] = tall ? b.tall : b.wide;
        return { x: x * w, y: y * h, r: (boats.current[i]?.offsetWidth ?? 130) * 0.5 };
      });
      const nw = Math.min(w * (tall ? 0.9 : 0.84), 1500);
      water?.resize(w, h, Math.min(window.devicePixelRatio || 1, tall ? 2 : 1.5), {
        x: (w - nw) / 2,
        y: h * (tall ? 0.12 : 0.13),
        w: nw,
        h: nw * (tall ? 0.26 : 0.19),
      });
    };
    const ripple = (x: number, y: number, power: number) => {
      if (rings.length >= MAX_RINGS) rings.shift();
      rings.push({ x, y, age: 0, power });
    };
    const lamps = (): Lamp[] => homes.map((m, i) => ({ x: m.x + body[i].x, y: m.y + body[i].y, r: m.r }));

    fit();
    if (calm) {
      const still = () => {
        fit();
        water?.draw(4, [], lamps());
      };
      still();
      window.addEventListener("resize", still);
      return () => {
        window.removeEventListener("resize", still);
        water?.dispose();
      };
    }

    let px = -999;
    let py = -999;
    const local = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const onMove = (e: PointerEvent) => {
      const [x, y] = local(e);
      if (Math.hypot(x - px, y - py) < 46) return;
      px = x;
      py = y;
      ripple(x, y, 0.55);
    };
    const onDown = (e: PointerEvent) => {
      const [x, y] = local(e);
      ripple(x, y, 1.5);
    };
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("resize", fit);

    let frame = 0;
    let last = performance.now();
    let lap = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const time = now / 1000;
      for (let i = rings.length - 1; i >= 0; i--) {
        rings[i].age += dt;
        if (rings[i].age > 4) rings.splice(i, 1);
      }
      body.forEach((b, i) => {
        const home = homes[i];
        // Each ring shoves a lantern once, as its front passes underneath.
        for (const r of rings) {
          const dx = home.x + b.x - r.x;
          const dy = (home.y + b.y - r.y) * 2.5;
          const dist = Math.hypot(dx, dy) + 0.01;
          const front = Math.abs(dist - r.age * 150);
          if (front < 34) {
            const push = (1 - front / 34) * r.power * Math.exp(-r.age * 1.1) * 260 * dt;
            b.vx += (dx / dist) * push;
            b.vy += (dy / dist) * push * 0.4;
          }
        }
        b.vx += (Math.sin(time * 0.31 + i * 1.9) * 9 - b.x * 0.9 - b.vx * 0.9) * dt;
        b.vy += (Math.cos(time * 0.43 + i * 2.6) * 4 - b.y * 1.1 - b.vy * 0.9) * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        const bob = Math.sin(time * 1.2 + i * 1.4) * 2.4;
        const boat = boats.current[i];
        if (boat) boat.style.transform = `translate3d(${b.x.toFixed(2)}px, ${(b.y + bob).toFixed(2)}px, 0)`;
      });
      // Now and then a lantern dips and leaves a ring of its own.
      if (time > lap) {
        const i = Math.floor(time) % homes.length;
        ripple(homes[i].x + body[i].x, homes[i].y + body[i].y, 0.5);
        lap = time + 1.7;
      }
      water?.draw(time % 600, rings, lamps());
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", fit);
      water?.dispose();
    };
  }, [visible, calm]);

  const links = [...games.map((g) => ({ href: g.href, label: g.title })), { href: "/leaderboard", label: t.champions }, { href: "/about", label: t.about }];
  return (
    <footer ref={lake} className="lake">
      <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
      <nav aria-label={t.nav}>
        <ul>
          {links.map((l, i) => (
            <li
              key={l.href}
              className="lake-berth"
              style={
                {
                  "--wx": BERTHS[i].wide[0],
                  "--wy": BERTHS[i].wide[1],
                  "--tx": BERTHS[i].tall[0],
                  "--ty": BERTHS[i].tall[1],
                  "--lag": `${i * -0.7}s`,
                } as React.CSSProperties
              }
            >
              <Link
                ref={(node) => {
                  boats.current[i] = node;
                }}
                href={l.href}
                className="lantern"
                onClick={() => playSound("tap")}
              >
                <span className="lantern-paper" style={{ "--len": Math.max(6, ...l.label.split(" ").map((s) => s.length)) } as React.CSSProperties}>
                  {l.label}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div aria-hidden className="lake-reeds" style={{ backgroundImage: STRIPS.reeds }} />
      <p className="lake-mark">© 2026 NAKULA</p>
    </footer>
  );
}
