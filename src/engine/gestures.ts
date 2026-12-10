import type { Gesture, Landmark, Motion } from "../types";
import { clamp, Debouncer, smooth } from "../utils/math";
export const distance = (a: Landmark, b: Landmark) =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export function classify(hand: Landmark[], wasPinched = false): Gesture {
  if (hand.length !== 21) return "No hand";
  const scale = distance(hand[0], hand[9]);
  const pinch = distance(hand[4], hand[8]) / Math.max(scale, 0.01);
  if (pinch < (wasPinched ? 0.42 : 0.3)) return "Pinch";
  const extended = [8, 12, 16, 20].map(
    (t) => distance(hand[t], hand[0]) > distance(hand[t - 2], hand[0]) * 1.15,
  );
  if (extended.every(Boolean)) return "Open palm";
  if (extended[0] && !extended[1] && !extended[2] && !extended[3])
    return "Point";
  if (extended.every((v) => !v)) return "Fist";
  return "Hold steady";
}
export class GestureEngine {
  private debounce = new Debouncer<Gesture>();
  private previous: { x: number; y: number; gap: number; time: number } | null =
    null;
  private activeUntil = 0;
  private pinch = false;
  private dx = 0;
  private dy = 0;
  private dwell = 0;
  private lastSwipe = 0;
  reset() {
    this.previous = null;
    this.activeUntil = 0;
    this.pinch = false;
    this.dx = 0;
    this.dy = 0;
    this.dwell = 0;
    this.debounce.reset();
  }
  update(
    hands: Landmark[][],
    now: number,
    sensitivity: number,
  ): { gesture: Gesture; motion: Motion; armed: boolean } {
    if (!hands.length) {
      this.reset();
      return {
        gesture: "No hand",
        motion: { dx: 0, dy: 0, zoom: 0 },
        armed: false,
      };
    }
    const h = hands[0];
    const raw = hands.length === 2 ? "Two hands" : classify(h, this.pinch);
    this.pinch = raw === "Pinch";
    const gesture = this.debounce.update(raw, now) || "Hold steady";
    if (gesture === "Open palm" && raw === "Open palm")
      this.activeUntil = now + 6000;
    if (gesture === "Fist") this.activeUntil = 0;
    const armed = now < this.activeUntil;
    const x = 1 - h[9].x,
      y = h[9].y;
    const gap =
      hands.length === 2 ? distance(h[9], hands[1][9]) : distance(h[4], h[8]);
    const prev = this.previous;
    let motion: Motion = { dx: 0, dy: 0, zoom: 0 };
    if (armed && prev && now - prev.time < 200) {
      const dead = (n: number) =>
        Math.abs(n) < 0.003 ? 0 : clamp(n, -0.04, 0.04);
      if (gesture !== raw || (raw !== "Pinch" && raw !== "Two hands")) {
        this.dx = 0;
        this.dy = 0;
      }
      this.dx = smooth(this.dx, dead(x - prev.x));
      this.dy = smooth(this.dy, dead(y - prev.y));
      if (gesture === "Pinch" && raw === "Pinch")
        motion = {
          dx: this.dx * sensitivity,
          dy: this.dy * sensitivity,
          zoom: clamp(gap - prev.gap, -0.015, 0.015) * sensitivity,
        };
      if (gesture === "Two hands" && raw === "Two hands" && hands.length === 2)
        motion.zoom = clamp(gap - prev.gap, -0.06, 0.06) * sensitivity * 3;
      if (
        gesture === "Open palm" &&
        raw === "Open palm" &&
        Math.abs(x - prev.x) > 0.035 &&
        now - this.lastSwipe > 1100
      ) {
        motion.swipe = Math.sign(x - prev.x);
        this.lastSwipe = now;
      }
      if (gesture === "Point" && raw === "Point") {
        if (Math.hypot(x - prev.x, y - prev.y) < 0.009) {
          if (!this.dwell) this.dwell = now;
          if (now - this.dwell > 1000) {
            motion.point = { x: 1 - h[8].x, y: h[8].y };
            this.dwell = now + 1500;
          }
        } else this.dwell = 0;
      } else this.dwell = 0;
    }
    this.previous = { x, y, gap, time: now };
    return { gesture, motion, armed };
  }
}
