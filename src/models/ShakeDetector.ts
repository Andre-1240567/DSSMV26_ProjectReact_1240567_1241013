/**
 * Pure TypeScript shake detection rules (US6 AC01/AC02).
 * Receives accelerometer samples (in g) and decides when a deliberate shake happened.
 * No expo-sensors dependency so it can be unit-tested with synthetic samples.
 */

export interface ShakeDetectorOptions {
  /** Number of distinct peaks above the threshold needed to trigger. */
  peaksRequired?: number;
  /** Time window (ms) in which those peaks must happen. */
  windowMs?: number;
  /** Minimum time (ms) between two triggers. */
  cooldownMs?: number;
}

export function accelerationMagnitude(x: number, y: number, z: number): number {
  return Math.sqrt(x * x + y * y + z * z);
}

export class ShakeDetector {
  private readonly peaksRequired: number;
  private readonly windowMs: number;
  private readonly cooldownMs: number;

  private peakTimestamps: number[] = [];
  private wasAboveThreshold = false;
  private lastTriggerAt = Number.NEGATIVE_INFINITY;

  constructor(
    private threshold: number,
    { peaksRequired = 2, windowMs = 900, cooldownMs = 1200 }: ShakeDetectorOptions = {}
  ) {
    this.peaksRequired = peaksRequired;
    this.windowMs = windowMs;
    this.cooldownMs = cooldownMs;
  }

  setThreshold(threshold: number): void {
    this.threshold = threshold;
    this.reset();
  }

  reset(): void {
    this.peakTimestamps = [];
    this.wasAboveThreshold = false;
  }

  /**
   * Feeds one sample. Returns true when it completes a shake.
   * A peak is counted only when the magnitude crosses the threshold upwards,
   * so one long spike spread over several samples counts once.
   */
  onSample(x: number, y: number, z: number, timestampMs: number): boolean {
    const isAbove = accelerationMagnitude(x, y, z) > this.threshold;
    const isNewPeak = isAbove && !this.wasAboveThreshold;
    this.wasAboveThreshold = isAbove;

    if (!isNewPeak || timestampMs - this.lastTriggerAt < this.cooldownMs) {
      return false;
    }

    this.peakTimestamps = this.peakTimestamps.filter((t) => timestampMs - t <= this.windowMs);
    this.peakTimestamps.push(timestampMs);

    if (this.peakTimestamps.length >= this.peaksRequired) {
      this.lastTriggerAt = timestampMs;
      this.peakTimestamps = [];
      return true;
    }
    return false;
  }
}
