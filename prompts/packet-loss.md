# Packet loss

The share of small packets that never arrive, measured separately for upload and download.

## Prompt

> Measure packet loss between the browser and our own server over a WebRTC data channel with
> ordering and retransmission off. Send 1,000 numbered 64-byte packets each way over 5 seconds and
> report upload and download loss separately. Use a second, reliable channel for control messages.
> Never count packets still queued at the sender as lost.

## How it works

1. The browser sends a WebRTC offer to `POST /session/:id/loss`, and the server replies with an answer.
2. Two channels open: `loss` (numbered packets, never resent) and `control` (reliable messages).
3. The browser sends `start`, then both sides send 1,000 packets over 5 seconds.
4. The browser sends `done`. The server waits for packets to stop arriving and sends its count.
   The browser then does the same for the download direction.
5. "Stopped arriving" means nothing new for 1 s, or all 1,000 are in. The wait is at most 4 s.
6. Loss is the share of numbers missing **up to the highest number that arrived**.
   Duplicates are ignored.

Three details keep this accurate on slow or distant links:

- **Counting gaps, not "sent minus received".** Packets can still be queued at the sender when the
  test ends. Counting those as lost would overstate the loss.
- **Small packets.** Larger ones can be held back and bundled by SCTP, the protocol that
  carries the data channel.
- **A 1 s retransmit timer on the server.** The 200 ms default resends packets early on high-ping
  links, which hides loss.

The rate is low (about 0.2 Mbps each way, including headers) so the test measures the line rather
than congesting it.

Limits:

- Packets missing after the last one that arrived are not counted. An outage that begins during the
  test and never ends does not show as loss.
- If the highest number that arrived is among the first 99, there is too little to go on, and the
  result is `interrupted`.

If the test cannot be done, the result is "unavailable" with a reason, never 100% loss:

| Reason | Meaning |
|---|---|
| `unsupported` | The browser has no WebRTC |
| `blocked` | The connection could not be set up, for example because UDP is blocked (limit: 8 s) |
| `interrupted` | The connection was set up, but the test did not give a result |

The page also draws received and lost packets, both directions added together, as one bar.

A failed packet loss test keeps the other results. If your server is behind a firewall or router,
see the `RTC_` settings in [test server](test-server.md).

## Files

`apps/server/src/loss.ts`, `apps/web/lib/engine/loss.ts`, `packages/shared/src/packet-counter.ts`

## Check it

`npx vitest run apps/server/test/loss.test.ts packages/shared`

These check the server side with a simulated browser, and the counting. The browser side is checked
against a real network only by the [accuracy check](accuracy-check.md).
