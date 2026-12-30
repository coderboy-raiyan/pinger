# Download speed

How fast data travels from the server to the browser, in Mbps.

## Prompt

> Measure download speed with four parallel requests to the test server. Send random bytes so
> nothing can compress them. Size each request to last about three seconds. Count bytes as they
> arrive and leave the ramp-up at the start out of the result.

## How it works

This is the large number on the page. [Requests of fixed sizes](measurements-by-size.md) run just before it
and count towards the same 1 GB allowance.

1. Four requests to `GET /session/:id/download?bytes=N` run at once. When one finishes,
   the next one starts.
2. The first requests ask for 250 kB. Later ones are sized to last about 3 s at the speed just seen,
   growing at most 4 times per step, up to 32 MB.
3. The browser counts the bytes as they arrive and records the total every 200 ms.
4. Speed is the bytes after warm-up divided by the time after warm-up.
   Warm-up is the first 1.5 s, or 30% of the phase if that is shorter.

Requests are kept long because each new one waits one round trip before data flows. Short requests
would make a distant connection look slower than it is.

The server sends a block of random bytes, about 1 MB, over and over.

When the phase ends is described in [adaptive test length](adaptive-test-length.md).

## Files

`apps/web/lib/engine/throughput.ts`; `download` in `apps/server/src/app.ts`;
`throughputMbps` and `nextRequestBytes` in `packages/shared/src/stats.ts`

## Check it

`npx vitest run packages/shared apps/server/test/http.test.ts apps/web`
