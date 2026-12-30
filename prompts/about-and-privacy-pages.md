# About and privacy pages

Two short pages, linked at the bottom of every page.

## Prompt

> Add an About page that explains each number in plain words, and a Privacy page that says who receives the
> visitor's IP address and what is kept in the browser. State only what the code really does.

## How it works

- **About** (`/about`) explains the measurements and how to get a fair result.
- **Privacy** (`/privacy`) lists who receives the visitor's IP address and what stays in the browser.
  Update it whenever an outside service or stored value changes.

There are no terms of use yet.

## Files

`apps/web/app/about/page.tsx`, `apps/web/app/privacy/page.tsx`

## Check it

Run `npm run dev`, then open http://localhost:3000/about and http://localhost:3000/privacy
