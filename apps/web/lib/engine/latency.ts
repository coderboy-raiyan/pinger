import { jitter, median, TEST_CONFIG } from '@speedtest/shared';
import type { LatencyResult } from './types.ts';
import { request } from './util.ts';

export async function measureLatency(
  server: string,
  signal: AbortSignal,
  onProgress: (progress: number, result?: LatencyResult) => void,
): Promise<LatencyResult> {
  const { samples, warmupSamples } = TEST_CONFIG.latency;
  const times: number[] = [];
  const result = () => ({ pingMs: median(times), jitterMs: jitter(times) });

  for (let i = -warmupSamples; i < samples; i++) {
    const ms = await roundTrip(`${server}/ping?n=${crypto.randomUUID()}`, signal);
    if (i < 0) continue;
    times.push(ms);
    onProgress(times.length / samples, times.length > 1 ? result() : undefined);
  }
  return result();
}

async function roundTrip(url: string, signal: AbortSignal): Promise<number> {
  const startedAt = performance.now();
  const res = await request(url, { signal });
  await res.text();
  const elapsed = performance.now() - startedAt;

  // The browser's own network timing leaves out time spent waiting for JavaScript to run.
  const entry = performance.getEntriesByName(url).at(-1) as PerformanceResourceTiming | undefined;
  const network = entry ? entry.responseStart - entry.requestStart : 0;
  return entry && entry.requestStart > 0 && network > 0 ? network : elapsed;
}
