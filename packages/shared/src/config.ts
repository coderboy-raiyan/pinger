const MB = 1_000_000;

/** Every tunable number in the test. Used by both the browser engine and the server. */
export const TEST_CONFIG = {
  latency: {
    samples: 20,
    /** Extra leading requests that open the connection and are thrown away. */
    warmupSamples: 2,
  },
  throughput: {
    /** Parallel HTTP/1.1 requests. Browsers allow 6 per host and upload needs one for polling. */
    streams: 4,
    maxDurationMs: 10_000,
    /** Data cap for each direction. */
    maxBytes: 1000 * MB,
    minRequestBytes: 0.25 * MB,
    maxRequestBytes: 32 * MB,
    /**
     * Requests are sized to last about this long at the current speed. Each new request idles for
     * one round trip, so short ones make distant connections look slower than they are.
     */
    targetRequestMs: 3000,
    /** Ramp-up time left out of the result (less if the whole phase was short). */
    warmupMs: 1500,
    warmupMaxFraction: 0.3,
    sampleIntervalMs: 200,
    /** Stop early once this many consecutive windows agree within the tolerance. */
    stableWindows: 5,
    stableWindowMs: 500,
    stableTolerance: 0.05,
  },
  packetLoss: {
    packets: 1000,
    /** Small, so that SCTP congestion control never holds packets back and bundles them. */
    packetBytes: 64,
    durationMs: 5000,
    /** The test is over once nothing has arrived for this long. */
    quietMs: 1000,
    /** Longest wait for that, for slow links that are still sending what was queued. */
    maxQuietWaitMs: 4000,
    /** With fewer packets than this, a percentage would mean nothing. */
    minPackets: 100,
    connectTimeoutMs: 8000,
  },
  session: {
    /** Sessions are dropped after this, even if the browser never says goodbye. */
    maxAgeMs: 90_000,
  },
} as const;
