'use client';

import type { CSSProperties } from 'react';
import { qualityStars, TEST_CONFIG, type QualityUse } from '@speedtest/shared';
import type { FailureCode, LatencyResult, LossResult, Phase, Results, SpeedResult } from '../lib/engine/types.ts';
import { formatBytes, formatMs, formatPercent, formatSpeed } from '../lib/format.ts';
import { IS_LOCAL_SERVER, SITE_NAME } from '../lib/site.ts';
import { useSpeedTest, type TestState } from '../lib/use-speed-test.ts';
import { AreaChart } from './area-chart.tsx';
import { Icon, Info } from './icons.tsx';
import { LatencyMeasurements, LossMeasurement, SizeMeasurements } from './measurements.tsx';
import { ServerLocation } from './server-location.tsx';

const PHASE_TEXT: Record<Phase, string> = {
  ping: 'Measuring ping…',
  download: 'Measuring download speed…',
  upload: 'Measuring upload speed…',
  loss: 'Checking for packet loss…',
};

const FAILURE_TEXT: Record<FailureCode, string> = {
  unreachable: 'Could not reach the test server. Check your connection and try again.',
  busy: 'The test server is running as many tests as it can. Try again in a minute.',
  interrupted: 'The connection dropped during the test. Try again.',
};

const LOSS_REASON: Record<Extract<LossResult, { ok: false }>['reason'], string> = {
  unsupported: 'This browser does not support WebRTC, which this check needs.',
  blocked: 'Could not connect over UDP. A firewall, VPN or browser setting may be blocking it.',
  interrupted: 'The connection dropped during this check.',
};

const STOP_TEXT: Record<NonNullable<SpeedResult['stoppedBy']>, string> = {
  stable: 'speed was steady',
  time: 'time limit reached',
  'data-cap': 'data limit reached',
};

const USES: { use: QualityUse; name: string; icon: 'streaming' | 'gaming' | 'video' }[] = [
  { use: 'streaming', name: 'Streaming', icon: 'streaming' },
  { use: 'gaming', name: 'Gaming', icon: 'gaming' },
  { use: 'videoCalls', name: 'Video Calls', icon: 'video' },
];

const MAX_DATA = `${(TEST_CONFIG.throughput.maxBytes * 2) / 1e9} GB`;

function statusText(state: TestState): string {
  switch (state.status) {
    case 'idle':
      return `Takes up to a minute and uses up to ${MAX_DATA} on fast connections.`;
    case 'running':
      return state.phase ? PHASE_TEXT[state.phase] : 'Connecting…';
    case 'done':
      return `Measured at ${state.finishedAt!.toLocaleTimeString()}`;
    case 'stopped':
      return 'Test stopped.';
    case 'failed':
      return FAILURE_TEXT[state.failure!];
  }
}

const speedText = (result?: SpeedResult) => (result ? Object.values(formatSpeed(result.mbps)).join(' ') : 'not measured');

function summary({ download, upload, ping }: Results): string {
  return `My ${SITE_NAME} speed test: ${speedText(download)} down, ${speedText(upload)} up${ping ? `, ${formatMs(ping.pingMs)} ms ping` : ''}.`;
}

function save(results: Results, measuredAt?: Date) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify({ measuredAt, ...results }, null, 2)], { type: 'application/json' }));
  link.download = `${SITE_NAME.toLowerCase()}-results.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

const share = (url: string) => window.open(url, '_blank', 'noopener,noreferrer');

export function SpeedTest() {
  const { state, start, stop } = useSpeedTest();
  const { results, status } = state;
  const running = status === 'running';
  const done = status === 'done';
  const progressOf = (phase: Phase) => {
    if (running && state.phase === phase) return state.progress;
    return results[phase] ? 1 : undefined;
  };
  const startLabel = status === 'idle' ? 'Start test' : 'Test again';

  return (
    <>
      <div className="top">
        <section aria-label="Your internet speed">
          <h2>Your Internet Speed</h2>
          <div className="headline">
            <Speed label="Download" kind="down" result={results.download} progress={progressOf('download')} />
            <Speed label="Upload" kind="up" result={results.upload} progress={progressOf('upload')} />
            <div className="side">
              <Latency
                label="Latency"
                testId="ping"
                help="Median time for a reply. The arrows show it while downloading and uploading."
                pick="pingMs"
                results={results}
              />
              <Latency label="Jitter" testId="jitter" help="How much latency varies from one ping to the next." pick="jitterMs" results={results} />
              <Loss result={results.loss} />
            </div>
          </div>

          <div className="controls">
            {running ? (
              <button type="button" className="button" onClick={stop}>
                <Icon name="stop" /> Stop test
              </button>
            ) : (
              <button type="button" className="button primary" onClick={start}>
                <Icon name={status === 'idle' ? 'play' : 'retry'} /> {startLabel}
              </button>
            )}
            <button
              type="button"
              className="icon-button"
              disabled={!done}
              onClick={() => share(`https://x.com/intent/post?text=${encodeURIComponent(summary(results))}`)}
              aria-label="Share on X"
              title="Share on X"
            >
              <b aria-hidden="true">𝕏</b>
            </button>
            <button
              type="button"
              className="icon-button"
              // Facebook shares a web address, so it needs a public one.
              disabled={!done || IS_LOCAL_SERVER}
              onClick={() => share(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.origin)}`)}
              aria-label="Share on Facebook"
              title={IS_LOCAL_SERVER ? 'Facebook sharing needs a public website' : 'Share on Facebook'}
            >
              <b aria-hidden="true">f</b>
            </button>
            <button
              type="button"
              className="icon-button"
              disabled={!done}
              onClick={() => save(results, state.finishedAt)}
              aria-label="Download results"
              title="Download results"
            >
              <Icon name="save" />
            </button>
            <p className={status === 'failed' ? 'status status-failed' : 'status'} role="status" data-status={status}>
              {statusText(state)}
            </p>
          </div>
        </section>
        <ServerLocation />
      </div>

      <Quality results={results} done={done} />

      <div className="measurements">
        <SizeMeasurements kind="download" groups={results.downloadSizes} />
        <SizeMeasurements kind="upload" groups={results.uploadSizes} />
        <section className="column">
          <LatencyMeasurements unloaded={results.ping} download={results.downloadLatency} upload={results.uploadLatency} />
          <LossMeasurement result={results.loss} />
        </section>
      </div>

      {IS_LOCAL_SERVER && (
        <footer className="footer">
          The test server runs on your own computer, so results show your computer’s speed, not your internet connection.
        </footer>
      )}
    </>
  );
}

function Speed(props: { label: string; kind: 'down' | 'up'; result?: SpeedResult; progress?: number }) {
  const { label, kind, result, progress } = props;
  const speed = result && formatSpeed(result.mbps);
  return (
    <div className={`speed speed-${kind}`}>
      <h3>
        {label} <Info>Average speed after the first moments of ramp-up.</Info>
      </h3>
      <p className="speed-value" data-testid={kind} data-mbps={result?.stoppedBy && result.mbps}>
        {speed ? speed.value : <NoValue />} <span className="unit">{speed?.unit ?? 'Mbps'}</span>
      </p>
      <Bar progress={progress} />
      <AreaChart series={result?.series ?? []} label={label} />
      <p className="note" data-testid={`${kind}-note`}>
        {result?.stoppedBy
          ? `${formatBytes(result.bytes)} in ${(result.durationMs / 1000).toFixed(1)} s, ${STOP_TEXT[result.stoppedBy]}`
          : result && `${formatBytes(result.bytes)} so far`}
      </p>
    </div>
  );
}

function Latency(props: { label: string; testId: string; help: string; pick: 'pingMs' | 'jitterMs'; results: Results }) {
  const { label, testId, help, pick, results } = props;
  const value = (r?: LatencyResult) => (r ? formatMs(r[pick]) : '–');
  return (
    <div className="side-stat">
      <h3>
        {label} <Info>{help}</Info>
      </h3>
      <p className="side-value" data-testid={testId}>
        {results.ping ? value(results.ping) : <NoValue />} <span className="unit">ms</span>
      </p>
      <p className="loaded">
        <span title="While downloading">
          <b className="arrow-down">↓</b> {value(results.downloadLatency)} ms
        </span>
        <span title="While uploading">
          <b className="arrow-up">↑</b> {value(results.uploadLatency)} ms
        </span>
      </p>
    </div>
  );
}

function Loss({ result }: { result?: LossResult }) {
  // The worse direction is what people notice; the note shows both.
  const worst = result?.ok ? Math.max(result.downloadPercent, result.uploadPercent) : undefined;
  return (
    <div className="side-stat">
      <h3>
        Packet Loss <Info>Share of small packets that never arrive, in the worse direction.</Info>
      </h3>
      <p className={result && !result.ok ? 'side-value side-text' : 'side-value'} data-testid="loss">
        {result && !result.ok ? 'Unavailable' : worst === undefined ? <NoValue /> : formatPercent(worst)}{' '}
        {(!result || result.ok) && <span className="unit">%</span>}
      </p>
      <p className="note" data-testid="loss-note">
        {result &&
          (result.ok
            ? `Download ${formatPercent(result.downloadPercent)}%, upload ${formatPercent(result.uploadPercent)}%`
            : LOSS_REASON[result.reason])}
      </p>
    </div>
  );
}

function Quality({ results, done }: { results: Results; done: boolean }) {
  const { download, upload, ping, downloadLatency, uploadLatency, loss } = results;
  const loaded = [downloadLatency?.pingMs, uploadLatency?.pingMs].filter((v) => v !== undefined);
  const input = {
    download: download?.mbps,
    upload: upload?.mbps,
    jitter: ping?.jitterMs,
    loadedPing: loaded.length ? Math.max(...loaded) : undefined,
    loss: loss?.ok ? Math.max(loss.downloadPercent, loss.uploadPercent) : undefined,
  };
  return (
    <section className="quality">
      <h2>
        Network Quality Score <Info>Stars come from speed, latency under load, jitter and loss. The worst one decides.</Info>
      </h2>
      <ul className="panel">
        {USES.map(({ use, name, icon }) => {
          const stars = done ? qualityStars(use, input) : undefined;
          return (
            <li key={use}>
              <Icon name={icon} />
              <div>
                {name}
                {stars ? (
                  <p className="stars" role="img" aria-label={`${stars} of 5 stars`}>
                    <span>{'★'.repeat(stars)}</span>
                    {'☆'.repeat(5 - stars)}
                  </p>
                ) : (
                  <p className="note">{!done ? 'Shown after a test' : input.loss === undefined ? 'Needs packet loss' : 'Needs latency under load'}</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function NoValue() {
  return (
    <>
      <span aria-hidden="true" className="no-value">
        –
      </span>
      <span className="visually-hidden">Not measured</span>
    </>
  );
}

/** Purely visual: the status line already tells screen readers which phase is running. */
function Bar({ progress }: { progress?: number }) {
  return (
    <div className="bar" aria-hidden="true">
      {progress !== undefined && progress < 1 && <div style={{ '--progress': progress } as CSSProperties} />}
    </div>
  );
}
