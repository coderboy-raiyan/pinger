# Pause and resume

Stop a test midway without losing the parts that finished.

## Prompt

> Add a pause button to the speed test. Pausing must stop all traffic at once and free the server's place.
> Resuming must skip the phases that finished and repeat only the one that was cut off.

## How it works

- **Pause** stops all traffic and ends the server session. Finished phases stay on the page.
- **Resume** opens a new session and continues. The phase that was cut off starts again from its beginning,
  because half a measurement is not a fair one.
- **Test again** starts from nothing, also while a test is running.
- Each session has its own 1 GB allowance per direction, so a test that was paused can use more than 2 GB in total.

## Files

`apps/web/lib/use-speed-test.ts`; the `finished` argument in `apps/web/lib/engine/index.ts`

## Check it

`npx vitest run apps/web`
