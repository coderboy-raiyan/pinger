import { setTimeout as sleep } from 'node:timers/promises';
import { PeerConnection, setSctpSettings, type DataChannel } from 'node-datachannel';
import {
  CONTROL_CHANNEL,
  LOSS_CHANNEL,
  PacketCounter,
  TEST_CONFIG,
  type ControlFromClient,
  type ControlFromServer,
} from '@speedtest/shared';

// The default of 200 ms fires early on high-ping links and resends packets, which hides loss.
setSctpSettings({ minRetransmitTimeout: 1000 });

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
  const counter = new PacketCounter();
  let sending: Promise<void> | undefined;

  loss.onMessage((message) => {
    if (typeof message === 'string') return;
    const bytes = message instanceof ArrayBuffer ? Buffer.from(message) : message;
    if (bytes.length >= 4) counter.add(bytes.readUInt32BE(0));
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
        .then(async () => {
          await counter.quiet((ms) => sleep(ms, undefined, { signal }));
          const { received, expected } = counter;
          const report: ControlFromServer = { type: 'report', received, expected };
          if (control.isOpen()) control.sendMessage(JSON.stringify(report));
        })
        .catch(() => {});
    }
  });
}

/** Sends numbered packets at a steady rate. */
async function sendPackets(channel: DataChannel, signal: AbortSignal): Promise<void> {
  const { packets, packetBytes, durationMs } = TEST_CONFIG.packetLoss;
  const startedAt = performance.now();
  let sent = 0;
  while (sent < packets) {
    await sleep(5, undefined, { signal });
    // Timers run late, so send whatever is due by now.
    const due = Math.min(packets, Math.ceil(((performance.now() - startedAt) / durationMs) * packets));
    for (; sent < due; sent++) {
      if (!channel.isOpen()) return;
      const packet = Buffer.alloc(packetBytes);
      packet.writeUInt32BE(sent, 0);
      channel.sendMessageBinary(packet);
    }
  }
}
