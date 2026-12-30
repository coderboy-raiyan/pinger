# Features, step by step

Each step documents one feature in the order it was built:

- **Prompt**: what to ask an AI assistant (or a teammate) to build it again or extend it.
- **How it works**: the behaviour and the reasons behind it.
- **Files** and **Check it**: where it lives and how to verify it.

Read [AGENTS.md](../AGENTS.md) first for project decisions and rules.
Settings quoted here live in `packages/shared/src/config.ts`; that file wins if they differ.

---

## Step 1: Shared settings and result maths

**Prompt**

> Create a shared TypeScript package with all speed test settings, the messages exchanged between
> browser and server, and pure functions for median ping, jitter, throughput, stability, request
> sizing and packet loss. Unit-test every function, including empty and extreme inputs.

**How it works**

| Result | Calculation |
|---|---|
| Ping | Median of 20 round trips, so one slow reply does not distort it |
| Jitter | Average change between consecutive round trips |
| Speed | Bytes after warm-up ÷ time after warm-up, in Mbps |
| Warm-up | First 1.5 s, or 30% of the phase if that is shorter |
| Stable | Five consecutive 500 ms windows agree within 5% |
| Packet loss | (sent − received) ÷ sent |

A calculation with too little data returns `NaN`. The interface shows that as unavailable, never as 0.

**Files:** `packages/shared/src/`

**Check it:** `npx vitest run packages/shared`
