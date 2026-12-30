# Features

Every feature of Pinger has its own file in this folder. They are listed in the order they were built.

Read [AGENTS.md](../AGENTS.md) first for project decisions and rules.

| # | Feature | What it does | Status |
|---|---|---|---|
| 1 | [Shared settings and result maths](shared-settings-and-result-maths.md) | One place for test settings, message types and calculations | On main |
| 2 | [Test server](test-server.md) | The Node server that the browser tests against, with its limits | On main |
| 3 | [Ping and jitter](ping-and-jitter.md) | How fast a small request goes there and back, and how much that varies | On main |
| 4 | [Download speed](download-speed.md) | How fast data arrives from the server | On main |
| 5 | [Upload speed](upload-speed.md) | How fast data reaches the server | On main |
| 6 | [Packet loss](packet-loss.md) | The share of packets that never arrive, in each direction | On main |
| 7 | [Browser test engine](browser-test-engine.md) | Runs all measurements in order and reports progress | On main |
| 8 | [Adaptive test length](adaptive-test-length.md) | Ends download and upload as soon as the result is good enough | On main |
| 9 | [Dashboard](dashboard.md) | The web page that runs a test and shows the results | On main |
| 10 | [Accuracy check](accuracy-check.md) | Compares the app's results with known network conditions | On main |
| 11 | [Speed charts](speed-charts.md) | Speed over time for download and upload | On main |
| 12 | [Measurements by size](measurements-by-size.md) | Times single requests of fixed sizes and plots each one | On main |
| 13 | [Latency under load](latency-under-load.md) | Ping and jitter while downloading and uploading | On main |
| 14 | [Network quality score](network-quality-score.md) | Stars for streaming, gaming and video calls | On main |
| 15 | [Server location](server-location.md) | Map, provider and IP address | On main |
| 16 | [Share and save results](share-and-save-results.md) | Post a result or download it as a file | On main |
| 17 | [Pause and resume](pause-and-resume.md) | Stop a test midway and carry on later | On main |
| 18 | [Compare results](compare-results.md) | This test beside your previous one | On main |
| 19 | [Motion and animation](motion-and-animation.md) | How the page moves, and when it does not | On main |
| 20 | [About and privacy pages](about-and-privacy-pages.md) | What the numbers mean and who receives what | On main |
| 21 | [Prepare for launch](prepare-for-launch.md) | Make Pinger ready for a public server | Not built yet |

"On main" means the code is merged. "Not built yet" means it is only planned.

## Changes

What changed on `main`, newest first. The date is the day it was merged.

- **2026-12-30**: Results can be downloaded as a PNG image. See [share and save results](share-and-save-results.md).
- **2026-12-30**: The map now zooms by scrolling, its pins say what they are, and a button returns to them. If the map service does not answer, the page says so instead of loading forever. See [server location](server-location.md).
- **2026-12-30**: Speeds are written plainly, like 45.5 or 100 Mbps, with one decimal at most and no thousands comma. See [dashboard](dashboard.md).
- **2026-12-30**: Fixed Start doing nothing when pressed before the page had finished loading. See [dashboard](dashboard.md).
- **2026-12-30**: The page now moves like Cloudflare's speed test: a blurred start panel, a progress bar made of arrows, and stars that light up in turn. See [motion and animation](motion-and-animation.md).
- **2026-12-30**: Every speed is now shown in Mbps, instead of switching to kbps, Gbps or bit/s. See [dashboard](dashboard.md).
- **2026-12-30**: Redesigned the page to match Cloudflare's speed test closely, with [animation](motion-and-animation.md) throughout. See [dashboard](dashboard.md).
- **2026-12-30**: Tests can be [paused and resumed](pause-and-resume.md), and [compared](compare-results.md) with your previous one. Pause replaces Stop.
- **2026-12-30**: Fixed-size requests may take 10 s instead of 5 in each direction, and upload sends fewer of the smaller sizes. See [measurements by size](measurements-by-size.md).
- **2026-12-30**: The map now comes from OpenFreeMap instead of OpenStreetMap's own servers. See [server location](server-location.md).
- **2026-12-30**: Added [About and Privacy pages](about-and-privacy-pages.md).
- **2026-12-30**: Fixed ping and jitter disappearing when a test was stopped just after they finished. See [dashboard](dashboard.md).
- **2026-12-30**: Rebuilt the page with a dark layout, [speed charts](speed-charts.md), [measurements by size](measurements-by-size.md), [latency under load](latency-under-load.md), [quality scores](network-quality-score.md), a [server location map](server-location.md) and [sharing](share-and-save-results.md). See [dashboard](dashboard.md).
- **2026-12-30**: Every feature got its own document in this folder. See the [feature list](#features).
- **2026-12-30**: Added the Pinger web page, where visitors run a test and see the results. See [dashboard](dashboard.md).
- **2026-12-30**: Added `npm run check:accuracy`, which tests the app under known network conditions. See [accuracy check](accuracy-check.md).
- **2026-12-30**: Fixed packet loss results on slow or distant connections: packets still waiting to be sent no longer count as lost. See [packet loss](packet-loss.md).
- **2026-12-30**: Fixed speeds that read too low on high-ping connections, by making each request last about 3 seconds instead of 1. See [download speed](download-speed.md) and [upload speed](upload-speed.md).
- **2026-12-30**: Added the code that runs a full test in the browser and stops early when the speed is steady. See [browser test engine](browser-test-engine.md) and [adaptive test length](adaptive-test-length.md).
- **2026-12-30**: Added the test server for download, upload, ping and packet loss. See [test server](test-server.md).
- **2026-12-30**: Added the shared test settings and result calculations. See [shared settings and result maths](shared-settings-and-result-maths.md).
- **2026-12-30**: Set up the project and its working rules. See [AGENTS.md](../AGENTS.md).

## How each file is laid out

- **Prompt**: what to ask an AI assistant (or a teammate) to build it again or extend it.
- **How it works**: the behaviour and the reasons behind it.
- **Files** and **Check it**: where it lives and how to verify it.

Run `npm install` once before any "Check it" command, and run commands from the repo root.
Settings quoted in these files live in `packages/shared/src/config.ts`; that file wins if they differ.

## Adding a feature

Create `<feature-name>.md` in this folder with the parts above, and add a row to the table
in the same change. When a feature changes, update its file.
Either way, also add a line at the top of [Changes](#changes), dated the day you merge.
