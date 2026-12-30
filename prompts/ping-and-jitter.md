# Ping and jitter

**Ping** is the time a small request takes to reach the server and come back.
**Jitter** is how much that time changes from one request to the next.

## Prompt

> Measure ping and jitter from the browser. Send small requests to the test server one at a time.
> Throw away the first two, which open the connection, then time 20. Report the median as ping and
> the average change between consecutive times as jitter. Prefer the browser's own network timings.

## How it works

1. The browser requests `GET /ping` 22 times, one after another.
2. The first 2 are warm-ups and are not counted.
3. Ping is the median of the other 20, so one slow reply does not distort it.
4. Jitter is the average difference between each time and the next.

The browser's own network timing is used when it is available, because it leaves out time spent
waiting for JavaScript to run. The server sends `Timing-Allow-Origin` to allow this.
Without it, the browser times the request itself.

Each address has a random ending so that nothing answers from a cache.

## Files

`apps/web/lib/engine/latency.ts`; `median` and `jitter` in `packages/shared/src/stats.ts`

## Check it

`npx vitest run packages/shared apps/web`
