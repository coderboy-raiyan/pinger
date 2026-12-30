import { jitter, median, TEST_CONFIG } from '@speedtest/shared';
import type { LatencyResult } from './types.ts';
import { request, sleep } from './util.ts';

export async function measureLatency(
  server: string,
  signal: AbortSignal,
  onProgress: (progress: number, result?: LatencyResult) => void,
): Promise<LatencyResult> {
  const { samples, warmupSamples } = TEST_CONFIG.latency;
  const times: number[] = [];
  const result = () => summarise(times);

  for (let i = -warmupSamples; i < samples; i++) {
    const ms = await roundTrip(`${server}/ping?n=${crypto.randomUUID()}`, signal);
    if (i < 0) continue;
    times.push(ms);
    onProgress(times.length / samples, times.length > 1 ? result() : undefined);
  }
  return result();
}

function summarise(samples: readonly number[]): LatencyResult {
  return { pingMs: median(samples), jitterMs: jitter(samples), samples: [...samples] };
}

/** Pings repeatedly while something else loads the connection. Failed pings are left out. */
export function probeLatency(server: string, signal: AbortSignal): { stop: () => Promise<LatencyResult | undefined> } {
  const finished = new AbortController();
  const stop = AbortSignal.any([signal, finished.signal]);
  const times: number[] = [];
  const running = (async () => {
    while (!stop.aborted) {
      try {
        times.push(await roundTrip(`${server}/ping?n=${crypto.randomUUID()}`, stop));
        await sleep(TEST_CONFIG.loadedLatencyIntervalMs, stop);
      } catch {
        if (!stop.aborted) await sleep(TEST_CONFIG.loadedLatencyIntervalMs, stop).catch(() => {});
      }
    }
  })();
  return {
    stop: async () => {
      finished.abort();
      await running.catch(() => {});
      return times.length > 1 ? summarise(times) : undefined;
    },
  };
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
