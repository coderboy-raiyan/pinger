# Shared settings and result maths

The browser and the server use one package for test settings, messages and calculations,
so the two sides cannot disagree.

## Prompt

> Create a shared TypeScript package with all speed test settings, the messages exchanged between
> browser and server, and pure functions for median ping, jitter, throughput, stability, request
> sizing and packet loss. Unit-test every function, including empty and extreme inputs.

## How it works

The package is named `@speedtest/shared` and has four parts:

- `config.ts`: every number you can tune.
- `protocol.ts`: the shapes of the messages and the server's error codes.
- `stats.ts`: the calculations. They are pure: the same input always gives the same output.
- `packet-counter.ts`: counts numbered packets as they arrive, for [packet loss](packet-loss.md).

| Function | Result |
|---|---|
| `median` | Middle value, used for [ping](ping-and-jitter.md) |
| `jitter` | Average change between one value and the next |
| `toMbps` | Bytes and milliseconds turned into Mbps (1 Mbps = 1,000,000 bits/s) |
| `throughputMbps` | Speed after the warm-up period |
| `isStable` | Whether the speed has [stopped changing](adaptive-test-length.md) |
| `nextRequestBytes` | How big the next download or upload request should be |
| `lossPercent` | (expected − received) ÷ expected, as a percentage |

When there is too little data, `median`, `jitter`, `toMbps`, `throughputMbps` and `lossPercent`
return `NaN` ("not a number"). This keeps a missing result from looking like a real 0.

## Files

`packages/shared/src/`, with tests in `packages/shared/test/stats.test.ts`

## Check it

`npx vitest run packages/shared`
