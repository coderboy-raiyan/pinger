'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import type { FailureCode, LossResult, Phase, Results, SpeedResult } from '../lib/engine/types.ts';
import { progressSegments } from '../lib/progress.ts';
import { formatBytes, formatMs, formatPercent, formatSpeed } from '../lib/format.ts';
import { resultImage } from '../lib/result-image.ts';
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
import { StartGate } from './start-gate.tsx';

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

function statusText(state: TestState): ReactNode {
  switch (state.status) {
    case 'idle':
      return 'Ready';
    case 'running':
      return (
        <>
          <i className="spinner" /> {state.phase ? PHASE_TEXT[state.phase] : 'Connecting…'}
        </>
      );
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

function save(content: Blob, ending: 'png' | 'json') {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(content);
  link.download = `${SITE_NAME.toLowerCase()}-results.${ending}`;
  link.click();
  URL.revokeObjectURL(link.href);
}

const saveData = (results: Results, measuredAt: Date) =>
  save(new Blob([JSON.stringify({ measuredAt, ...results }, null, 2)], { type: 'application/json' }), 'json');

const share = (url: string) => window.open(url, '_blank', 'noopener,noreferrer');

export function SpeedTest() {
  const { state, start, pause, resume } = useSpeedTest();
  const [comparing, setComparing] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const { results, status, previous } = state;
  const idle = status === 'idle';
  const running = status === 'running';
  const done = status === 'done';
  const saveImage = () =>
    resultImage(results, state.finishedAt!).then(
      (image) => {
        setImageFailed(false);
        save(image, 'png');
      },
      (error: unknown) => {
        console.warn('image not saved', error);
        setImageFailed(true);
      },
    );
  const showComparison = comparing && done && previous;

  return (
    <motion.div className="dashboard" variants={cascade} initial="hidden" animate="shown">
      <div className="results">
        <motion.h2 variants={rise}>Your Internet Speed</motion.h2>
        <div className="gated">
          <div className="gated-content" inert={idle}>
            <motion.section variants={rise} aria-label="Your internet speed">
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
                {status === 'paused' ? (
                  <Round icon="play" label="Resume test" onClick={resume} />
                ) : (
                  <Round icon="pause" label="Pause test" onClick={pause} disabled={!running} />
                )}
                <Round icon="retry" label="Test again" onClick={start} />
                {done && (
                  <motion.div className="actions" variants={cascade} initial="hidden" animate="shown">
                    <Press
                      className="pill"
                      variants={rise}
                      disabled={!previous}
                      aria-expanded={Boolean(showComparison)}
                      onClick={() => setComparing(!comparing)}
                      title={previous ? 'Compare with your previous test' : 'Run a second test to compare'}
                    >
                      <Icon name="compare" /> Compare
                    </Press>
                    <Round
                      icon="x"
                      label="Share on X"
                      variants={rise}
                      onClick={() => share(`https://x.com/intent/post?text=${encodeURIComponent(shareText(results))}`)}
                    />
                    <Round
                      icon="facebook"
                      label={IS_LOCAL_SERVER ? 'Facebook sharing needs a public website' : 'Share on Facebook'}
                      variants={rise}
                      // Facebook shares a web address, so it needs a public one.
                      disabled={IS_LOCAL_SERVER}
                      onClick={() => share(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.origin)}`)}
                    />
                    <Round icon="image" label="Download as image (PNG)" variants={rise} onClick={saveImage} />
                    <Round
                      icon="save"
                      label="Download all measurements (JSON)"
                      variants={rise}
                      onClick={() => saveData(results, state.finishedAt!)}
                    />
                  </motion.div>
                )}
                <div className={`status status-${status}`}>
                  <p role="status" data-status={status}>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={`${status}-${state.phase}`}
                        className={state.phase && `phase-${state.phase}`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.15 }}
                      >
                        {statusText(state)}
                      </motion.span>
                    </AnimatePresence>
                  </p>
                  {(running || status === 'paused') && <Progress state={state} />}
                </div>
              </div>
              {done && imageFailed && <p role="alert">This browser could not make the image. The JSON download still works.</p>}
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
            <Quality results={results} running={running} done={done} />
          </div>
          <AnimatePresence>{idle && <StartGate onStart={start} />}</AnimatePresence>
        </div>
      </div>
      <ServerLocation />
      {!idle && (
        <motion.div className="measurements" variants={cascade} initial="hidden" animate="shown">
          <SizeMeasurements kind="download" results={results} />
          <SizeMeasurements kind="upload" results={results} />
          <div className="stack">
            <LatencyMeasurements results={results} />
            <LossMeasurement result={results.loss} />
          </div>
        </motion.div>
      )}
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

/** One arrow per step. The one being measured pulses. */
function Progress({ state }: { state: TestState }) {
  const segments = progressSegments(state.progress, state.results, state.phase);
  const finished = segments.filter((s) => s.state === 'finished').length;
  return (
    <div
      className="progress"
      role="progressbar"
      aria-label="Test progress"
      aria-valuenow={Math.round((finished / segments.length) * 100)}
    >
      {segments.map((s, i) => (
        <motion.span key={i} className={`phase-${s.phase} segment-${s.state}`} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: i * 0.012 }} />
      ))}
    </div>
  );
}

function Speed({ label, kind, result, active }: { label: string; kind: 'down' | 'up'; result?: SpeedResult; active: boolean }) {
  const final = result?.stoppedBy && result;
  const note = final
    ? `${formatBytes(final.bytes)} in ${(final.durationMs / 1000).toFixed(1)} s, ${STOP_TEXT[final.stoppedBy!]}`
    : undefined;
  return (
    <div className={`speed speed-${kind}`} data-testid={kind} data-mbps={final?.mbps} data-note={note}>
      <h3>
        {label} <Info>{`Average speed once the transfer is up to full speed.${note ? ` This test: ${note}.` : ''}`}</Info>
      </h3>
      <p className="speed-value">
        {result ? <GlidingNumber value={result.mbps} format={(mbps) => formatSpeed(mbps).value} /> : <NoValue active={active} />}{' '}
        {result && <span className="unit">Mbps</span>}
      </p>
      <AreaChart series={result?.series ?? []} label={label} />
    </div>
  );
}

function Latency(props: { label: string; testId: string; children: string; pick: 'pingMs' | 'jitterMs'; results: Results }) {
  const { label, testId, children, pick, results } = props;
  const value = results.ping?.[pick];
  const loaded = (name: string, arrow: string, kind: string, ms?: number) =>
    ms !== undefined && (
      <motion.span title={name} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
        <span className={`arrow kind-${kind}`}>{arrow}</span> <GlidingNumber value={ms} format={formatMs} /> ms
      </motion.span>
    );
  return (
    <div className="side-stat" data-testid={testId} data-value={value !== undefined ? formatMs(value) : undefined}>
      <h3>
        {label} <Info>{children}</Info>
      </h3>
      <p className="side-value">
        {value === undefined ? <NoValue /> : <GlidingNumber value={value} format={formatMs} />}{' '}
        {value !== undefined && <span className="unit">ms</span>}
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
      <span aria-hidden="true" className={active ? 'waiting' : undefined}>
        -
      </span>
      <span className="visually-hidden">Not measured</span>
    </>
  );
}
