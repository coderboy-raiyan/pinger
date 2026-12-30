# Share and save results

Post a finished result, or download it as a file.

## Prompt

> Add buttons to share a finished result on X and Facebook and to download all measurements as a JSON file.
> Use plain links, with no scripts from those sites. Turn off any button that cannot work yet.

## How it works

- **X** opens a new post with the speeds and ping filled in. The visitor decides whether to post it.
- **Facebook** shares the site's address, not the numbers. It is off while the test server is local,
  because Facebook needs a public website.
- **Download** saves `pinger-results.json` with every measurement and the time. It has no IP address.
- All three are off until a test is complete. Nothing is stored on our server.

## Files

`apps/web/components/speed-test.tsx`

## Check it

Run a test on the page, then press each button.
