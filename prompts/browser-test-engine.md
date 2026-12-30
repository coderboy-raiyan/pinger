# Browser test engine

The code in the browser that runs a whole speed test. It has no user interface of its own; the [dashboard](dashboard.md) provides one.

## Prompt

> Write the test engine that runs in the browser, separate from any UI. It runs ping, download,
> upload and packet loss in order, reports progress, and can be stopped at any time. Always close
> the server session, and say why when a test fails.

## How it works

Call `runSpeedTest(server, signal, onUpdate)`. Then:

1. It opens a session on the [test server](test-server.md).
2. It measures [ping and jitter](ping-and-jitter.md), [download](download-speed.md),
   [upload](upload-speed.md) and [packet loss](packet-loss.md), one at a time so they do not
   disturb each other.
   Each speed phase first sends [fixed-size requests](measurements-by-size.md), then measures the
   sustained speed with [pings running beside it](latency-under-load.md).
3. It calls `onUpdate` with the current phase, its progress from 0 to 1, and the results so far.
4. It returns the results and closes the session. The session is also closed on stop, on error,
   and when the page is closed.

Stop a test by aborting `signal`. To carry on later, pass the finished results as a fourth argument
(see [pause and resume](pause-and-resume.md)). A failed test throws a `SpeedTestError` with a code:

| Code | Meaning |
|---|---|
| `unreachable` | No session could be opened |
| `busy` | The server is full |
| `interrupted` | The test started but ping, download or upload failed |

Keep the tab visible during a test: browsers slow down timers in hidden tabs.

## Files

`apps/web/lib/engine/` (`index.ts` is the entry point, `types.ts` describes the results)

## Check it

`npx vitest run apps/web` (runs against the real test server)
