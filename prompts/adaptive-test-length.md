# Adaptive test length

Download and upload stop as soon as the result is good enough, so fast or steady connections
spend less time and data.

## Prompt

> Make the download and upload phases end at whichever comes first: the speed is stable, 10 seconds
> have passed, or 1 GB has been used. Record which one ended the phase.

## How it works

Each phase ends at the first of these, and the result records it in `stoppedBy`:

| `stoppedBy` | Rule |
|---|---|
| `stable` | The last five 500 ms windows, all after the 1.5 s warm-up, differ by no more than 5% |
| `time` | 10 seconds have passed |
| `data-cap` | The 1 GB allowance for this direction, including [fixed-size requests](measurements-by-size.md), has been handed out |

The stable rule cannot end a phase before 4 seconds (1.5 s warm-up plus five windows).
The difference is the fastest window minus the slowest, compared with their average.

On `data-cap`, the phase ends when the first of the four streams has nothing left to fetch or send,
while the others are still running at full speed.

A phase that moved no data is a failure, not a result of 0.

This rule applies to the sustained download and upload only. Ping and packet loss send a fixed number of requests
and packets.

## Files

`isStable` in `packages/shared/src/stats.ts`; `apps/web/lib/engine/throughput.ts`

## Check it

`npx vitest run packages/shared apps/web`
