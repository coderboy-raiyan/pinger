import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { TEST_CONFIG } from '@speedtest/shared';
import { createTestServer } from '../../server/src/app.ts';
import { runSpeedTest, type Update } from '../lib/engine/index.ts';

let server: ReturnType<typeof createTestServer>;
let base: string;

beforeEach(async () => {
  server = createTestServer({ webOrigins: [], maxSessions: 1 });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterEach(() => {
  server.close();
  server.closeAllConnections();
});

it('runs every phase in order and stays within the data cap', { timeout: 30_000 }, async () => {
  const updates: Update[] = [];
  const results = await runSpeedTest(base, new AbortController().signal, (u) => updates.push(u));

  expect([...new Set(updates.map((u) => u.phase))]).toEqual(['ping', 'download', 'upload', 'loss']);
  expect(updates.every((u) => u.progress >= 0 && u.progress <= 1)).toBe(true);
  expect(results.ping!.pingMs).toBeGreaterThan(0);
  for (const speed of [results.download!, results.upload!]) {
    expect(speed.mbps).toBeGreaterThan(0);
    expect(speed.bytes).toBeLessThanOrEqual(TEST_CONFIG.throughput.maxBytes);
    expect(speed.stoppedBy).toBeDefined();
  }
  for (const [groups, latency] of [
    [results.downloadSizes!, results.downloadLatency!],
    [results.uploadSizes!, results.uploadLatency!],
  ] as const) {
    expect(groups[0]!.mbps).toHaveLength(groups[0]!.planned);
    expect(groups.every((g) => g.mbps.every((v) => v > 0))).toBe(true);
    expect(latency.samples.length).toBeGreaterThan(1);
  }
  expect(results.download!.series.length).toBeGreaterThan(1);
  // Node has no WebRTC, so this must be reported as unavailable, not as a number.
  expect(results.loss).toEqual({ ok: false, reason: 'unsupported' });
});

it('stops on request and frees the server slot', { timeout: 10_000 }, async () => {
  const stop = new AbortController();
  const run = runSpeedTest(base, stop.signal, (u) => u.phase === 'download' && stop.abort());
  await expect(run).rejects.toMatchObject({ name: 'AbortError' });
  await expect.poll(async () => (await fetch(`${base}/session`, { method: 'POST' })).status).toBe(200);
});

it('says why it could not start', async () => {
  await fetch(`${base}/session`, { method: 'POST' });
  await expect(runSpeedTest(base, new AbortController().signal, () => {})).rejects.toMatchObject({ code: 'busy' });
  await expect(runSpeedTest('http://127.0.0.1:9', new AbortController().signal, () => {})).rejects.toMatchObject({
    code: 'unreachable',
  });
});

it('reports a test cut off halfway as interrupted', { timeout: 10_000 }, async () => {
  const run = runSpeedTest(base, new AbortController().signal, (u) => u.phase === 'download' && server.closeAllConnections());
  await expect(run).rejects.toMatchObject({ code: 'interrupted' });
});

it('resumes a paused test without repeating finished phases', { timeout: 30_000 }, async () => {
  const ping = { pingMs: 1, jitterMs: 1, samples: [1, 2] };
  const download = { mbps: 5, bytes: 1, durationMs: 1, series: [], stoppedBy: 'time' as const };
  const phases = new Set<string>();
  const results = await runSpeedTest(base, new AbortController().signal, (u) => phases.add(u.phase), { ping, download });
  expect([...phases]).toEqual(['upload', 'loss']);
  expect(results).toMatchObject({ ping, download });
  expect(results.upload!.mbps).toBeGreaterThan(0);
});
