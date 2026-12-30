import { describe, expect, it } from 'vitest';
import { isStable, jitter, lossPercent, median, nextRequestBytes, PacketCounter, percentile, qualityStars, throughputMbps, TEST_CONFIG, type Sample } from '../src/index.ts';

/** Builds samples every 100 ms from a speed (Mbps) at each moment. */
function run(ms: number, mbpsAt: (t: number) => number, t0 = 5000): Sample[] {
  const out: Sample[] = [{ t: t0, bytes: 0 }];
  for (let t = 100; t <= ms; t += 100) {
    out.push({ t: t0 + t, bytes: out.at(-1)!.bytes + (mbpsAt(t) * 1e6 * 0.1) / 8 });
  }
  return out;
}

describe('latency', () => {
  it('takes the median, ignoring order and outliers', () => {
    expect(median([30, 10, 11, 900, 12])).toBe(12);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNaN();
  });
  it('averages consecutive differences for jitter', () => {
    expect(jitter([10, 12, 9])).toBe(2.5);
    expect(jitter([7, 7, 7])).toBe(0);
    expect(jitter([7])).toBeNaN();
  });
});

describe('throughputMbps', () => {
  it('measures a steady speed', () => {
    expect(throughputMbps(run(5000, () => 100))).toBeCloseTo(100, 5);
  });
  it('leaves out the ramp-up', () => {
    expect(throughputMbps(run(10_000, (t) => (t <= 1500 ? 10 : 100)))).toBeCloseTo(100, 5);
  });
  it('still gives a result when the data cap ends the phase quickly', () => {
    expect(throughputMbps(run(600, () => 9000))).toBeCloseTo(9000, 3);
  });
  it('is NaN with too little data', () => {
    expect(throughputMbps([])).toBeNaN();
    expect(throughputMbps([{ t: 1, bytes: 0 }])).toBeNaN();
  });
});

describe('isStable', () => {
  it('accepts a steady speed, but not before warm-up plus all windows', () => {
    expect(isStable(run(4000, () => 50))).toBe(true);
    expect(isStable(run(3900, () => 50))).toBe(false);
  });
  it('rejects a rising speed and a stalled one', () => {
    expect(isStable(run(6000, (t) => t / 50))).toBe(false);
    expect(isStable(run(6000, () => 0))).toBe(false);
  });
});

describe('nextRequestBytes', () => {
  const { minRequestBytes, maxRequestBytes } = TEST_CONFIG.throughput;
  it('grows gradually, shrinks on slow links and respects its limits', () => {
    expect(nextRequestBytes(1e6, 10)).toBe(4e6);
    expect(nextRequestBytes(2e6, 6000)).toBe(1e6);
    expect(nextRequestBytes(minRequestBytes, 60_000)).toBe(minRequestBytes);
    expect(nextRequestBytes(maxRequestBytes, 1)).toBe(maxRequestBytes);
  });
});

describe('lossPercent', () => {
  it('handles normal, perfect and impossible cases', () => {
    expect(lossPercent(1000, 970)).toBeCloseTo(3);
    expect(lossPercent(1000, 1000)).toBe(0);
    expect(lossPercent(TEST_CONFIG.packetLoss.minPackets - 1, 5)).toBeNaN();
    expect(lossPercent(0, 0)).toBeNaN();
  });
});

describe('PacketCounter', () => {
  it('counts gaps, but not duplicates, junk or packets still queued at the sender', () => {
    const counter = new PacketCounter();
    for (const seq of [0, 1, 3, 3, 2, 7, 5000]) counter.add(seq);
    expect([counter.received, counter.expected]).toEqual([5, 8]);
  });
});

describe('percentile', () => {
  it('interpolates and ignores order', () => {
    expect(percentile([30, 10, 20, 40, 50], 50)).toBe(30);
    expect(percentile([0, 10], 90)).toBe(9);
    expect(percentile([7], 25)).toBe(7);
    expect(percentile([], 90)).toBeNaN();
  });
});

describe('qualityStars', () => {
  const perfect = { download: 500, upload: 100, loadedPing: 10, jitter: 1, loss: 0 };
  it('is as good as the worst measurement', () => {
    expect(qualityStars('videoCalls', perfect)).toBe(5);
    expect(qualityStars('videoCalls', { ...perfect, loss: 35 })).toBe(1);
    expect(qualityStars('gaming', { ...perfect, jitter: 20 })).toBe(3);
  });
  it('gives no score when a needed measurement is missing', () => {
    expect(qualityStars('gaming', { ...perfect, loss: undefined })).toBeUndefined();
    expect(qualityStars('streaming', { ...perfect, upload: undefined })).toBe(5);
  });
});
