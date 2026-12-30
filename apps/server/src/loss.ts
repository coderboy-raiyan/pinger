import { setTimeout as sleep } from 'node:timers/promises';
import { PeerConnection, type DataChannel } from 'node-datachannel';
import {
  CONTROL_CHANNEL,
  LOSS_CHANNEL,
  TEST_CONFIG,
  type ControlFromClient,
  type ControlFromServer,
} from '@speedtest/shared';

export interface RtcOptions {
  /** UDP ports to open in the firewall. Unset means any free port. */
  portMin?: number | undefined;
  portMax?: number | undefined;
  /** STUN servers, needed only if the server is behind NAT. */
  iceServers?: string[] | undefined;
}

/**
 * Answers the browser's WebRTC offer and runs the packet loss test on that connection.
 * Resolves with the SDP answer; the test then runs until the browser hangs up or `signal` aborts.
 */
export function answerLossTest(offer: string, signal: AbortSignal, options: RtcOptions = {}): Promise<string> {
  const pc = new PeerConnection('loss-test', {
    iceServers: options.iceServers ?? [],
    ...(options.portMin && { portRangeBegin: options.portMin }),
    ...(options.portMax && { portRangeEnd: options.portMax }),
  });
  const stop = new AbortController();
  const close = () => {
    if (stop.signal.aborted) return;
    stop.abort();
    pc.close();
  };
  signal.addEventListener('abort', close, { once: true });
  pc.onStateChange((state) => {
    if (state === 'failed' || state === 'closed' || state === 'disconnected') close();
  });

  const channels = new Map<string, DataChannel>();
  pc.onDataChannel((channel) => {
    channels.set(channel.getLabel(), channel);
    const loss = channels.get(LOSS_CHANNEL);
    const control = channels.get(CONTROL_CHANNEL);
    if (loss && control) runLossTest(loss, control, stop.signal);
  });

  return new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('session ended')), { once: true });
    pc.onGatheringStateChange((state) => {
      if (state !== 'complete') return;
      const answer = pc.localDescription();
      if (answer) resolve(answer.sdp);
      else reject(new Error('no local description'));
    });
    try {
      pc.setRemoteDescription(offer, 'offer');
    } catch (error) {
      close();
      reject(error);
    }
  });
}

function runLossTest(loss: DataChannel, control: DataChannel, signal: AbortSignal): void {
  const { packets, graceMs } = TEST_CONFIG.packetLoss;
  const seen = new Uint8Array(packets);
  let received = 0;
  let sending: Promise<number> | undefined;

  loss.onMessage((message) => {
    if (typeof message === 'string') return;
    const bytes = message instanceof ArrayBuffer ? Buffer.from(message) : message;
    if (bytes.length < 4) return;
    const seq = bytes.readUInt32BE(0);
    if (seq < packets && !seen[seq]) {
      seen[seq] = 1;
      received++;
    }
  });

  control.onMessage((message) => {
    let type: ControlFromClient['type'] | undefined;
    try {
      type = (JSON.parse(String(message)) as ControlFromClient).type;
    } catch {
      return;
    }
    if (type === 'start') {
      sending ??= sendPackets(loss, signal);
      // Errors are handled where the promise is awaited, or do not matter once aborted.
      sending.catch(() => {});
    } else if (type === 'done' && sending) {
      void sending
        .then(async (sent) => {
          await sleep(graceMs, undefined, { signal });
          const report: ControlFromServer = { type: 'report', received, sent };
          if (control.isOpen()) control.sendMessage(JSON.stringify(report));
        })
        .catch(() => {});
    }
  });
}

/** Sends numbered packets at a steady rate and returns how many really left the queue. */
async function sendPackets(channel: DataChannel, signal: AbortSignal): Promise<number> {
  const { packets, packetBytes, durationMs, drainTimeoutMs } = TEST_CONFIG.packetLoss;
  const startedAt = performance.now();
  let sent = 0;
  while (sent < packets) {
    await sleep(5, undefined, { signal });
    // Timers run late, so send whatever is due by now.
    const due = Math.min(packets, Math.ceil(((performance.now() - startedAt) / durationMs) * packets));
    for (; sent < due; sent++) {
      if (!channel.isOpen()) return sent;
      const packet = Buffer.alloc(packetBytes);
      packet.writeUInt32BE(sent, 0);
      channel.sendMessageBinary(packet);
    }
  }
  const deadline = performance.now() + drainTimeoutMs;
  while (channel.isOpen() && channel.bufferedAmount() > 0 && performance.now() < deadline) {
    await sleep(20, undefined, { signal });
  }
  // Packets stuck in our own queue were never on the network, so they are not lost.
  const stuck = channel.isOpen() ? Math.ceil(channel.bufferedAmount() / packetBytes) : 0;
  return sent - stuck;
}
