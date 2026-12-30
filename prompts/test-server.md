# Test server

A standalone Node server that sends and receives the test data.

## Prompt

> Build a standalone Node HTTP/1.1 test server in TypeScript with no web framework. It creates
> sessions, streams random bytes for download, counts uploaded bytes, and answers pings. Limit
> request size, data per session and simultaneous sessions. Ending a session must cut its open
> transfers. Test it over real HTTP.

## How it works

Each test run gets a **session**. The browser asks for one, uses it, and then ends it.

| Request | Purpose |
|---|---|
| `GET /ping` | Tiny reply for [measuring round trips](ping-and-jitter.md) |
| `GET /health` | For uptime checks |
| `GET /info` | The address the server sees, and [where the server is](server-location.md) |
| `POST /session` | Starts a session and returns its `id` |
| `GET /session/:id/download?bytes=N` | [Sends exactly N random bytes](download-speed.md) |
| `POST /session/:id/upload` | [Receives data and counts it](upload-speed.md) |
| `GET /session/:id/upload` | Bytes received so far, with the server's clock |
| `POST /session/:id/loss` | [Starts the packet loss test](packet-loss.md) |
| `POST /session/:id/end` | Ends the session and frees its place |

Limits that protect the server:

- At most 4 sessions at once.
- At most 1 GB of download and 1 GB of upload per session.
- At most 32 MB in one download or upload request.
- One packet loss test per session.
- A session ends after 90 s, even if the browser disappears.
- Ending a session cuts its open downloads and uploads.

A refused request gets a JSON reply such as `{"error":"busy"}`:

| Error | Status | Meaning |
|---|---|---|
| `bad-request` | 400 | The request is not valid |
| `data-cap` | 403 | The session has used up its data |
| `unknown-session` | 404 | The session does not exist or has ended |
| `not-found` | 404 | No such address |
| `busy` | 503 | The server is full |

Only web sites listed in `WEB_ORIGINS` can read the server's replies from a browser.
Replies tell caches not to store or change them. The server uses HTTP/1.1 on purpose:
HTTP/2 would put all the parallel transfers on one connection.

Settings are environment variables:

| Variable | Default | Meaning |
|---|---|---|
| `HOST` | `127.0.0.1` | Address to listen on. Use `0.0.0.0` to accept other devices |
| `PORT` | `4000` | HTTP port |
| `WEB_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Sites allowed to use the server, separated by commas |
| `MAX_SESSIONS` | `4` | Sessions at once |
| `SERVER_CITY`, `SERVER_LAT`, `SERVER_LON` | none | Where the server is, for the map. Set all three |
| `RTC_PORT_MIN`, `RTC_PORT_MAX` | any | UDP port range for packet loss |
| `RTC_ICE_SERVERS` | none | STUN servers, needed only if the server is behind NAT (a router that hides its address) |

## Files

`apps/server/src/app.ts`, `sessions.ts`, `main.ts`

## Check it

`npx vitest run apps/server/test/http.test.ts`, or run `npm run dev:server` and open
http://127.0.0.1:4000/health
