'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { TEST_CONFIG } from '@speedtest/shared';
import type { FailureCode, LossResult, Phase, Results, SpeedResult } from '../lib/engine/types.ts';
import { formatBytes, formatMs, formatPercent, formatSpeed } from '../lib/format.ts';
import { summarise } from '../lib/previous-test.ts';
import { IS_LOCAL_SERVER, SITE_NAME } from '../lib/site.ts';
import { useSpeedTest, type TestState } from '../lib/use-speed-test.ts';
import { AreaChart } from './area-chart.tsx';
import { Compare } from './compare.tsx';
import { Icon, Info, type IconName } from './icons.tsx';
import { LatencyMeasurements, LossMeasurement, lossNote, SizeMeasurements } from './measurements.tsx';
import { cascade, GlidingNumber, rise, SPRING } from './motion.tsx';
import { Quality } from './quality.tsx';
import { ServerLocation } from './server-location.tsx';

const PHASE_TEXT: Record<Phase, string> = {
  ping: 'Measuring latency…',
  download: 'Measuring download speed…',
  upload: 'Measuring upload speed…',
  loss: 'Checking for packet loss…',
};

const FAILURE_TEXT: Record<FailureCode, string> = {
  unreachable: 'Could not reach the test server. Check your connection and try again.',
  busy: 'The test server is running as many tests as it can. Try again in a minute.',
  interrupted: 'The connection dropped during the test. Try again.',
};

const STOP_TEXT: Record<NonNullable<SpeedResult['stoppedBy']>, string> = {
  stable: 'speed was steady',
  time: 'time limit reached',
  'data-cap': 'data limit reached',
};

const MAX_DATA = `${(TEST_CONFIG.throughput.maxBytes * 2) / 1e9} GB`;

function statusText(state: TestState): ReactNode {
  switch (state.status) {
    case 'idle':
      return `Takes up to a minute and ${MAX_DATA} of data`;
    case 'running':
      return state.phase ? PHASE_TEXT[state.phase] : 'Connecting…';
    case 'paused':
      return 'Paused';
    case 'done':
      return (
        <>
          <Icon name="clock" /> Measured at <strong>{state.finishedAt!.toLocaleTimeString()}</strong>
        </>
      );
    case 'failed':
      return FAILURE_TEXT[state.failure!];
  }
}

const speedText = (result?: SpeedResult) => (result ? Object.values(formatSpeed(result.mbps)).join(' ') : 'not measured');

function shareText({ download, upload, ping }: Results): string {
  return `My ${SITE_NAME} speed test: ${speedText(download)} down, ${speedText(upload)} up${ping ? `, ${formatMs(ping.pingMs)} ms latency` : ''}.`;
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
  const { state, start, pause, resume } = useSpeedTest();
  const [comparing, setComparing] = useState(false);
  const { results, status, previous } = state;
  const running = status === 'running';
  const done = status === 'done';
  const showComparison = comparing && done && previous;

  return (
    <motion.div className="dashboard" variants={cascade} initial="hidden" animate="shown">
      <div className="results">
        <motion.section variants={rise} aria-label="Your internet speed">
          <h2>Your Internet Speed</h2>
          <div className="headline">
            <Speed label="Download" kind="down" result={results.download} active={running && state.phase === 'download'} />
            <Speed label="Upload" kind="up" result={results.upload} active={running && state.phase === 'upload'} />
            <div className="side">
              <Latency label="Latency" testId="ping" pick="pingMs" results={results}>
                Typical time for a reply when idle. The arrows show it while downloading and uploading.
              </Latency>
              <Latency label="Jitter" testId="jitter" pick="jitterMs" results={results}>
                How much latency changes from one reply to the next.
              </Latency>
              <Loss result={results.loss} />
            </div>
          </div>

          <div className="controls">
            {status === 'idle' ? (
              <Press className="pill start" onClick={start}>
                <Icon name="play" /> Start test
              </Press>
            ) : (
              <>
                {status === 'paused' ? (
                  <Round icon="play" label="Resume test" onClick={resume} />
                ) : (
                  <Round icon="pause" label="Pause test" onClick={pause} disabled={!running} />
                )}
                <Round icon="retry" label="Test again" onClick={start} />
              </>
            )}
            <Press
              className="pill"
              disabled={!done || !previous}
              aria-expanded={Boolean(showComparison)}
              onClick={() => setComparing(!comparing)}
              title={previous || !done ? 'Compare with your previous test' : 'Run a second test to compare'}
            >
              <Icon name="compare" /> Compare
            </Press>
            <Round
              icon="x"
              label="Share on X"
              disabled={!done}
              onClick={() => share(`https://x.com/intent/post?text=${encodeURIComponent(shareText(results))}`)}
            />
            <Round
              icon="facebook"
              label={IS_LOCAL_SERVER ? 'Facebook sharing needs a public website' : 'Share on Facebook'}
              // Facebook shares a web address, so it needs a public one.
              disabled={!done || IS_LOCAL_SERVER}
              onClick={() => share(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.origin)}`)}
            />
            <Round icon="save" label="Download results" disabled={!done} onClick={() => save(results, state.finishedAt)} />
            <p className={`status status-${status}`} role="status" data-status={status}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={`${status}-${state.phase}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.15 }}
                >
                  {statusText(state)}
                </motion.span>
              </AnimatePresence>
            </p>
          </div>
          <Progress state={state} />
          <AnimatePresence>
            {showComparison && (
              <motion.div
                className="comparison"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              >
                <Compare now={summarise(results, state.finishedAt!)} before={previous} />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>
        <Quality results={results} done={done} />
      </div>
      <ServerLocation />
      <SizeMeasurements kind="download" results={results} />
      <SizeMeasurements kind="upload" results={results} />
      <div className="stack">
        <LatencyMeasurements results={results} />
        <LossMeasurement result={results.loss} />
      </div>
      {IS_LOCAL_SERVER && (
        <p className="muted local-note">
          The test server runs on your own computer, so results show your computer’s speed, not your internet connection.
        </p>
      )}
    </motion.div>
  );
}

type PressProps = React.ComponentProps<typeof motion.button>;

function Press({ disabled, ...props }: PressProps) {
  return (
    <motion.button
      type="button"
      disabled={disabled}
      {...(!disabled && { whileHover: { scale: 1.06 }, whileTap: { scale: 0.92 } })}
      transition={SPRING}
      {...props}
    />
  );
}

function Round({ icon, label, ...props }: PressProps & { icon: IconName; label: string }) {
  return (
    <Press className="round" aria-label={label} title={label} {...props}>
      <Icon name={icon} />
    </Press>
  );
}

/** Purely visual: the status line already tells screen readers which phase is running. */
function Progress({ state }: { state: TestState }) {
  const order: Phase[] = ['ping', 'download', 'upload', 'loss'];
  const at = state.phase ? (order.indexOf(state.phase) + state.progress) / order.length : 0;
  return (
    <div className="progress" aria-hidden="true">
      <AnimatePresence>
        {state.status === 'running' && (
          <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: at }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: 'linear' }} />
        )}
      </AnimatePresence>
    </div>
  );
}

function Speed({ label, kind, result, active }: { label: string; kind: 'down' | 'up'; result?: SpeedResult; active: boolean }) {
  const final = result?.stoppedBy && result;
  const note = final
    ? `${formatBytes(final.bytes)} in ${(final.durationMs / 1000).toFixed(1)} s, ${STOP_TEXT[final.stoppedBy!]}`
    : undefined;
  // Keep one unit while the number glides, so it does not flicker between two.
  const unit = result ? formatSpeed(result.mbps).unit : 'Mbps';
  const inUnit = (mbps: number) => {
    const scaled = unit === 'Gbps' ? mbps / 1000 : unit === 'kbps' ? mbps * 1000 : mbps;
    return scaled.toFixed(unit === 'kbps' || scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2);
  };
  return (
    <div className={`speed speed-${kind}`} data-testid={kind} data-mbps={final?.mbps} data-note={note}>
      <h3>
        {label} <Info>{`Average speed once the transfer is up to full speed.${note ? ` This test: ${note}.` : ''}`}</Info>
      </h3>
      <p className="speed-value">
        {result ? <GlidingNumber value={result.mbps} format={inUnit} /> : <NoValue active={active} />} <span className="unit">{unit}</span>
      </p>
      <AreaChart series={result?.series ?? []} label={label} final={Boolean(final)} />
    </div>
  );
}

function Latency(props: { label: string; testId: string; children: string; pick: 'pingMs' | 'jitterMs'; results: Results }) {
  const { label, testId, children, pick, results } = props;
  const value = results.ping?.[pick];
  const loaded = (name: string, arrow: string, kind: string, ms?: number) => (
    <span title={name}>
      <span className={`arrow kind-${kind}`}>{arrow}</span>{' '}
      {ms === undefined ? '–' : <GlidingNumber value={ms} format={formatMs} />} ms
    </span>
  );
  return (
    <div className="side-stat" data-testid={testId} data-value={value !== undefined ? formatMs(value) : undefined}>
      <h3>
        {label} <Info>{children}</Info>
      </h3>
      <p className="side-value">
        {value === undefined ? <NoValue /> : <GlidingNumber value={value} format={formatMs} />} <span className="unit">ms</span>
      </p>
      <p className="loaded">
        {loaded('While downloading', '↓', 'download', results.downloadLatency?.[pick])}
        {loaded('While uploading', '↑', 'upload', results.uploadLatency?.[pick])}
      </p>
    </div>
  );
}

function Loss({ result }: { result?: LossResult }) {
  // The worse direction is what people notice; the card below shows both.
  const worst = result?.ok ? Math.max(result.downloadPercent, result.uploadPercent) : undefined;
  return (
    <div
      className="side-stat"
      data-testid="loss"
      data-value={result && (worst === undefined ? 'Unavailable' : formatPercent(worst))}
      data-note={result && lossNote(result)}
    >
      <h3>
        Packet Loss <Info>Share of small packets that never arrive, in the worse direction.</Info>
      </h3>
      <p className="side-value">
        {worst !== undefined ? (
          <>
            <GlidingNumber value={worst} format={formatPercent} /> <span className="unit">%</span>
          </>
        ) : result ? (
          <span className="unavailable">Unavailable</span>
        ) : (
          <NoValue />
        )}
      </p>
    </div>
  );
}

function NoValue({ active = false }: { active?: boolean }) {
  return (
    <>
      <motion.span
        aria-hidden="true"
        className="no-value"
        animate={{ opacity: active ? [1, 0.25, 1] : 1 }}
        transition={active ? { duration: 1.2, repeat: Infinity } : { duration: 0.2 }}
      >
        -
      </motion.span>
      <span className="visually-hidden">Not measured</span>
    </>
  );
}
