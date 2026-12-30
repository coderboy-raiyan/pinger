import {
  CONTROL_CHANNEL,
  LOSS_CHANNEL,
  lossPercent,
  TEST_CONFIG,
  type ControlFromClient,
  type ControlFromServer,
  type SdpMessage,
} from '@speedtest/shared';
import type { LossResult } from './types.ts';
import { request, sleep } from './util.ts';

/** Never throws for network trouble: a failed loss test must not discard the speed results. */
export async function measureLoss(
  session: string,
  signal: AbortSignal,
  onProgress: (progress: number) => void,
): Promise<LossResult> {
  if (typeof RTCPeerConnection === 'undefined') return { ok: false, reason: 'unsupported' };
  const { connectTimeoutMs, durationMs, drainTimeoutMs, graceMs } = TEST_CONFIG.packetLoss;
  const pc = new RTCPeerConnection();
  const finished = new AbortController();
  const stop = AbortSignal.any([signal, finished.signal]);
  const timeout = (ms: number) => sleep(ms, stop).then(() => Promise.reject(new Error('timed out')));
  let connected = false;

  try {
    const loss = pc.createDataChannel(LOSS_CHANNEL, { ordered: false, maxRetransmits: 0 });
    const control = pc.createDataChannel(CONTROL_CHANNEL);
    loss.binaryType = 'arraybuffer';

    const seen = new Set<number>();
    loss.onmessage = ({ data }) => seen.add(new DataView(data as ArrayBuffer).getUint32(0));
    const report = new Promise<ControlFromServer>((resolve) => {
      control.onmessage = ({ data }) => resolve(JSON.parse(data as string) as ControlFromServer);
    });
    const closed = new Promise<never>((_, reject) => {
      const fail = () => reject(new Error('connection closed'));
      control.onclose = fail;
      pc.onconnectionstatechange = () => pc.connectionState === 'failed' && fail();
    });
    closed.catch(() => {});

    await Promise.race([connect(pc, [loss, control], session, stop), closed, timeout(connectTimeoutMs)]);
    connected = true;

    const send = (message: ControlFromClient) => control.send(JSON.stringify(message));
    send({ type: 'start' });
    const sent = await Promise.race([sendPackets(loss, stop, onProgress), closed]);
    send({ type: 'done' });
    // The server may still be sending or draining when we finish.
    const answer = await Promise.race([report, closed, timeout(durationMs + drainTimeoutMs + graceMs)]);

    const downloadPercent = lossPercent(answer.sent, seen.size);
    const uploadPercent = lossPercent(sent, answer.received);
    if (Number.isNaN(downloadPercent) || Number.isNaN(uploadPercent)) return { ok: false, reason: 'interrupted' };
    return { ok: true, downloadPercent, uploadPercent };
  } catch {
    signal.throwIfAborted();
    return { ok: false, reason: connected ? 'interrupted' : 'blocked' };
  } finally {
    finished.abort();
    pc.close();
  }
}

async function connect(pc: RTCPeerConnection, channels: RTCDataChannel[], session: string, stop: AbortSignal): Promise<void> {
  const open = Promise.all(channels.map((channel) => new Promise<void>((resolve) => (channel.onopen = () => resolve()))));
  const gathered = new Promise<void>((resolve) => {
    pc.onicegatheringstatechange = () => pc.iceGatheringState === 'complete' && resolve();
  });
  await pc.setLocalDescription();
  await gathered;
  const res = await request(`${session}/loss`, { method: 'POST', body: pc.localDescription!.sdp, signal: stop });
  await pc.setRemoteDescription({ type: 'answer', sdp: ((await res.json()) as SdpMessage).sdp });
  await open;
}

/** Sends numbered packets at a steady rate and returns how many really left the queue. */
async function sendPackets(channel: RTCDataChannel, stop: AbortSignal, onProgress: (progress: number) => void): Promise<number> {
  const { packets, packetBytes, durationMs, drainTimeoutMs } = TEST_CONFIG.packetLoss;
  const startedAt = performance.now();
  let sent = 0;
  while (sent < packets) {
    await sleep(5, stop);
    // Timers run late, so send whatever is due by now.
    const due = Math.min(packets, Math.ceil(((performance.now() - startedAt) / durationMs) * packets));
    for (; sent < due; sent++) {
      const packet = new DataView(new ArrayBuffer(packetBytes));
      packet.setUint32(0, sent);
      channel.send(packet);
    }
    onProgress(sent / packets);
  }
  const deadline = performance.now() + drainTimeoutMs;
  while (channel.bufferedAmount > 0 && performance.now() < deadline) await sleep(20, stop);
  // Packets stuck in our own queue were never on the network, so they are not lost.
  return sent - Math.ceil(channel.bufferedAmount / packetBytes);
}
