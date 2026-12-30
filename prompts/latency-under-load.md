# Latency under load

Ping and jitter while the connection is busy. A large rise means calls and games suffer during downloads.

## Prompt

> While the sustained download and upload run, keep pinging the test server one request at a time.
> Report ping and jitter for each, next to the idle values, and list every ping.
> A failed ping must not fail the speed test. Stay within the browser's 6 connections.

## How it works

1. During each sustained speed phase, the browser sends a ping, waits 400 ms, and repeats.
2. Ping and jitter are worked out the same way as [when idle](ping-and-jitter.md).
3. The page shows them beside small arrows: ↓ while downloading, ↑ while uploading.
4. The latency cards show every ping: unloaded, during download and during upload.

Failed pings are left out. With fewer than two good ones, no value is shown.

## Files

`probeLatency` in `apps/web/lib/engine/latency.ts`; `apps/web/components/measurements.tsx`

## Check it

`npx vitest run apps/web`
