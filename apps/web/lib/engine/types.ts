export type Phase = 'ping' | 'download' | 'upload' | 'loss';

export interface LatencyResult {
  pingMs: number;
  jitterMs: number;
  /** Every round trip behind the two numbers, in ms. */
  samples: number[];
}

/** Fixed-size requests of one size. */
export interface SizeGroup {
  bytes: number;
  planned: number;
  /** Speed of each finished request. */
  mbps: number[];
}

export interface SpeedResult {
  mbps: number;
  bytes: number;
  durationMs: number;
  /** Speed between consecutive samples, for the chart. t is ms from the start. */
  series: { t: number; mbps: number }[];
  /** Missing while the measurement is still running. */
  stoppedBy?: 'stable' | 'time' | 'data-cap';
}

export type LossResult =
  | {
      ok: true;
      downloadPercent: number;
      uploadPercent: number;
      /** Packets counted in both directions together. */
      received: number;
      expected: number;
    }
  | { ok: false; reason: 'unsupported' | 'blocked' | 'interrupted' };

export interface Results {
  ping?: LatencyResult;
  download?: SpeedResult;
  upload?: SpeedResult;
  downloadSizes?: SizeGroup[];
  uploadSizes?: SizeGroup[];
  /** Latency while each speed phase was loading the connection. */
  downloadLatency?: LatencyResult;
  uploadLatency?: LatencyResult;
  loss?: LossResult;
}

export interface Update {
  phase: Phase;
  /** How far through this phase we are, 0 to 1. */
  progress: number;
  results: Results;
}

export type FailureCode = 'unreachable' | 'busy' | 'interrupted';

export class SpeedTestError extends Error {
  readonly code: FailureCode;
  constructor(code: FailureCode, cause?: unknown) {
    super(code, { cause });
    this.name = 'SpeedTestError';
    this.code = code;
  }
}
