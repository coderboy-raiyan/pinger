import { TEST_CONFIG } from './config.ts';

/** Cumulative bytes transferred at a moment in time (ms). */
export interface Sample {
  t: number;
  bytes: number;
}

export function median(values: readonly number[]): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** Mean absolute difference between consecutive latency samples. */
export function jitter(values: readonly number[]): number {
  if (values.length < 2) return NaN;
  let sum = 0;
  for (let i = 1; i < values.length; i++) sum += Math.abs(values[i]! - values[i - 1]!);
  return sum / (values.length - 1);
}

export function toMbps(bytes: number, ms: number): number {
  return ms > 0 ? (bytes * 8) / (ms * 1000) : NaN;
}

/** Cumulative bytes at time t, interpolated between the surrounding samples. */
function bytesAt(samples: readonly Sample[], t: number): number {
  const next = samples.findIndex((s) => s.t >= t);
  if (next === -1) return samples.at(-1)!.bytes;
  if (next === 0) return samples[0]!.bytes;
  const a = samples[next - 1]!;
  const b = samples[next]!;
  return a.bytes + ((b.bytes - a.bytes) * (t - a.t)) / (b.t - a.t);
}

/** Average speed after the warm-up period. NaN until there is something to measure. */
export function throughputMbps(samples: readonly Sample[]): number {
  const first = samples[0];
  const last = samples.at(-1);
  if (!first || !last || last.t <= first.t) return NaN;
  const { warmupMs, warmupMaxFraction } = TEST_CONFIG.throughput;
  const from = first.t + Math.min(warmupMs, (last.t - first.t) * warmupMaxFraction);
  return toMbps(last.bytes - bytesAt(samples, from), last.t - from);
}

/** True once the most recent windows, all after warm-up, agree with each other. */
export function isStable(samples: readonly Sample[]): boolean {
  const { warmupMs, stableWindows, stableWindowMs, stableTolerance } = TEST_CONFIG.throughput;
  const first = samples[0];
  const last = samples.at(-1);
  if (!first || !last) return false;
  const start = last.t - stableWindows * stableWindowMs;
  if (start < first.t + warmupMs) return false;

  const rates: number[] = [];
  for (let i = 0; i < stableWindows; i++) {
    const from = start + i * stableWindowMs;
    rates.push(bytesAt(samples, from + stableWindowMs) - bytesAt(samples, from));
  }
  const mean = rates.reduce((a, b) => a + b, 0) / rates.length;
  return mean > 0 && (Math.max(...rates) - Math.min(...rates)) / mean <= stableTolerance;
}

/** Size of the next request, aiming for targetRequestMs at the speed just seen on this stream. */
export function nextRequestBytes(previousBytes: number, previousMs: number): number {
  const { minRequestBytes, maxRequestBytes, targetRequestMs } = TEST_CONFIG.throughput;
  const ideal = (previousBytes / Math.max(previousMs, 1)) * targetRequestMs;
  // Grow at most 4x per step so one lucky request cannot overshoot.
  return Math.round(Math.min(Math.max(Math.min(ideal, previousBytes * 4), minRequestBytes), maxRequestBytes));
}

/** Percentage lost. NaN if too few packets got through to tell. */
export function lossPercent(expected: number, received: number): number {
  return expected >= TEST_CONFIG.packetLoss.minPackets ? ((expected - received) / expected) * 100 : NaN;
}

/** The value below which p percent of the values fall, interpolated. NaN if there are none. */
export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const at = ((sorted.length - 1) * p) / 100;
  const low = Math.floor(at);
  const high = Math.ceil(at);
  return sorted[low]! + (sorted[high]! - sorted[low]!) * (at - low);
}

export type QualityUse = keyof typeof TEST_CONFIG.quality;
export type QualityInput = Partial<Record<'download' | 'upload' | 'loadedPing' | 'jitter' | 'loss', number>>;

/** For these, a smaller number is better. */
const LOWER_IS_BETTER = new Set(['loadedPing', 'jitter', 'loss']);

/** 1 to 5 stars. Undefined if a measurement the score needs is missing, rather than a guess. */
export function qualityStars(use: QualityUse, input: QualityInput): number | undefined {
  let stars = 5;
  for (const [metric, levels] of Object.entries(TEST_CONFIG.quality[use])) {
    const value = input[metric as keyof QualityInput];
    if (value === undefined || Number.isNaN(value)) return undefined;
    const met = (levels as readonly number[]).filter((level) =>
      LOWER_IS_BETTER.has(metric) ? value <= level : value >= level,
    ).length;
    stars = Math.min(stars, 1 + met);
  }
  return stars;
}
