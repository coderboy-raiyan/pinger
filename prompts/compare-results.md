# Compare results

Shows the test that just finished beside the one before it.

## Prompt

> Remember the main numbers of the last test in the browser only. After the next test, let a Compare button
> open a table with both, and say in words whether each number got better or worse.

## How it works

- When a test completes, its download, upload, latency, jitter and packet loss are saved in this browser
  (`localStorage`, key `pinger-last-test`). Only one test is kept, and nothing goes to the server.
- **Compare** works from the second completed test on. Until then it is off.
- A difference of 2% or less reads "About the same". Otherwise it reads "Better" or "Worse".
- If the browser blocks storage, the button stays off.

## Files

`apps/web/components/compare.tsx`, `apps/web/lib/previous-test.ts`

## Check it

Run two tests on the page, then press **Compare**.
