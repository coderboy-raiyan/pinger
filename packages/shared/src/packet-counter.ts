import { TEST_CONFIG } from './config.ts';

/**
 * Counts numbered packets on the receiving side.
 *
 * Packets leave the sender in order, so a gap below the highest number seen was lost on the way.
 * Numbers above it may still be queued at the sender on a slow link, and are not counted.
 */
export class PacketCounter {
  readonly #seen = new Uint8Array(TEST_CONFIG.packetLoss.packets);
  #lastArrival = -Infinity;
  received = 0;
  /** Packets that should have arrived by now. */
  expected = 0;

  add(seq: number): void {
    if (seq >= this.#seen.length || this.#seen[seq]) return;
    this.#seen[seq] = 1;
    this.received++;
    this.expected = Math.max(this.expected, seq + 1);
    this.#lastArrival = performance.now();
  }

  /** Waits until packets stop arriving. */
  async quiet(sleep: (ms: number) => Promise<unknown>): Promise<void> {
    const { quietMs, maxQuietWaitMs, packets } = TEST_CONFIG.packetLoss;
    const startedAt = performance.now();
    while (this.received < packets && performance.now() - startedAt < maxQuietWaitMs) {
      if (performance.now() - Math.max(this.#lastArrival, startedAt) >= quietMs) return;
      await sleep(50);
    }
  }
}
