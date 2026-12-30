export type Phase = 'ping' | 'download' | 'upload' | 'loss';

export interface LatencyResult {
  pingMs: number;
  jitterMs: number;
}

export interface SpeedResult {
  mbps: number;
  bytes: number;
  durationMs: number;
  /** Missing while the measurement is still running. */
  stoppedBy?: 'stable' | 'time' | 'data-cap';
}

export type LossResult =
  | { ok: true; downloadPercent: number; uploadPercent: number }
  | { ok: false; reason: 'unsupported' | 'blocked' | 'interrupted' };

export interface Results {
  ping?: LatencyResult;
  download?: SpeedResult;
  upload?: SpeedResult;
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
