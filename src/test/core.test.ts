import { describe, it, expect } from "vitest";
import { classify, GestureEngine } from "../engine/gestures";
import { coordinate, Debouncer, smooth } from "../utils/math";
import { parseFeature } from "../services/places";
import type { Landmark } from "../types";
function hand(open = true): Landmark[] {
  const h = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.7, z: 0 }));
  h[0] = { x: 0.5, y: 0.9, z: 0 };
  h[9] = { x: 0.5, y: 0.65, z: 0 };
  h[4] = { x: 0.25, y: 0.65, z: 0 };
  [8, 12, 16, 20].forEach((t, i) => {
    h[t - 2] = { x: 0.4 + i * 0.08, y: 0.65, z: 0 };
    h[t] = { x: 0.4 + i * 0.08, y: open ? 0.25 : 0.76, z: 0 };
  });
  return h;
}
describe("gesture classification", () => {
  it("recognizes extended open palms and closed fists", () => {
    expect(classify(hand())).toBe("Open palm");
    expect(classify(hand(false))).toBe("Fist");
  });
  it("requires complete landmark data", () =>
    expect(classify([])).toBe("No hand"));
  it("uses pinch hysteresis", () => {
    const h = hand();
    h[4] = { ...h[8], x: h[8].x + 0.085 };
    expect(classify(h, false)).not.toBe("Pinch");
    expect(classify(h, true)).toBe("Pinch");
    h[4] = { ...h[8], x: h[8].x + 0.02 };
    expect(classify(h)).toBe("Pinch");
  });
  it("recognizes pointing without other extended fingers", () => {
    const h = hand(false);
    h[8].y = 0.25;
    expect(classify(h)).toBe("Point");
  });
  it("requires deliberate activation and stops on lost tracking", () => {
    const engine = new GestureEngine();
    expect(engine.update([hand()], 0, 1).armed).toBe(false);
    expect(engine.update([hand()], 200, 1).armed).toBe(true);
    expect(engine.update([], 300, 1)).toEqual({
      gesture: "No hand",
      motion: { dx: 0, dy: 0, zoom: 0 },
      armed: false,
    });
  });
  it("does not swipe when an open palm changes to a fist", () => {
    const engine = new GestureEngine();
    engine.update([hand()], 0, 1);
    engine.update([hand()], 200, 1);
    const fist = hand(false).map((p) => ({ ...p, x: p.x + 0.05 }));
    expect(engine.update([fist], 260, 1).motion.swipe).toBeUndefined();
  });
  it("does not point after the pointing gesture ends", () => {
    const engine = new GestureEngine();
    engine.update([hand()], 0, 1);
    engine.update([hand()], 200, 1);
    const point = hand(false);
    point[8].y = 0.25;
    engine.update([point], 220, 1);
    engine.update([point], 410, 1);
    for (let t = 500; t <= 1450; t += 100) engine.update([point], t, 1);
    expect(engine.update([hand(false)], 1510, 1).motion.point).toBeUndefined();
  });
  it("cannot move an unarmed globe", () => {
    const engine = new GestureEngine();
    const h = hand();
    h[4] = { ...h[8] };
    engine.update([h], 0, 1);
    const moved = h.map((p) => ({ ...p, x: p.x + 0.03 }));
    expect(engine.update([moved], 200, 1).motion).toEqual({
      dx: 0,
      dy: 0,
      zoom: 0,
    });
  });
});
describe("debouncing and smoothing", () => {
  it("resets candidate time on changes", () => {
    const d = new Debouncer<string>();
    expect(d.update("open", 0)).toBeUndefined();
    expect(d.update("pinch", 100)).toBeUndefined();
    expect(d.update("pinch", 270)).toBeUndefined();
    expect(d.update("pinch", 300)).toBe("pinch");
    d.reset();
    expect(d.update("open", 310)).toBeUndefined();
  });
  it("converges without overshooting", () => {
    expect(smooth(0, 10, 0.2)).toBe(2);
    expect(smooth(0, 10, 2)).toBe(10);
    expect(smooth(0, 10, -1)).toBe(0);
  });
});
describe("coordinates and geocoding", () => {
  it("formats hemispheres", () => {
    expect(coordinate(-12.34)).toBe("12.3400° S");
    expect(coordinate(77.5, false)).toBe("77.5000° E");
  });
  it("parses GeoJSON longitude before latitude", () =>
    expect(
      parseFeature({
        geometry: { coordinates: [77, 12] },
        properties: { name: "Bengaluru", country: "India" },
      }),
    ).toMatchObject({ lat: 12, lon: 77, name: "Bengaluru" }));
  it("rejects malformed or out-of-range locations", () => {
    expect(parseFeature(null)).toBeNull();
    expect(parseFeature({})).toBeNull();
    expect(
      parseFeature({ geometry: { coordinates: [0, 100] }, properties: {} }),
    ).toBeNull();
  });
});
