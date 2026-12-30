import { isStable, median, nextRequestBytes, TEST_CONFIG, throughputMbps, toMbps, type Sample, type UploadStats } from '@speedtest/shared';
import type { SizeGroup, SpeedResult } from './types.ts';
import { request, sleep } from './util.ts';

type OnProgress = (progress: number, result?: SpeedResult) => void;

export type Direction = 'download' | 'upload';

/**
 * Times single requests of fixed sizes, one after another. These include the round trip,
 * so small sizes read lower than the headline speed, as short transfers really are.
 */
export async function measureSizes(
  session: string,
  direction: Direction,
  signal: AbortSignal,
  onProgress: (progress: number, groups: SizeGroup[]) => void,
): Promise<{ groups: SizeGroup[]; usedBytes: number }> {
  const { steps, maxDurationMs, slowRequestMs } = TEST_CONFIG.sizes;
  const outOfTime = AbortSignal.timeout(maxDurationMs);
  const stop = AbortSignal.any([signal, outOfTime]);
  const payload = direction === 'upload' ? randomBlob(Math.max(...steps.map((s) => s.bytes))) : undefined;
  const groups: SizeGroup[] = steps.map((s) => ({ bytes: s.bytes, planned: s[direction], mbps: [] }));
  const startedAt = performance.now();
  let usedBytes = 0;

  try {
    for (const group of groups) {
      const times: number[] = [];
      for (let i = 0; i < group.planned; i++) {
        stop.throwIfAborted();
        usedBytes += group.bytes;
        const sentAt = performance.now();
        if (payload) {
          // The reply only comes once the server has received every byte.
          await request(`${session}/upload`, { method: 'POST', body: payload.slice(0, group.bytes), signal: stop });
        } else {
          await (await request(`${session}/download?bytes=${group.bytes}`, { signal: stop })).arrayBuffer();
        }
        const ms = performance.now() - sentAt;
        times.push(ms);
        group.mbps.push(toMbps(group.bytes, ms));
        onProgress(Math.min(1, (performance.now() - startedAt) / maxDurationMs), structuredClone(groups));
      }
      if (median(times) > slowRequestMs) break;
    }
  } catch (error) {
    signal.throwIfAborted();
    if (!outOfTime.aborted) throw error;
  }
  return { groups, usedBytes };
}

export function measureDownload(
  session: string,
  signal: AbortSignal,
  onProgress: OnProgress,
  usedBytes = 0,
): Promise<SpeedResult> {
  let received = 0;
  return measure({
    usedBytes,
    signal,
    onProgress,
    sample: () => ({ t: performance.now(), bytes: received }),
    transfer: async (bytes, stop) => {
      const res = await request(`${session}/download?bytes=${bytes}`, { signal: stop });
      const reader = res.body!.getReader();
      for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) received += chunk.value.length;
    },
  });
}

export function measureUpload(
  session: string,
  signal: AbortSignal,
  onProgress: OnProgress,
  usedBytes = 0,
): Promise<SpeedResult> {
  const payload = randomBlob(TEST_CONFIG.throughput.maxRequestBytes);
  return measure({
    usedBytes,
    signal,
    onProgress,
    // The server's count and clock. What the browser reports as sent may still sit in local buffers.
    sample: async (stop) => (await (await request(`${session}/upload`, { signal: stop })).json()) as UploadStats,
    transfer: async (bytes, stop) => {
      await request(`${session}/upload`, { method: 'POST', body: payload.slice(0, bytes), signal: stop });
    },
  });
}

interface Measurement {
  /** Bytes of this direction's allowance already spent. */
  usedBytes: number;
  signal: AbortSignal;
  onProgress: OnProgress;
  /** Total bytes so far, with a timestamp. */
  sample: (stop: AbortSignal) => Sample | Promise<Sample>;
  /** Moves this many bytes, then resolves. */
  transfer: (bytes: number, stop: AbortSignal) => Promise<void>;
}

/** Keeps several transfers running until the speed is stable, time is up, or the data cap is reached. */
async function measure({ usedBytes, signal, onProgress, sample, transfer }: Measurement): Promise<SpeedResult> {
  const { streams, maxBytes, maxDurationMs, minRequestBytes, sampleIntervalMs } = TEST_CONFIG.throughput;
  const finished = new AbortController();
  const stop = AbortSignal.any([signal, finished.signal]);

  let budget = maxBytes - usedBytes;
  const runStream = async () => {
    let size: number = minRequestBytes;
    while (budget > 0) {
      const bytes = Math.min(size, budget);
      budget -= bytes;
      const startedAt = performance.now();
      await transfer(bytes, stop);
      size = nextRequestBytes(bytes, performance.now() - startedAt);
    }
  };

  try {
    const samples = [await sample(stop)];
    const startedAt = performance.now();
    // The first stream to run out of budget ends the phase, while the others are still at full speed.
    let capReached = false;
    const anyStreamDone = Promise.race(Array.from({ length: streams }, runStream)).then(() => {
      capReached = true;
    });
    anyStreamDone.catch(() => {});

    while (true) {
      await Promise.race([sleep(sampleIntervalMs, stop), anyStreamDone]);
      samples.push(await sample(stop));

      const elapsed = performance.now() - startedAt;
      const bytes = samples.at(-1)!.bytes;
      const stoppedBy = capReached ? 'data-cap' : isStable(samples) ? 'stable' : elapsed >= maxDurationMs ? 'time' : undefined;
      const result: SpeedResult = {
        mbps: throughputMbps(samples),
        bytes,
        durationMs: samples.at(-1)!.t - samples[0]!.t,
        series: samples.slice(1).flatMap((s, i) => {
          const mbps = toMbps(s.bytes - samples[i]!.bytes, s.t - samples[i]!.t);
          return Number.isFinite(mbps) ? [{ t: s.t - samples[0]!.t, mbps }] : [];
        }),
        ...(stoppedBy && { stoppedBy }),
      };
      if (stoppedBy) {
        if (!(result.mbps > 0)) throw new Error('no data was transferred');
        return result;
      }
      onProgress(Math.min(1, Math.max(elapsed / maxDurationMs, bytes / maxBytes)), result.mbps > 0 ? result : undefined);
    }
  } finally {
    finished.abort();
  }
}

function randomBlob(bytes: number): Blob {
  const chunk = new Uint8Array(1024 * 1024);
  // getRandomValues fills at most 64 KiB per call.
  for (let i = 0; i < chunk.length; i += 65_536) crypto.getRandomValues(chunk.subarray(i, i + 65_536));
  return new Blob(Array.from({ length: Math.ceil(bytes / chunk.length) }, () => chunk));
}
