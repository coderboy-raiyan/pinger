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
> ordering and retransmission off. Send 1,000 numbered 64-byte packets each way over 5 seconds and
> report upload and download loss separately. Use a second, reliable channel for control messages.
> Never count packets still queued at the sender as lost.

**How it works**

1. The browser sends a WebRTC offer to `POST /session/:id/loss`, and the server replies with an answer.
2. Two channels open: `loss` (unreliable, numbered packets) and `control` (reliable messages).
3. The browser sends `start`, then both sides send 1,000 packets over 5 seconds.
4. The browser sends `done`. Each side waits until nothing has arrived for 1 s, then counts.
5. Loss is the share of missing numbers **below the highest number that arrived**.

Three details keep this accurate on slow or distant links. All were found by testing at 80 ms ping:

- **Counting gaps, not "sent minus received".** Packets can still be queued at the sender when the
  test ends. Counting those as lost once showed 46% loss on a link that was losing 5%.
- **Small packets.** Larger ones hit SCTP's congestion limit and were held back and bundled.
- **A 1 s retransmit timer on the server.** The 200 ms default resent packets early, which hid loss.

If fewer than 100 packets get through, no percentage is shown.
Limit: an outage that begins during the test and never ends is not counted as loss.

The rate is low (about 0.2 Mbps each way) so the test measures the line rather than congesting it.
If UDP is blocked the result is "unavailable" with a reason, not 100% loss.

**Files:** `apps/server/src/loss.ts`, and `apps/web/lib/engine/loss.ts` from step 4

**Check it:** `npx vitest run apps/server/test/loss.test.ts`

---

## Step 4: Browser test engine

**Prompt**

> Write the test engine that runs in the browser, separate from any UI. It runs ping, download,
> upload and packet loss in order, reports progress, and can be stopped at any time. Use four parallel
> transfers whose size adapts to the speed. Stop when the speed is stable, after 10 seconds, or at
> 1 GB per direction. Take upload speed from the server's byte count, not the browser's.

**How it works**

1. **Start:** opens a session. Fails with `unreachable` or `busy` if it cannot.
2. **Ping:** 2 warm-up requests, then 20 timed ones on the same connection.
3. **Download and upload:** four streams run at once. Requests start at 250 kB and grow up to 32 MB,
   aiming for about three seconds each, because every new request idles for one round trip. Speed is sampled every 200 ms.
4. **Packet loss:** runs last. If it fails, the speed results are kept.
5. **End:** the session is always closed, including on stop, error, or closing the page.

A connection lost halfway gives an `interrupted` error rather than a partial result.
Keep the tab visible during a test: browsers slow down timers in hidden tabs.

**Files:** `apps/web/lib/engine/`

**Check it:** `npx vitest run apps/web` (runs against the real test server)

---

## Step 5: Dashboard

**Prompt**

> Build a data-focused speed test dashboard in Next.js for the engine, with our own branding (Pinger).
> Show large download and upload numbers, with ping, jitter and packet loss below. Include start, stop
> and test again, progress per phase, light and dark themes, and a phone layout. Say how much data a
> test may use before it starts. Explain every failure in plain words.

**How it works**

- The test starts only when the visitor presses **Start test**, because it can use up to 2 GB.
- Numbers update live. Stopping keeps finished results and discards the one being measured.
- Each speed shows how much data it used, how long it took and why it ended.
- Packet loss shows the worse direction in large type, with both directions underneath.
- The theme follows the system until the visitor switches it; the choice is remembered.
- While the test server is local, a note says results show the computer, not the internet connection.

| Variable | Default | Meaning |
|---|---|---|
| `NEXT_PUBLIC_TEST_SERVER_URL` | `http://127.0.0.1:4000` | Test server address, read at build time |

**Files:** `apps/web/app/`, `apps/web/components/`, `apps/web/lib/use-speed-test.ts`, `apps/web/lib/site.ts`

**Check it:** `npm run dev`, then open http://localhost:3000

---

## Step 6: Accuracy check

**Prompt**

> Write a script that runs the real app in Chrome under known speed, ping and packet loss, and
> compares the results with those conditions. Use a UDP relay that drops packets and counts what it
> dropped. Run the scenarios side by side so the script finishes within a minute.

**How it works**

| Scenario | Down / up | Added ping | Packet loss | Must show |
|---|---|---|---|---|
| good | 50 / 10 Mbps | 30 ms | none | Speeds within 10%, ping within 10 ms, 0% loss |
| lossy | 25 / 25 Mbps | 5 ms | 10% / 3% | Loss within 1 point of what the relay dropped |
| poor (phone, dark) | 8 / 2 Mbps | 80 ms | 5% / 2% | Loss within 2 points of what the relay dropped |
| udp-blocked | 20 / 5 Mbps | 15 ms | UDP blocked | "Unavailable" with a reason |

Chrome limits speed and ping. Its own packet loss setting is not used: it affected downloads only and
showed 43% loss when set to 10%. Upload loss in the poor scenario is the least exact comparison,
because the relay cannot tell large acknowledgements from test packets.

If a scenario fails with "503", an earlier run was killed and its slot is still taken. Wait 90 s.

**Files:** `scripts/check-accuracy.ts`, `scripts/lossy-relay.ts`

**Check it:** `npm run dev` in one terminal, `npm run check:accuracy` in another. Screenshots go to `.tmp/`.

---

## Step 7: Prepare for launch (not built yet)

**Prompt**

> Prepare Pinger for a public VPS: Docker images for the web app and test server, HTTPS, per-visitor
> rate limits, a queue or clear message when the server is full, and documented firewall ports.

**To decide or do first**

- Choose a host with generous bandwidth; one test can use up to 2 GB.
- Open the UDP range set by `RTC_PORT_MIN` and `RTC_PORT_MAX`.
- HTTPS must stay on HTTP/1.1 for the test server (see AGENTS.md).
- Test from real devices on other networks. So far everything has been tested on one computer.
