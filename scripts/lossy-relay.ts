import { createSocket, type RemoteInfo } from 'node:dgram';
import { networkInterfaces } from 'node:os';
import type { Page } from 'playwright-core';
import { TEST_CONFIG } from '@speedtest/shared';

export interface RelayOptions {
  downPercent: number;
  upPercent: number;
  /** Extra round-trip time. */
  latencyMs: number;
}

/** First byte of an encrypted data record. */
const DTLS_DATA = 23;
/** Each test packet adds its payload plus a 16-byte SCTP header; the rest of a datagram is about 41 bytes. */
const packetsIn = (datagram: Buffer) => Math.round((datagram.length - 41) / (TEST_CONFIG.packetLoss.packetBytes + 16));

/**
 * Forces a page's packet loss test through a UDP relay that drops datagrams at random.
 * The relay counts what it dropped, which gives a true value to compare the app with.
 */
export async function routeThroughLossyRelay(page: Page, options: RelayOptions) {
  // Chrome does not send WebRTC traffic to a loopback address, so use the machine's own address.
  const address = Object.values(networkInterfaces()).flat().find((i) => i && i.family === 'IPv4' && !i.internal)?.address;
  if (!address) throw new Error('no network interface to relay through');

  const front = createSocket('udp4');
  const back = createSocket('udp4');
  let browser: RemoteInfo | undefined;
  let serverPort = 0;
  let closed = false;
  const counts = { down: { seen: 0, dropped: 0 }, up: { seen: 0, dropped: 0 } };

  const forward = (data: Buffer, percent: number, count: { seen: number; dropped: number }, send: () => void) => {
    const drop = Math.random() * 100 < percent;
    if (data[0] === DTLS_DATA) {
      // SCTP bundles packets into one datagram when it is held back, and they are lost together.
      count.seen += packetsIn(data);
      if (drop) count.dropped += packetsIn(data);
    }
    if (!drop) setTimeout(() => closed || send(), options.latencyMs / 2);
  };
  front.on('message', (data, from) => {
    browser = from;
    forward(data, options.upPercent, counts.up, () => back.send(data, serverPort, address));
  });
  back.on('message', (data) => {
    forward(data, options.downPercent, counts.down, () => browser && front.send(data, browser.port, browser.address));
  });
  await Promise.all([front, back].map((s) => new Promise<void>((done) => s.bind(0, address, done))));

  await page.route('**/session/*/loss', async (route) => {
    // Hide each side's real address from the other, so the relay is the only path.
    const offer = route.request().postData()!.replace(/^a=candidate:.*\r\n/gm, '');
    const response = await route.fetch({ postData: offer });
    const { sdp } = (await response.json()) as { sdp: string };
    serverPort = Number(/^a=candidate:\S+ \d+ \S+ \d+ \S+ (\d+)/m.exec(sdp)![1]);
    let kept = false;
    const relayed = sdp.replace(/^a=candidate:.*\r\n/gm, () => {
      if (kept) return '';
      kept = true;
      return `a=candidate:1 1 UDP 2114977791 ${address} ${front.address().port} typ host\r\n`;
    });
    await route.fulfill({ response, json: { sdp: relayed } });
  });

  const percent = (c: { seen: number; dropped: number }) => (c.dropped / c.seen) * 100;
  return {
    actual: () => ({ down: percent(counts.down), up: percent(counts.up), counts }),
    close: () => {
      closed = true;
      front.close();
      back.close();
    },
  };
}
