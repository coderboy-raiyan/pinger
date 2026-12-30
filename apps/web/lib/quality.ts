import { qualityStars, type QualityUse } from '@speedtest/shared';
import type { Results } from './engine/types.ts';

export const USE_NAMES: Record<QualityUse, string> = {
  streaming: 'Streaming',
  gaming: 'Gaming',
  videoCalls: 'Video Calls',
};

/** What the quality score is worked out from. */
export function qualityInput({ download, upload, ping, downloadLatency, uploadLatency, loss }: Results) {
  const loaded = [downloadLatency?.pingMs, uploadLatency?.pingMs].filter((v) => v !== undefined);
  return {
    download: download?.mbps,
    upload: upload?.mbps,
    jitter: ping?.jitterMs,
    loadedPing: loaded.length ? Math.max(...loaded) : undefined,
    loss: loss?.ok ? Math.max(loss.downloadPercent, loss.uploadPercent) : undefined,
  };
}

export const starsFor = (use: QualityUse, results: Results) => qualityStars(use, qualityInput(results));
