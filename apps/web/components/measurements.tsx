'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useId, useState } from 'react';
import { TEST_CONFIG } from '@speedtest/shared';
import { axis, boxOf } from '../lib/chart.ts';
import type { LatencyResult, LossResult, Results, SizeGroup } from '../lib/engine/types.ts';
import { formatCompact, formatMs, formatPercent, formatSize, formatSpeed } from '../lib/format.ts';
import { Icon, Info } from './icons.tsx';
import { rise, SPRING } from './motion.tsx';

const speedText = (mbps: number) => Object.values(formatSpeed(mbps)).join(' ');
const msText = (ms: number) => `${formatMs(ms)} ms`;

interface Plot {
  values: number[];
  /** The largest value on this axis, so cards side by side can be compared. */
  largest: number;
  unit: string;
  format: (value: number) => string;
  tick: (value: number) => string;
}

/**
 * The box holds the middle half of the values, with a solid line at the median and a dotted one
 * at the mean. Dots are single values; those beyond the whiskers are outliers.
 */
function BoxPlot({ values, largest, unit, format, tick }: Plot) {
  const { ticks, end } = axis(largest);
  const at = (v: number) => `${(v / end) * 100}%`;
  const box = boxOf(values);
  const summary = box
    ? `Median ${format(box.median)}, mean ${format(box.mean)}, middle half from ${format(box.q1)} to ${format(box.q3)}`
    : 'Nothing measured yet';
  return (
    <div className="plot" role="img" aria-label={summary} title={summary}>
      <span className="plot-unit">{unit}</span>
      <div className="plot-area">
        {ticks.map((t, i) => (
          <motion.span key={i} className="tick" initial={{ opacity: 0, left: at(t) }} animate={{ opacity: 1, left: at(t) }} transition={SPRING}>
            {tick(t)}
          </motion.span>
        ))}
        {box && (
          <>
            <Span className="whisker" from={box.low} to={box.high} end={end} />
            <Span className="box" from={box.q1} to={box.q3} end={end} />
            <Span className="mean" from={box.mean} end={end} />
            <Span className="median" from={box.median} end={end} />
          </>
        )}
        {values.map((v, i) => (
          <motion.i
            key={i}
            title={format(v)}
            style={{ top: `${26 + (i % 3) * 1.5}px` }}
            initial={{ scale: 0, left: at(v) }}
            animate={{ scale: 1, left: at(v) }}
            transition={SPRING}
          />
        ))}
      </div>
    </div>
  );
}

function Span({ className, from, to = from, end }: { className: string; from: number; to?: number; end: number }) {
  const place = { left: `${(from / end) * 100}%`, width: `${((to - from) / end) * 100}%` };
  return <motion.div className={className} initial={{ ...place, opacity: 0 }} animate={{ ...place, opacity: 1 }} transition={SPRING} />;
}

function Card({ title, count, kind, ...plot }: Plot & { title: string; count: string; kind: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <motion.div className={`card kind-${kind}`} variants={rise}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <span className="card-title">
          {title} <small>({count})</small>
        </span>
        <motion.span className="chevron" animate={{ rotate: open ? 180 : 0 }} transition={SPRING}>
          <Icon name="chevron" />
        </motion.span>
        <BoxPlot {...plot} />
      </button>
      <div id={id}>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              className="values"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <ol>
                {plot.values.map((v, i) => (
                  <li key={i}>{plot.format(v)}</li>
                ))}
                {plot.values.length === 0 && <li>Nothing measured.</li>}
              </ol>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

export function SizeMeasurements({ kind, results }: { kind: 'download' | 'upload'; results: Results }) {
  const plannedGroups = TEST_CONFIG.sizes.steps.map((s): SizeGroup => ({ bytes: s.bytes, planned: s[kind], mbps: [] }));
  const groups = results[`${kind}Sizes`] ?? plannedGroups;
  // Both directions share one axis.
  const all = [...(results.downloadSizes ?? []), ...(results.uploadSizes ?? [])].flatMap((g) => g.mbps);
  return (
    <section>
      <h2>
        {kind === 'download' ? 'Download' : 'Upload'} Measurements{' '}
        <Info>Single requests of a fixed size, one at a time. Sizes that would take too long are skipped.</Info>
      </h2>
      {groups.map((g) => (
        <Card
          key={g.bytes}
          kind={kind}
          title={`${formatSize(g.bytes)} ${kind} test`}
          count={`${g.mbps.length}/${g.planned}`}
          values={g.mbps}
          largest={Math.max(0, ...all)}
          unit="bit/s"
          format={speedText}
          tick={(mbps) => formatCompact(mbps * 1e6)}
        />
      ))}
    </section>
  );
}

export function LatencyMeasurements({ results }: { results: Results }) {
  const rows: { title: string; kind: string; result?: LatencyResult }[] = [
    { title: 'Unloaded latency', kind: 'latency', result: results.ping },
    { title: 'Latency during download', kind: 'download', result: results.downloadLatency },
    { title: 'Latency during upload', kind: 'upload', result: results.uploadLatency },
  ];
  const largest = Math.max(0, ...rows.flatMap((r) => r.result?.samples ?? []));
  return (
    <section>
      <h2>
        Latency Measurements <Info>Every reply time: when idle, and while downloading and uploading.</Info>
      </h2>
      {rows.map(({ title, kind, result }) => (
        <Card
          key={title}
          kind={kind}
          title={title}
          count={String(result?.samples.length ?? 0)}
          values={result?.samples ?? []}
          largest={largest}
          unit="ms"
          format={msText}
          tick={formatCompact}
        />
      ))}
    </section>
  );
}

const LOSS_REASON: Record<Extract<LossResult, { ok: false }>['reason'], string> = {
  unsupported: 'This browser does not support WebRTC, which this check needs.',
  blocked: 'Could not connect over UDP. A firewall, VPN or browser setting may be blocking it.',
  interrupted: 'The connection dropped during this check.',
};

/** Both directions, or why there is no result. */
export function lossNote(result: LossResult): string {
  return result.ok
    ? `Download ${formatPercent(result.downloadPercent)}%, upload ${formatPercent(result.uploadPercent)}%`
    : LOSS_REASON[result.reason];
}

export function LossMeasurement({ result }: { result?: LossResult }) {
  return (
    <section>
      <h2>
        Packet Loss Measurements <Info>1,000 small packets each way. Lost ones never arrived.</Info>
      </h2>
      <motion.div className="card card-static" variants={rise}>
        <p className="card-title">
          Packet Loss Test {result?.ok && <small>({`${result.received}/${result.expected}`})</small>}
        </p>
        {!result && <p className="muted">Not measured yet</p>}
        {result && !result.ok && (
          <motion.p className="error" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={SPRING}>
            <Icon name="warning" /> Unable to perform measurement: {lossNote(result)}
          </motion.p>
        )}
        {result?.ok && <LossBar {...result} />}
      </motion.div>
    </section>
  );
}

function LossBar(result: Extract<LossResult, { ok: true }>) {
  const { received, expected } = result;
  const lost = formatPercent(((expected - received) / expected) * 100);
  const got = formatPercent(100 - Number(lost)).replace('.0', '');
  return (
    <>
      <div className="loss-bar">
        <motion.div className="received" initial={{ width: 0 }} animate={{ width: `${(received / expected) * 100}%` }} transition={{ duration: 0.7, ease: 'easeOut' }} />
        {expected > received && (
          <motion.div className="lost" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} />
        )}
      </div>
      <p className="legend">
        <span>
          <b className="received" /> Received {got}%
        </span>
        <span>
          <b className="lost" /> Lost {lost}%
        </span>
      </p>
      <p className="muted">{lossNote(result)}</p>
    </>
  );
}
