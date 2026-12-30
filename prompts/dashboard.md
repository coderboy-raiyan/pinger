# Dashboard

The web page, branded Pinger, that runs a test and shows the results.

## Prompt

> Build a dark, data-focused speed test dashboard in Next.js, matching Cloudflare's layout and colours
> closely but with our own name and logo (Pinger). Show large download and upload numbers with charts, then latency, jitter and packet
> loss, a server location panel, quality scores, and cards for every measurement. Use orange for download,
> purple for upload and blue for latency. Include start, pause and test again, a light theme and a phone layout.
> Say how much data a test may use before it starts. Explain every failure in plain words.

## How it works

- The test starts only when the visitor presses **Start test**, because it can use up to 2 GB.
  It is then replaced by round pause and test-again buttons.
- Results appear while they are measured, with one thin progress line for the whole test.
  A status line says what is happening, then when the test finished.
- Pausing or failing keeps finished results and drops a number that was still being measured.
- The "i" beside each speed also says how much data it used, how long it took and why it ended.
- Speeds below 1 Mbps are shown in kbps, and from 1,000 Mbps in Gbps.
- Packet loss shows the worse direction in large type. The card below shows both directions, or a red box
  with the reason when it cannot be measured.
- All cards are visible from the start, and fill up as results arrive.
- The page is dark until the visitor presses **Switch theme**; the choice is remembered.
- Small "i" marks explain each number.
- While the test server is local, a note says results show the computer, not the internet connection.

The other parts of the page have their own documents: [speed charts](speed-charts.md),
[measurements by size](measurements-by-size.md), [latency under load](latency-under-load.md),
[network quality score](network-quality-score.md), [server location](server-location.md) and
[share and save results](share-and-save-results.md), [pause and resume](pause-and-resume.md),
[compare results](compare-results.md) and [motion and animation](motion-and-animation.md).

| Variable | Default | Meaning |
|---|---|---|
| `NEXT_PUBLIC_TEST_SERVER_URL` | `http://127.0.0.1:4000` | [Test server](test-server.md) address, read at build time |

If the page is served from another address, add it to the server's `WEB_ORIGINS`.

## Files

`apps/web/app/`, `speed-test.tsx`, `header.tsx` and `icons.tsx` in `apps/web/components/`, and `use-speed-test.ts`, `format.ts`, `site.ts` in `apps/web/lib/`

## Check it

Run `npm run dev`, then open http://localhost:3000. `npx vitest run apps/web` tests the number
formatting and the engine, not the page itself; the [accuracy check](accuracy-check.md) does that.
