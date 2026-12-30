import type { SessionResponse } from '@speedtest/shared';
import { measureLatency, probeLatency } from './latency.ts';
import { measureLoss } from './loss.ts';
import { measureDownload, measureSizes, measureUpload, type Direction } from './throughput.ts';
import { SpeedTestError, type Results, type Update } from './types.ts';

export * from './types.ts';

/**
 * Runs the whole test in order, one phase at a time so they do not disturb each other.
 * Rejects with SpeedTestError if it fails, or with the signal's reason if it is stopped.
 * Pass the results of a paused test as `finished` to skip the phases it already completed.
 */
export async function runSpeedTest(
  server: string,
  signal: AbortSignal,
  onUpdate: (update: Update) => void,
  finished: Results = {},
): Promise<Results> {
  const session = await startSession(server, signal);
  // keepalive lets this finish while the page is closing, so the slot is freed at once.
  const end = () => void fetch(`${session}/end`, { method: 'POST', keepalive: true }).catch(() => {});
  globalThis.addEventListener?.('pagehide', end);

  const results: Results = { ...finished };
  /** Fixed sizes first, then the sustained measurement with pings running beside it. */
  async function speedPhase(phase: Direction) {
    const sizesShare = 0.4;
    onUpdate({ phase, progress: 0, results: { ...results } });
    const sizes = await measureSizes(session, phase, signal, (progress, groups) =>
      onUpdate({ phase, progress: progress * sizesShare, results: { ...results, [`${phase}Sizes`]: groups } }),
    );
    results[`${phase}Sizes`] = sizes.groups;

    const probe = probeLatency(server, signal);
    try {
      const measure = phase === 'download' ? measureDownload : measureUpload;
      results[phase] = await measure(
        session,
        signal,
        (progress, speed) =>
          onUpdate({ phase, progress: sizesShare + progress * (1 - sizesShare), results: { ...results, [phase]: speed } }),
        sizes.usedBytes,
      );
    } finally {
      const latency = await probe.stop();
      if (latency) results[`${phase}Latency`] = latency;
    }
  }

  try {
    // Room for every request, so ping timings are not dropped from the browser's log.
    performance.clearResourceTimings?.();
    performance.setResourceTimingBufferSize?.(2000);
    if (!results.ping) {
      onUpdate({ phase: 'ping', progress: 0, results: { ...results } });
      results.ping = await measureLatency(server, signal, (progress, ping) =>
        onUpdate({ phase: 'ping', progress, results: { ...results, ping } }),
      );
    }
    if (!results.download) await speedPhase('download');
    if (!results.upload) await speedPhase('upload');
    onUpdate({ phase: 'loss', progress: 0, results: { ...results } });
    results.loss = await measureLoss(session, signal, (progress) =>
      onUpdate({ phase: 'loss', progress, results: { ...results } }),
    );
    return results;
  } catch (error) {
    signal.throwIfAborted();
    throw new SpeedTestError('interrupted', error);
  } finally {
    globalThis.removeEventListener?.('pagehide', end);
    end();
  }
}

async function startSession(server: string, signal: AbortSignal): Promise<string> {
  let res: Response;
  try {
    res = await fetch(`${server}/session`, { method: 'POST', signal });
  } catch (error) {
    signal.throwIfAborted();
    throw new SpeedTestError('unreachable', error);
  }
  if (res.status === 503) throw new SpeedTestError('busy');
  if (!res.ok) throw new SpeedTestError('unreachable');
  return `${server}/session/${((await res.json()) as SessionResponse).id}`;
}
