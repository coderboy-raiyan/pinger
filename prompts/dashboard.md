# Dashboard

The web page, branded Pinger, that runs a test and shows the results.

## Prompt

> Build a dark, data-focused speed test dashboard in Next.js, laid out like Cloudflare's but with our own
> name and logo (Pinger). Show large download and upload numbers with charts, then latency, jitter and packet
> loss, a server location panel, quality scores, and cards for every measurement. Use orange for download,
> purple for upload and blue for latency. Include start, stop and test again, a light theme and a phone layout.
> Say how much data a test may use before it starts. Explain every failure in plain words.

## How it works

- The test starts only when the visitor presses **Start test**, because it can use up to 2 GB.
  The same button becomes **Stop test**, then **Test again**.
- Results appear while they are measured, with a progress bar for download and upload.
  A status line says what is happening, then when the test finished.
- Stopping or failing keeps finished results and drops a number that was still being measured.
- Each finished speed shows how much data it used, how long it took and why it ended.
- Speeds below 1 Mbps are shown in kbps, and from 1,000 Mbps in Gbps.
- Packet loss shows the worse direction in large type, with both directions underneath.
  When it cannot be measured, it shows "Unavailable" and the reason.
- The page is dark until the visitor presses **Switch theme**; the choice is remembered.
- Small "i" marks explain each number.
- While the test server is local, a note says results show the computer, not the internet connection.

The other parts of the page have their own documents: [speed charts](speed-charts.md),
[measurements by size](measurements-by-size.md), [latency under load](latency-under-load.md),
[network quality score](network-quality-score.md), [server location](server-location.md) and
[share and save results](share-and-save-results.md).

| Variable | Default | Meaning |
|---|---|---|
| `NEXT_PUBLIC_TEST_SERVER_URL` | `http://127.0.0.1:4000` | [Test server](test-server.md) address, read at build time |

If the page is served from another address, add it to the server's `WEB_ORIGINS`.

## Files

`apps/web/app/`, `speed-test.tsx`, `theme-toggle.tsx` and `icons.tsx` in `apps/web/components/`, and `use-speed-test.ts`, `format.ts`, `site.ts` in `apps/web/lib/`

## Check it

Run `npm run dev`, then open http://localhost:3000. `npx vitest run apps/web` tests the number
formatting and the engine, not the page itself; the [accuracy check](accuracy-check.md) does that.
