# Upload speed

How fast data travels from the browser to the server, in Mbps.

## Prompt

> Measure upload speed with four parallel requests carrying random bytes. Take the speed from the
> bytes the server has received, with the server's timestamps, never from what the browser says
> it sent. Size each request to last about three seconds.

## How it works

1. The browser makes 32 MB of random data: one 1 MB random block, repeated.
2. Four requests to `POST /session/:id/upload` run at once. Sizes start at 250 kB and grow up to
   32 MB, as for [download](download-speed.md).
3. Every 200 ms the browser asks `GET /session/:id/upload` how many bytes have arrived and
   what time it is on the server.
4. Speed is worked out from those answers, leaving out the warm-up.

Only the server's count is used, because data the browser calls "sent" may still be waiting
inside your own computer. Four uploads, one progress request and one [ping](latency-under-load.md)
use all 6 connections a browser allows per server.

The server refuses a request that does not say its size, or that would pass the 1 GB session limit.

When the phase ends is described in [adaptive test length](adaptive-test-length.md).

## Files

`apps/web/lib/engine/throughput.ts`; `upload` in `apps/server/src/app.ts`

## Check it

`npx vitest run apps/server/test/http.test.ts apps/web`
