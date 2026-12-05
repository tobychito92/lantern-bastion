/** Preparation uses wall time, never the combat speed multiplier. */
export const FIRST_WAVE_SECONDS = 14;
export const INTERMISSION_SECONDS = 9;

export class WaveClock {
  remaining = 0;
  duration = 0;

  prepare(seconds: number): void {
    this.duration = this.remaining = seconds;
  }

  clear(): void {
    this.prepare(0);
  }

  advance(deltaSeconds: number): boolean {
    if (this.remaining <= 0 || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return false;
    this.remaining = Math.max(0, this.remaining - deltaSeconds);
    return this.remaining === 0;
  }
}
