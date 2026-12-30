# Network quality score

One to five stars for streaming, gaming and video calls.

## Prompt

> Turn the results into 1 to 5 stars for streaming, gaming and video calls. Keep the limits in the shared
> settings. A score is only as good as its worst measurement. If a needed measurement is missing,
> say so instead of guessing.

## How it works

Each measurement earns stars from the table, and the lowest one is the score.
Each cell lists what is needed for 2 / 3 / 4 / 5 stars.

| Measurement | Streaming | Gaming | Video calls |
|---|---|---|---|
| Download, at least (Mbps) | 3 / 8 / 15 / 25 | 3 / 6 / 12 / 25 | 1 / 2.5 / 5 / 10 |
| Upload, at least (Mbps) | not used | not used | 0.5 / 1.5 / 3 / 8 |
| Ping under load, at most (ms) | 400 / 200 / 100 / 60 | 150 / 100 / 60 / 30 | 300 / 150 / 80 / 50 |
| Jitter, at most (ms) | not used | 50 / 30 / 15 / 8 | 60 / 30 / 15 / 8 |
| Packet loss, at most (%) | 5 / 2.5 / 1 / 0.5 | 3 / 1.5 / 0.5 / 0.1 | 5 / 2 / 1 / 0.5 |

- Ping under load and packet loss use the worse direction. Jitter is the idle value.
- The limits are our own judgement, not an official standard or Cloudflare's formula.
- **Learn more** on the page opens this same table.
- Scores appear once a test is complete. All three need packet loss, so there is no score when UDP is blocked.

## Files

`qualityStars` in `packages/shared/src/stats.ts`; `quality` in `packages/shared/src/config.ts`; `apps/web/lib/quality.ts`; `apps/web/components/quality.tsx`

## Check it

`npx vitest run packages/shared`
