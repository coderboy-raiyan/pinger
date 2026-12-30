# Accuracy check

A script that runs the real app in Chrome under known network conditions and compares the results
with them.

## Prompt

> Write a script that runs the real app in Chrome under known speed, ping and packet loss, and
> compares the results with those conditions. Use a UDP relay that drops packets and counts what it
> dropped. Run the scenarios side by side so the script finishes within a minute.

## How it works

Chrome limits the speed and adds the ping. A small relay between the page and the server drops
packet loss test traffic. Chrome's own packet loss setting is not used, because it covers only one
direction and does not drop the percentage it is given.

| Scenario | Down / up (Mbps) | Added ping | Packet loss down / up | Loss must be |
|---|---|---|---|---|
| `good` | 50 / 10 | 30 ms | none | 0% |
| `poor` (phone size) | 8 / 2 | 80 ms | 5% / 2% | within 2 points of what the relay dropped |
| `lossy` | 25 / 25 | 5 ms | 10% / 3% | within 1 point of what the relay dropped |
| `udp-blocked` | 20 / 5 | 15 ms | UDP blocked | "Unavailable" |

In every scenario the speeds must be within 10% of the limits, ping within 10 ms of the added
ping, and the page must show no errors. The script exits with an error if any check fails.

The four scenarios run at once and use all 4 of the server's default session places. If one fails
because the server is busy, close other running tests. A killed run holds its place for up to 90 s.

The relay needs a network connection with an IPv4 address other than `127.0.0.1`.
Set `WEB_URL` to check a page at another address than http://localhost:3000.

Numbers glide to their value on screen, so the script reads the final ones from `data-` attributes.

## Files

`scripts/check-accuracy.ts`, `scripts/lossy-relay.ts`

## Check it

With Chrome installed, run `npm run dev` in one terminal and `npm run check:accuracy` in another.
Screenshots go to `.tmp/`.
