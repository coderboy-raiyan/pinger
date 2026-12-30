# Packet loss

The share of small packets that never arrive, shown separately for upload and download.

## Prompt

> Measure packet loss between the browser and our own server over a WebRTC data channel with
> ordering and retransmission off. Send 1,000 numbered 200-byte packets each way over 5 seconds and
> report upload and download loss separately. Use a second, reliable channel for control messages.
> Never count packets still waiting in a local queue as lost.

## How it works

1. The browser sends a WebRTC offer to `POST /session/:id/loss`, and the server replies with an answer.
2. Two channels open: `loss` (numbered packets, never resent) and `control` (reliable messages).
3. The browser sends `start`, then both sides send 1,000 packets over 5 seconds.
4. The browser sends `done`. Once the server has finished sending, it waits 1 s for late packets,
   then reports how many it received and sent.
5. Each side counts distinct packet numbers, so duplicates are ignored.
6. Loss is (sent − received) ÷ sent, for each direction.

The rate is low (about 0.3 Mbps each way) so the test measures the line rather than congesting it.
Packets still waiting in the sender's own queue after 3 s are taken off the "sent" count.

If the test cannot be done, the result is "unavailable" with a reason, never 100% loss:

| Reason | Meaning |
|---|---|
| `unsupported` | The browser has no WebRTC |
| `blocked` | The connection could not be set up, for example because UDP is blocked (limit: 8 s) |
| `interrupted` | The connection was set up, but the test did not finish |

A failed packet loss test keeps the other results. If your server is behind a firewall or router,
see the `RTC_` settings in [test server](test-server.md).

## Files

`apps/server/src/loss.ts`, `apps/web/lib/engine/loss.ts`

## Check it

`npx vitest run apps/server/test/loss.test.ts`

This checks the server side with a simulated browser. The browser side has no automated test
of a real measurement, because Node has no browser WebRTC.
