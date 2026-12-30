# Speed charts

Charts of download and upload speed during the test, drawn while it runs.

## Prompt

> Under each headline speed, draw a filled line chart of speed over time that grows during the test.
> Mark the 90th percentile with a line. Show the exact speed and time when the pointer is over it.
> Do not use a chart library. Make each update flow into the next.

## How it works

- Each point is the speed between two samples, about 200 ms apart, during the sustained measurement.
- The horizontal line marks the 90th percentile: 90% of the points are at or below it.
- The headline number is **not** that line. It is the average after warm-up
  (see [download speed](download-speed.md)).
- The curve is smooth but never goes above or below the points it joins. Dots mark the points once the
  test is finished.
- The chart includes the ramp-up at the start, which the headline leaves out.

## Files

`apps/web/components/area-chart.tsx`; `apps/web/lib/chart.ts`; `series` in `apps/web/lib/engine/throughput.ts`; `percentile` in `packages/shared/src/stats.ts`

## Check it

`npx vitest run packages/shared apps/web` for the numbers. For the drawing, run a test on the page.
