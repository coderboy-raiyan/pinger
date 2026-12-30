# Server location

A map of the visitor and the test server, with the visitor's provider and IP address.

## Prompt

> Add a panel with a map showing the visitor, the test server and a line between them. Below it, list
> IPv4 or IPv6, the server's location, the visitor's provider and IP address. Use services that need no key.
> If a lookup fails, say so and keep the rest of the page working.

## How it works

When the page opens, the browser makes two requests:

- **GeoJS** (`get.geojs.io`) returns the visitor's public IP address, provider, and approximate position.
- **`GET /info`** on our [test server](test-server.md) returns IPv4 or IPv6 for the test connection,
  and the server's location if it is set.

The map uses Leaflet with OpenStreetMap tiles, darkened by CSS in the dark theme.

- **Privacy:** GeoJS and OpenStreetMap receive the visitor's IP address as soon as the page opens.
- Positions come from the IP address, so they can be wrong by a city or more, especially with a VPN.
- A test server on the same computer is shown at the visitor's position, as "This computer".
- For a remote server, set `SERVER_CITY`, `SERVER_LAT` and `SERVER_LON`. Otherwise it reads "Not set".

## Files

`apps/web/components/server-location.tsx`, `apps/web/lib/network.ts`; `/info` in `apps/server/src/app.ts`

## Check it

`npx vitest run apps/server/test/http.test.ts` for `/info`. For the map, open the page.
