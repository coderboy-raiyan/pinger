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
| 17 | [Prepare for launch](prepare-for-launch.md) | Make Pinger ready for a public server | Not built yet |

"On main" means the code is merged. "Not built yet" means it is only planned.

## How each file is laid out

- **Prompt**: what to ask an AI assistant (or a teammate) to build it again or extend it.
- **How it works**: the behaviour and the reasons behind it.
- **Files** and **Check it**: where it lives and how to verify it.

Run `npm install` once before any "Check it" command, and run commands from the repo root.
Settings quoted in these files live in `packages/shared/src/config.ts`; that file wins if they differ.

## Adding a feature

Create `<feature-name>.md` in this folder with the parts above, and add a row to the table
in the same change. When a feature changes, update its file.
