# Measurements by size

Times single requests of fixed sizes, to show how small and large transfers differ.

## Prompt

> Before each sustained speed phase, send single requests of 100 kB, 1 MB, 10 MB and 25 MB, one at a time.
> Limit the time spent and skip sizes that would be too slow. Show each size as a card with a box plot,
> every value as a dot, and how many of the planned requests finished.

## How it works

| Size | Planned downloads | Planned uploads |
|---|---|---|
| 100 kB | 10 | 8 |
| 1 MB | 8 | 6 |
| 10 MB | 6 | 4 |
| 25 MB | 4 | 4 |

- Requests run one after another, smallest first, for at most 10 s in each direction.
  A request still running then is dropped, so a card can read "3/8".
- If the typical request of one size takes over 1 s, larger sizes are skipped. Their cards stay empty and read "0/4".
- Speed is the size divided by the whole time of the request, including the round trip.
  Small sizes therefore read lower than the headline speed.
- For upload, the time ends when the server confirms it has every byte. The browser's clock is used here;
  the headline upload speed still uses only the server's count and clock.
- These bytes count towards the 1 GB allowance.

In the box plot:

- The box holds the middle half of the values. The solid line is the median and the dotted one is the average.
- The thin line reaches the furthest value within 1.5 box lengths. Dots beyond it are outliers.
- Every card in both directions uses the same scale, so they can be compared.

Open a card to read every value.

## Files

`measureSizes` in `apps/web/lib/engine/throughput.ts`; `apps/web/components/measurements.tsx`; `apps/web/lib/chart.ts`; `sizes` in `packages/shared/src/config.ts`

## Check it

`npx vitest run apps/web`
