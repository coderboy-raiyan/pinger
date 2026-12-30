import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { TEST_CONFIG, type SessionResponse, type UploadStats } from '@speedtest/shared';
import { createTestServer } from '../src/app.ts';

const ORIGIN = 'http://web.test';
let server: ReturnType<typeof createTestServer>;
let base: string;

beforeEach(async () => {
  server = createTestServer({ webOrigins: [ORIGIN], maxSessions: 2 });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterEach(() => {
  server.close();
  server.closeAllConnections();
});

const newSession = async () => {
  const res = await fetch(`${base}/session`, { method: 'POST' });
  return `${base}/session/${((await res.json()) as SessionResponse).id}`;
};

it('answers pings and exposes timings to our site only', async () => {
  const ours = await fetch(`${base}/ping`, { headers: { Origin: ORIGIN } });
  expect(await ours.text()).toBe('ok');
  expect(ours.headers.get('access-control-allow-origin')).toBe(ORIGIN);
  expect(ours.headers.get('timing-allow-origin')).toBe(ORIGIN);
  const other = await fetch(`${base}/ping`, { headers: { Origin: 'http://evil.test' } });
  expect(other.headers.get('access-control-allow-origin')).toBeNull();
});

it('sends exactly the requested number of bytes', async () => {
  const session = await newSession();
  for (const bytes of [1, 1_048_576, 5_000_123]) {
    const res = await fetch(`${session}/download?bytes=${bytes}`);
    expect((await res.arrayBuffer()).byteLength).toBe(bytes);
  }
});

it('rejects invalid download sizes', async () => {
  const session = await newSession();
  for (const bytes of ['', '0', '-5', '1.5', 'abc', String(TEST_CONFIG.throughput.maxRequestBytes + 1)]) {
    expect((await fetch(`${session}/download?bytes=${bytes}`)).status).toBe(400);
  }
});

it('counts upload bytes across parallel requests', async () => {
  const session = await newSession();
  await Promise.all([1_000_000, 2_000_000].map((n) => fetch(`${session}/upload`, { method: 'POST', body: Buffer.alloc(n) })));
  const stats = (await (await fetch(`${session}/upload`)).json()) as UploadStats;
  expect(stats.bytes).toBe(3_000_000);
  expect(stats.t).toBeGreaterThan(0);
});

it('enforces the data cap per session', async () => {
  const session = await newSession();
  const { maxBytes, maxRequestBytes } = TEST_CONFIG.throughput;
  let refused = 0;
  for (let asked = 0; asked <= maxBytes; asked += maxRequestBytes) {
    const res = await fetch(`${session}/download?bytes=${maxRequestBytes}`);
    if (res.status === 403) refused++;
    await res.body?.cancel();
  }
  expect(refused).toBe(1);
});

it('limits simultaneous tests and frees the slot at the end', async () => {
  const first = await newSession();
  await newSession();
  const busy = await fetch(`${base}/session`, { method: 'POST' });
  expect(busy.status).toBe(503);
  expect(await busy.json()).toEqual({ error: 'busy' });
  expect((await fetch(`${first}/end`, { method: 'POST' })).status).toBe(204);
  expect((await fetch(`${base}/session`, { method: 'POST' })).status).toBe(200);
  expect((await fetch(`${first}/download?bytes=10`)).status).toBe(404);
});

it('cuts open transfers when the session ends', async () => {
  const session = await newSession();
  const res = await fetch(`${session}/download?bytes=${TEST_CONFIG.throughput.maxRequestBytes}`);
  await fetch(`${session}/end`, { method: 'POST' });
  await expect(res.arrayBuffer()).rejects.toThrow();
});

it('refuses a broken WebRTC offer', async () => {
  const session = await newSession();
  expect((await fetch(`${session}/loss`, { method: 'POST', body: 'nonsense' })).status).toBe(400);
});

it('reports the address it sees', async () => {
  const info = await (await fetch(`${base}/info`)).json();
  expect(info).toEqual({ ip: '127.0.0.1', family: 'IPv4' });
});
