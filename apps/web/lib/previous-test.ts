import type { Results } from './engine/types.ts';

/** The headline numbers of one test, kept only in this browser. */
export interface Summary {
  at: string;
  download?: number;
  upload?: number;
  ping?: number;
  jitter?: number;
  /** Percent, in the worse direction. */
  loss?: number;
}

const KEY = 'pinger-last-test';

export function summarise({ download, upload, ping, loss }: Results, at: Date): Summary {
  return {
    at: at.toISOString(),
    download: download?.mbps,
    upload: upload?.mbps,
    ping: ping?.pingMs,
    jitter: ping?.jitterMs,
    loss: loss?.ok ? Math.max(loss.downloadPercent, loss.uploadPercent) : undefined,
  };
}

/** Stores this test and returns the one before it. */
export function rememberTest(results: Results, at: Date): Summary | undefined {
  try {
    const before = localStorage.getItem(KEY);
    localStorage.setItem(KEY, JSON.stringify(summarise(results, at)));
    return before ? (JSON.parse(before) as Summary) : undefined;
  } catch {
    // Storage is blocked or damaged; comparing is simply not offered.
    return undefined;
  }
}
