# Dashboard

The web page, branded Pinger, that runs a test and shows the results.

## Prompt

> Build a data-focused speed test dashboard in Next.js for the engine, with our own branding (Pinger).
> Show large download and upload numbers, with ping, jitter and packet loss below. Include start, stop
> and test again, progress per phase, light and dark themes, and a phone layout. Say how much data a
> test may use before it starts. Explain every failure in plain words.

## How it works

- The test starts only when the visitor presses **Start test**, because it can use up to 2 GB.
  The same button becomes **Stop test**, then **Test again**.
- Ping, jitter and the two speeds update while they are measured. A status line says what is
  happening, and each result has its own progress bar.
- Stopping or failing keeps finished results and drops a speed that was still being measured.
  (Ping and jitter are also dropped if this happens before the first download reading.)
- Each finished speed shows how much data it used, how long it took and why it ended.
- Speeds of 1,000 Mbps or more are shown in Gbps.
- Packet loss shows the worse direction in large type, with both directions underneath.
  When it cannot be measured, it shows "Unavailable" and the reason.
- The theme follows the system until the visitor presses **Switch theme**; the choice is remembered.
- While the test server is local, a note says results show the computer, not the internet connection.

| Variable | Default | Meaning |
|---|---|---|
| `NEXT_PUBLIC_TEST_SERVER_URL` | `http://127.0.0.1:4000` | [Test server](test-server.md) address, read at build time |

If the page is served from another address, add it to the server's `WEB_ORIGINS`.

## Files

`apps/web/app/`, `apps/web/components/`, and `use-speed-test.ts`, `format.ts`, `site.ts` in `apps/web/lib/`

## Check it

Run `npm run dev`, then open http://localhost:3000. `npx vitest run apps/web` tests the number
formatting and the engine, not the page itself; the [accuracy check](accuracy-check.md) does that.
