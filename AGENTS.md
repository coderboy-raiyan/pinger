# AGENTS.md

Guidance for anyone (human or AI) working in this repo.
Each feature has its own document in `prompts/`, listed in [prompts/README.md](prompts/README.md).

## What this is

**Pinger** is a Cloudflare-style internet speed test: download, upload, ping, jitter and packet loss.
It will become a public website. For now it runs locally only.

## Decisions already made (do not reverse without asking the owner)

| Topic | Decision |
|---|---|
| Name | Pinger (the internal package scope stays `@speedtest`) |
| Repository | `coderboy-raiyan/pinger` on GitHub, private until launch |
| Audience | Public website, later |
| Hosting | Local now; VPS or containers later (packet loss needs UDP) |
| Web | Next.js + TypeScript |
| Test server | Standalone Node server, never Next.js route handlers |
| Packet loss | WebRTC data channel straight to our server, not a TURN loopback |
| Test length | Adaptive: stop when stable, at 10 s, or at 1 GB per direction |
| Look | Matches Cloudflare's speed test closely in layout and colour, with our own name and logo; light theme optional |
| Animation | Motion (`motion/react`), free parts only; respects the visitor's reduced-motion setting |
| Outside services | OpenFreeMap maps and GeoJS IP lookup, called from the browser |

Out of scope for v1: history beyond the previous test, translations, accounts, a database.

## Layout

- `apps/web`: Next.js dashboard. The test engine (`lib/engine`) runs in the browser.
- `apps/server`: HTTP and WebRTC test server.
- `packages/shared`: settings (`config.ts`), result maths (`stats.ts`), wire types (`protocol.ts`).
- `scripts/check-accuracy.ts`: runs the real app in Chrome under known network limits.
- `prompts/`: one document per feature (`<feature-name>.md`); `README.md` is the index.

## Commands (run from the repo root, Node 24+)

| Command | Purpose |
|---|---|
| `npm install` | Install everything |
| `npm run dev` | Web on http://localhost:3000, test server on http://127.0.0.1:4000 |
| `npm test` | Unit and server tests |
| `npm run typecheck` | Type-check all three packages |
| `npm run build` | Production build of the web app |
| `npm run check:accuracy` | Accuracy check; needs Chrome and `npm run dev` running |

## Rules

- Node runs the TypeScript directly. Use `.ts` in relative imports and only erasable
  syntax (no enums, no parameter properties).
- All tunable test numbers belong in `packages/shared/src/config.ts`.
- Result maths stays pure and in `stats.ts`, with unit tests.
- Speeds are megabits per second, decimal (1 Mbps = 1,000,000 bits/s).
- Headline upload speed comes from bytes the **server received**, with server timestamps.
  Never use bytes the browser says it sent; those include local buffers.
  The fixed-size cards are timed in the browser, up to the server's confirmation of every byte.
- Test payloads are random so nothing on the path can compress them.
- Keep the test server on HTTP/1.1. HTTP/2 would put the parallel streams on one TCP connection.
- Browsers allow 6 HTTP/1.1 connections per host. Four streams, the stats poll
  and the latency probe use all 6 during upload, so do not add another.
- Avoid custom request headers to the test server: they trigger CORS preflights.
- If a measurement cannot be made, show why. Never show 0 or 100% as a stand-in.
- When you add a feature, add `prompts/<feature-name>.md` and a row in `prompts/README.md`.
  When a feature changes, update its file. Do both in the same change.
- Every feature or behaviour change also gets one short line at the top of "Changes" in
  `prompts/README.md`, in the same change: the date, what changed, and a link to the feature file.

## Git workflow

1. Branch from `main` for every feature: `feat/<name>` (or `fix/`, `docs/`).
2. Build the feature, add or update its document in `prompts/`, and add its "Changes" line.
3. Run `npm test`, `npm run typecheck`, and any check the feature needs. All must pass.
4. Merge into `main` with `git merge --no-ff`, then push both branches to GitHub.

Never merge with failing tests. Never commit `.env` files.
