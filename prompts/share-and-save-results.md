# Share and save results

Post a finished result, or download it as a file.

## Prompt

> Add buttons to share a finished result on X and Facebook and to download it as a PNG image
> or all measurements as a JSON file. Draw the image in the browser, without a library.
> Use plain links, with no scripts from those sites. Turn off any button that cannot work yet.

## How it works

- **X** opens a new post with the speeds and ping filled in. The visitor decides whether to post it.
- **Facebook** shares the site's address, not the numbers. It is off while the test server is local,
  because Facebook needs a public website.
- **Download as image** saves `pinger-results.png` (2400 × 1260): both speeds with their charts, latency, jitter,
  packet loss, quality stars and the time. It is always dark, whichever theme is on. While the test server is
  local, the image says so.
- **Download all measurements** saves `pinger-results.json` with every measurement and the time.
- Neither file has the IP address, provider or position.
- The buttons appear when a test is complete. Nothing is stored on our server.

## Files

`apps/web/components/speed-test.tsx`, `apps/web/lib/result-image.ts`

## Check it

Run a test on the page, then press each button.
