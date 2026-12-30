import { setTimeout as sleep } from 'node:timers/promises';
import { PeerConnection } from 'node-datachannel';
import { expect, it } from 'vitest';
import { CONTROL_CHANNEL, LOSS_CHANNEL, TEST_CONFIG, type ControlFromServer } from '@speedtest/shared';
import { answerLossTest } from '../src/loss.ts';

it('reports exactly the packets that arrived, ignoring duplicates and junk', { timeout: 20_000 }, async () => {
  const { packets, packetBytes } = TEST_CONFIG.packetLoss;
  const session = new AbortController();
  const client = new PeerConnection('client', { iceServers: [] });
  // Creating a channel starts gathering, so listen first or the event can be missed.
  const offer = new Promise<string>((resolve) => {
    client.onGatheringStateChange((state) => {
      if (state === 'complete') resolve(client.localDescription()!.sdp);
    });
  });
  const loss = client.createDataChannel(LOSS_CHANNEL, { unordered: true, maxRetransmits: 0 });
  const control = client.createDataChannel(CONTROL_CHANNEL);
  const report = new Promise<ControlFromServer>((resolve) =>
    control.onMessage((message) => resolve(JSON.parse(String(message)) as ControlFromServer)),
  );
  const fromServer = new Set<number>();
  loss.onMessage((message) => {
    fromServer.add((message as Buffer).readUInt32BE(0));
  });
  const open = Promise.all([loss, control].map((c) => new Promise<void>((resolve) => c.onOpen(resolve))));

  client.setRemoteDescription(await answerLossTest(await offer, session.signal), 'answer');
  await open;

  control.sendMessage(JSON.stringify({ type: 'start' }));
  const send = (seq: number) => {
    const packet = Buffer.alloc(packetBytes);
    packet.writeUInt32BE(seq, 0);
    loss.sendMessageBinary(packet);
  };
  // Every 10th packet goes missing. The last one, 999, arrives.
  for (let seq = 0; seq < packets; seq++) {
    if (seq % 10 !== 0) send(seq);
    if (seq % 20 === 0) await sleep(5);
  }
  send(1);
  send(packets + 50);
  loss.sendMessageBinary(Buffer.alloc(2));
  control.sendMessage(JSON.stringify({ type: 'done' }));

  expect(await report).toEqual({ type: 'report', received: packets * 0.9, expected: packets });
  expect(fromServer.size).toBe(packets);
  client.close();
  session.abort();
});
