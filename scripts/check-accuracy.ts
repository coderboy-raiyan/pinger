/**
 * Runs the real app in Chrome under known network conditions and compares the results with them.
 * Chrome limits speed and ping. A UDP relay drops packets, because Chrome's own packet loss
 * emulation covers only one direction and does not drop the percentage it is given. Needs `npm run dev` (or `npm start`) running.
 * Screenshots go to .tmp/.
 */
import { mkdirSync } from 'node:fs';
import { chromium, type Browser } from 'playwright-core';
import { routeThroughLossyRelay } from './lossy-relay.ts';

const URL = process.env.WEB_URL ?? 'http://localhost:3000';

interface Scenario {
  name: string;
  down: number;
  up: number;
  latencyMs: number;
  /** Percentage of packets to drop. Results may differ from the true loss by `tolerance` points. */
  loss?: { down: number; up: number; latencyMs: number; tolerance: number };
  blockUdp?: boolean;
  phone?: boolean;
}

// The limits are far below what the machine can do, so these can run side by side.
const scenarios: Scenario[] = [
  { name: 'good', down: 50, up: 10, latencyMs: 30, loss: { down: 0, up: 0, latencyMs: 30, tolerance: 0 } },
  { name: 'poor', down: 8, up: 2, latencyMs: 80, phone: true, loss: { down: 5, up: 2, latencyMs: 80, tolerance: 2 } },
  { name: 'lossy', down: 25, up: 25, latencyMs: 5, loss: { down: 10, up: 3, latencyMs: 0, tolerance: 1 } },
  { name: 'udp-blocked', down: 20, up: 5, latencyMs: 15, blockUdp: true },
];

const mbps = (n: number) => (n * 1e6) / 8;
const near = (actual: number, expected: number, tolerance: number) => Math.abs(actual - expected) <= tolerance;

async function run(browser: Browser, s: Scenario): Promise<boolean> {
  const context = await browser.newContext({
    colorScheme: s.phone ? 'dark' : 'light',
    viewport: s.phone ? { width: 390, height: 844 } : { width: 1280, height: 800 },
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  if (s.blockUdp) {
    // Relay-only with no relay leaves no usable route, like a firewall that drops UDP.
    await page.addInitScript(() => {
      const Native = RTCPeerConnection;
      window.RTCPeerConnection = class extends Native {
        constructor() {
          super({ iceTransportPolicy: 'relay' });
        }
      };
    });
  }
  const relay = s.loss && (await routeThroughLossyRelay(page, { downPercent: s.loss.down, upPercent: s.loss.up, latencyMs: s.loss.latencyMs }));
  await page.goto(URL);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: s.latencyMs,
    downloadThroughput: mbps(s.down),
    uploadThroughput: mbps(s.up),
  });

  await page.getByRole('button', { name: 'Start test' }).click();
  await page.locator('[data-status=done], [data-status=failed]').waitFor({ timeout: 90_000 });
  await page.screenshot({ path: `.tmp/${s.name}.png`, fullPage: true });

  const speed = async (id: string) => Number(await page.getByTestId(id).getAttribute('data-mbps'));
  const note = async (id: string) => (await page.getByTestId(id).getAttribute('data-note')) ?? '';
  // Numbers glide to their value on screen, so read the final ones from the markup.
  const final = async (id: string) => (await page.getByTestId(id).getAttribute('data-value')) ?? '';
  const [down, up, ping, jitter, loss] = [await speed('down'), await speed('up'), await final('ping'), await final('jitter'), await final('loss')];
  const notes = await Promise.all(['down', 'up', 'loss'].map(note));

  const actual = relay?.actual();
  const [lossDown = NaN, lossUp = NaN] = (notes.at(-1)!.match(/[\d.]+(?=%)/g) ?? []).map(Number);
  // The interface rounds to 0.1, hence the extra 0.05.
  const lossOk = actual
    ? near(lossDown, actual.down, s.loss!.tolerance + 0.05) && near(lossUp, actual.up, s.loss!.tolerance + 0.05)
    : loss.includes('Unavailable');

  const checks: [string, boolean][] = [
    [`download ${down.toFixed(2)} (limit ${s.down})`, near(down, s.down, s.down * 0.1)],
    [`upload ${up.toFixed(2)} (limit ${s.up})`, near(up, s.up, s.up * 0.1)],
    [`ping ${ping} (added ${s.latencyMs} ms)`, near(parseFloat(ping), s.latencyMs, 10)],
    [actual ? `loss: ${notes.at(-1)} (relay dropped ${actual.down.toFixed(1)}% and ${actual.up.toFixed(1)}%)` : `loss ${loss}: ${notes.at(-1)}`, lossOk],
    [`no page errors ${errors.join('; ')}`, errors.length === 0],
  ];
  console.log(`\n${s.name} (jitter ${jitter})`);
  for (const [label, ok] of checks) console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${label.replace(/\s+/g, ' ')}`);
  console.log(`        ${notes.slice(0, 2).join(' | ')}`);
  await context.close();
  relay?.close();
  return checks.every(([, ok]) => ok);
}

mkdirSync('.tmp', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const passed = await Promise.all(scenarios.map((s) => run(browser, s)));
  process.exitCode = passed.every(Boolean) ? 0 : 1;
} finally {
  await browser.close();
}
