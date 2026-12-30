# Prepare for launch

**Not built yet.** This is the plan for making Pinger ready for a public server.

## Prompt

> Prepare Pinger for a public VPS: Docker images for the web app and test server, HTTPS, per-visitor
> rate limits, a queue or clear message when the server is full, and documented firewall ports.

## To decide or do first

- Choose a host with generous bandwidth; one test can use up to 2 GB.
- Open the UDP range set by `RTC_PORT_MIN` and `RTC_PORT_MAX` (see [test server](test-server.md)).
- With HTTPS, keep the test server on HTTP/1.1 (see [AGENTS.md](../AGENTS.md)).
- Set `SERVER_CITY`, `SERVER_LAT` and `SERVER_LON` so the map shows the server.
- Tell visitors that GeoJS and OpenStreetMap receive their IP address, and check both services' usage rules.
- Behind a proxy, `GET /info` reports the proxy's address type, so "Connected via" would need changing.
- Test from real devices on other networks.

A clear "server is full" message already exists in the [dashboard](dashboard.md); there is no queue.

## Files

None yet.

## Check it

Nothing to check yet.
