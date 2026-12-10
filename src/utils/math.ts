export const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
export const smooth = (current: number, target: number, factor = 0.22) =>
  current + (target - current) * clamp(factor, 0, 1);
export const coordinate = (value: number, latitude = true) =>
  `${Math.abs(value).toFixed(4)}° ${latitude ? (value < 0 ? "S" : "N") : value < 0 ? "W" : "E"}`;
export class Debouncer<T> {
  private candidate: T | undefined;
  private since = 0;
  private stable: T | undefined;
  update(value: T, time: number, delay = 180) {
    if (value !== this.candidate) {
      this.candidate = value;
      this.since = time;
    }
    if (time - this.since >= delay) this.stable = value;
    return this.stable;
  }
  reset() {
    this.candidate = undefined;
    this.stable = undefined;
    this.since = 0;
  }
}
