'use client';

import type { CSSProperties, ReactNode } from 'react';
import { TEST_CONFIG } from '@speedtest/shared';
import type { FailureCode, LossResult, Phase, SpeedResult } from '../lib/engine/types.ts';
import { formatBytes, formatMs, formatPercent, formatSpeed } from '../lib/format.ts';
import { IS_LOCAL_SERVER, TEST_SERVER_HOST } from '../lib/site.ts';
import { useSpeedTest, type TestState } from '../lib/use-speed-test.ts';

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

const MAX_DATA = `${(TEST_CONFIG.throughput.maxBytes * 2) / 1e9} GB`;

function statusText(state: TestState): string {
  switch (state.status) {
    case 'idle':
      return `Takes up to 30 seconds and uses up to ${MAX_DATA} on fast connections.`;
    case 'running':
      return state.phase ? PHASE_TEXT[state.phase] : 'Connecting…';
    case 'done':
      return 'Test complete.';
    case 'stopped':
      return 'Test stopped.';
    case 'failed':
      return FAILURE_TEXT[state.failure!];
  }
}

export function SpeedTest() {
  const { state, start, stop } = useSpeedTest();
  const { results, status } = state;
  const running = status === 'running';
  const progressOf = (phase: Phase) => {
    if (running && state.phase === phase) return state.progress;
    return results[phase] ? 1 : undefined;
  };

  return (
    <>
      <section className="speeds" aria-label="Speed">
        <Speed label="Download" kind="down" result={results.download} progress={progressOf('download')} />
        <Speed label="Upload" kind="up" result={results.upload} progress={progressOf('upload')} />
      </section>

      <div className="controls">
        <button type="button" className={running ? 'button button-stop' : 'button'} onClick={running ? stop : start}>
          {running ? 'Stop test' : status === 'idle' ? 'Start test' : 'Test again'}
        </button>
        <p className={status === 'failed' ? 'status status-failed' : 'status'} role="status" data-status={status}>
          {statusText(state)}
        </p>
      </div>

      <section className="stats" aria-label="Connection quality">
        <Stat
          label="Ping"
          value={results.ping && formatMs(results.ping.pingMs)}
          unit="ms"
          progress={progressOf('ping')}
          note="Time for a reply from the server"
        />
        <Stat
          label="Jitter"
          value={results.ping && formatMs(results.ping.jitterMs)}
          unit="ms"
          progress={progressOf('ping')}
          note="How much ping varies"
        />
        <Loss result={results.loss} progress={progressOf('loss')} />
      </section>

      <footer className="footer">
        <p>
          Test server: <span>{TEST_SERVER_HOST}</span>
        </p>
        {IS_LOCAL_SERVER && (
          <p>This server runs on your own computer, so results show your computer’s speed, not your internet connection.</p>
        )}
      </footer>
    </>
  );
}

function Speed(props: { label: string; kind: 'down' | 'up'; result?: SpeedResult; progress?: number }) {
  const { label, kind, result, progress } = props;
  const speed = result && formatSpeed(result.mbps);
  return (
    <div className={`speed speed-${kind}`}>
      <h2>{label}</h2>
      <p className="speed-value" data-testid={kind} data-mbps={result?.stoppedBy && result.mbps}>
        {speed ? speed.value : <NoValue />} <span className="unit">{speed?.unit ?? 'Mbps'}</span>
      </p>
      <Bar progress={progress} />
      <p className="note">
        {result?.stoppedBy
          ? `${formatBytes(result.bytes)} in ${(result.durationMs / 1000).toFixed(1)} s, ${STOP_TEXT[result.stoppedBy]}`
          : result && `${formatBytes(result.bytes)} so far`}
      </p>
    </div>
  );
}

function Loss({ result, progress }: { result?: LossResult; progress?: number }) {
  if (result && !result.ok) {
    return <Stat label="Packet loss" value="Unavailable" note={LOSS_REASON[result.reason]} testId="loss" />;
  }
  // The worse direction is what people notice; the note shows both.
  const worst = result && Math.max(result.downloadPercent, result.uploadPercent);
  return (
    <Stat
      label="Packet loss"
      value={worst === undefined ? undefined : formatPercent(worst)}
      unit="%"
      progress={progress}
      testId="loss"
      note={
        result
          ? `Download ${formatPercent(result.downloadPercent)}%, upload ${formatPercent(result.uploadPercent)}%`
          : 'Data that never arrives'
      }
    />
  );
}

function Stat(props: { label: string; value?: string; unit?: string; note: ReactNode; progress?: number; testId?: string }) {
  const { label, value, unit, note, progress, testId } = props;
  return (
    <div className="stat">
      <h2>{label}</h2>
      <p className="stat-value" data-testid={testId ?? label.toLowerCase()}>
        {value ?? <NoValue />} {unit && <span className="unit">{unit}</span>}
      </p>
      <Bar progress={progress} />
      <p className="note">{note}</p>
    </div>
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
      {progress !== undefined && <div style={{ '--progress': progress } as CSSProperties} />}
    </div>
  );
}
