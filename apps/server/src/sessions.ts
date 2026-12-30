import { randomUUID } from 'node:crypto';
import { TEST_CONFIG } from '@speedtest/shared';

/** One visitor's test run. Aborting `ended` stops everything that belongs to it. */
export interface Session {
  id: string;
  downloadBytes: number;
  uploadBytes: number;
  /** Upload bytes promised by request headers, so parallel requests cannot pass the cap together. */
  uploadReserved: number;
  lossStarted: boolean;
  ended: AbortController;
}

export class SessionStore {
  readonly #sessions = new Map<string, Session>();
  readonly #max: number;
  readonly #maxAgeMs: number;

  constructor(max: number, maxAgeMs: number = TEST_CONFIG.session.maxAgeMs) {
    this.#max = max;
    this.#maxAgeMs = maxAgeMs;
  }

  /** Returns null when the server is already running as many tests as it allows. */
  create(): Session | null {
    if (this.#sessions.size >= this.#max) return null;
    const session: Session = {
      id: randomUUID(),
      downloadBytes: 0,
      uploadBytes: 0,
      uploadReserved: 0,
      lossStarted: false,
      ended: new AbortController(),
    };
    this.#sessions.set(session.id, session);
    const timer = setTimeout(() => this.end(session.id), this.#maxAgeMs);
    timer.unref();
    session.ended.signal.addEventListener('abort', () => clearTimeout(timer));
    return session;
  }

  get(id: string): Session | undefined {
    return this.#sessions.get(id);
  }

  end(id: string): void {
    const session = this.#sessions.get(id);
    this.#sessions.delete(id);
    session?.ended.abort();
  }

  endAll(): void {
    for (const id of [...this.#sessions.keys()]) this.end(id);
  }
}
