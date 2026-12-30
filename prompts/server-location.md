# Server location

A map of the visitor and the test server, with the visitor's provider and IP address.

## Prompt

> Add a panel with a map showing the visitor, the test server and a line between them. Below it, list
> IPv4 or IPv6, the server's location, the visitor's provider and IP address. Use services that need no key.
> Let visitors scroll to zoom, drag, press a pin to see what it is, and return to the pins with one button.
> If a lookup or the map fails, say so and keep the rest of the page working.

## How it works

When the page opens, the browser makes two requests:

- **GeoJS** (`get.geojs.io`) returns the visitor's public IP address, provider, and approximate position.
- **`GET /info`** on our [test server](test-server.md) returns IPv4 or IPv6 for the test connection,
  and the server's location if it is set.

The map is drawn by MapLibre with free maps from OpenFreeMap (`tiles.openfreemap.org`), which are based on
OpenStreetMap. It follows the light or dark theme, and shows place names in English and the local language.
Its background worker is copied into `apps/web/public/` by `next.config.ts`.

- Scrolling over the map zooms it, and dragging moves it. On touch screens moving it takes two fingers, so one
  finger can still scroll the page.
- Pressing a pin shows the visitor's city or the test server's. The round target button goes back to the pins.
- If the browser cannot draw the map, or the map service does not answer within 15 seconds, a message with
  **Try again** takes its place.

- **Privacy:** GeoJS and OpenFreeMap receive the visitor's IP address as soon as the page opens.
- The provider and IP address link to their pages on `bgp.he.net`. Nothing is sent there until they are pressed.
- Positions come from the IP address, so they can be wrong by a city or more, especially with a VPN.
- A test server on the same computer is shown at the visitor's position, as "This computer".
- For a remote server, set `SERVER_CITY`, `SERVER_LAT` and `SERVER_LON`. Otherwise it reads "Not set".

## Files

`apps/web/components/server-location.tsx`, `apps/web/lib/network.ts`; `/info` in `apps/server/src/app.ts`

## Check it

`npx vitest run apps/server/test/http.test.ts` for `/info`. For the map, open the page, then scroll, drag and press the pins.
