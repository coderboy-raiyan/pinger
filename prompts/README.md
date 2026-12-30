# Features, step by step

Each step documents one feature in the order it was built:

- **Prompt**: what to ask an AI assistant (or a teammate) to build it again or extend it.
- **How it works**: the behaviour and the reasons behind it.
- **Files** and **Check it**: where it lives and how to verify it.

Read [AGENTS.md](../AGENTS.md) first for project decisions and rules.
Settings quoted here live in `packages/shared/src/config.ts`; that file wins if they differ.

---

## Step 1: Shared settings and result maths

**Prompt**

> Create a shared TypeScript package with all speed test settings, the messages exchanged between
> browser and server, and pure functions for median ping, jitter, throughput, stability, request
> sizing and packet loss. Unit-test every function, including empty and extreme inputs.

**How it works**

| Result | Calculation |
|---|---|
| Ping | Median of 20 round trips, so one slow reply does not distort it |
| Jitter | Average change between consecutive round trips |
| Speed | Bytes after warm-up ÷ time after warm-up, in Mbps |
| Warm-up | First 1.5 s, or 30% of the phase if that is shorter |
| Stable | Five consecutive 500 ms windows agree within 5% |
| Packet loss | (sent − received) ÷ sent |

A calculation with too little data returns `NaN`. The interface shows that as unavailable, never as 0.

**Files:** `packages/shared/src/`

**Check it:** `npx vitest run packages/shared`

---

## Step 2: Test server (download, upload, ping)

**Prompt**

> Build a standalone Node HTTP/1.1 test server in TypeScript with no web framework. It creates
> sessions, streams random bytes for download, counts uploaded bytes, and answers pings. Limit
> request size, data per session and simultaneous sessions. Ending a session must cut its open
> transfers. Test it over real HTTP.

**How it works**

| Request | Purpose |
|---|---|
| `GET /ping` | Tiny reply for measuring round trips |
| `GET /health` | For uptime checks |
| `POST /session` | Starts a test, returns its `id`; `503 busy` if the server is full |
| `GET /session/:id/download?bytes=N` | Sends exactly N random bytes |
| `POST /session/:id/upload` | Receives data and counts it |
| `GET /session/:id/upload` | Bytes received so far, with the server's clock |
| `POST /session/:id/loss` | Starts the packet loss test (step 3) |
| `POST /session/:id/end` | Ends the test and frees the slot |

- Payloads are random, so nothing on the way can compress them and inflate the result.
- Each session has a 1 GB cap per direction, and ends after 90 s even if the browser disappears.
- Only sites listed in `WEB_ORIGINS` can read responses from a browser.

| Variable | Default | Meaning |
|---|---|---|
| `HOST` | `127.0.0.1` | Address to listen on. Use `0.0.0.0` to accept other devices |
| `PORT` | `4000` | HTTP port |
| `WEB_ORIGINS` | localhost:3000 | Comma-separated sites allowed to use the server |
| `MAX_SESSIONS` | `4` | Simultaneous tests |
| `RTC_PORT_MIN`, `RTC_PORT_MAX` | any | UDP port range for packet loss |
| `RTC_ICE_SERVERS` | none | STUN server, if the test server is behind NAT |

**Files:** `apps/server/src/app.ts`, `sessions.ts`, `main.ts`

**Check it:** `npx vitest run apps/server/test/http.test.ts`, or `npm run dev:server` and open http://127.0.0.1:4000/health

---

## Step 3: Packet loss

**Prompt**

> Measure packet loss between the browser and our own server over a WebRTC data channel with
> ordering and retransmission off. Send 1,000 numbered 200-byte packets each way over 5 seconds and
> report upload and download loss separately. Use a second, reliable channel for control messages.
> Never count packets still waiting in a local queue as lost.

**How it works**

1. The browser sends a WebRTC offer to `POST /session/:id/loss`, and the server replies with an answer.
2. Two channels open: `loss` (unreliable, numbered packets) and `control` (reliable messages).
3. The browser sends `start`, then both sides send 1,000 packets over 5 seconds.
4. The browser sends `done`. The server waits 1 s for late packets, then reports what it received and sent.
5. Each side counts distinct packet numbers, so duplicates are ignored.

The rate is low (about 0.3 Mbps each way) so the test measures the line rather than congesting it.
If UDP is blocked the result is "unavailable" with a reason, not 100% loss.

**Files:** `apps/server/src/loss.ts`, and `apps/web/lib/engine/loss.ts` from step 4

**Check it:** `npx vitest run apps/server/test/loss.test.ts`
