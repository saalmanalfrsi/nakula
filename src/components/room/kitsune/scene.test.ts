import { describe, expect, it } from "vitest";
import { FIG_W, layoutScene, toScreen } from "./scene";

/** Screens the room is checked on: phones upright and on their side, a small phone, a laptop. */
const SCREENS = [
  { w: 390, h: 844, top: 118, rim: 700 },
  { w: 375, h: 667, top: 118, rim: 540 },
  { w: 844, h: 390, top: 64, rim: 330 },
  { w: 1440, h: 810, top: 122, rim: 690 },
];

describe("the Kitsune room", () => {
  for (const s of SCREENS) {
    for (let guests = 1; guests <= 7; guests++) {
      it(`seats ${guests} round the table on ${s.w}x${s.h}`, () => {
        const sc = layoutScene({ ...s, guests });
        expect(sc.seats).toHaveLength(guests);
        // In turn order from your left, none of them on your side of the table.
        for (let i = 1; i < guests; i++) expect(sc.seats[i].phi).toBeGreaterThan(sc.seats[i - 1].phi);
        for (const seat of sc.seats) expect(Math.abs(seat.phi)).toBeLessThanOrEqual((80 * Math.PI) / 180 + 1e-9);
        // Everyone's middle, where their cards are, is on screen.
        for (const seat of sc.seats) {
          const at = toScreen(sc, seat.x, sc.yF, seat.z);
          expect(at.x).toBeGreaterThan(0);
          expect(at.x).toBeLessThan(s.w);
        }
        // The near edge of the table meets the screen where it was asked to.
        expect(toScreen(sc, 0, sc.yT, sc.zc + sc.R).y).toBeCloseTo(s.rim, 0);
      });
    }

    it(`keeps everyone whole on a wide screen, ${s.w}x${s.h}`, () => {
      if (s.w <= s.h * 1.25) return;
      const sc = layoutScene({ ...s, guests: 7 });
      for (const seat of sc.seats) {
        const at = toScreen(sc, seat.x, sc.yF, seat.z);
        const half = (FIG_W / 2) * sc.u * at.s * 0.8;
        expect(at.x - half).toBeGreaterThanOrEqual(0);
        expect(at.x + half).toBeLessThanOrEqual(s.w);
      }
    });
  }

  it("draws a level table that shrinks with distance", () => {
    const sc = layoutScene({ w: 390, h: 844, top: 118, rim: 700, guests: 3 });
    const near = toScreen(sc, sc.R, sc.yT, sc.zc + sc.R);
    const far = toScreen(sc, sc.R, sc.yT, sc.zc - sc.R);
    expect(far.s).toBeLessThan(near.s);
    expect(far.y).toBeLessThan(near.y);
    // Things above the eye stay above it: everything converges on the horizon.
    expect(toScreen(sc, 0, sc.hz, -1e7).y).toBeCloseTo(sc.hz, 3);
  });
});
