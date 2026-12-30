'use client';

import { percentile } from '@speedtest/shared';
import type { LatencyResult, LossResult, SizeGroup } from '../lib/engine/types.ts';
import { formatMs, formatPercent, formatSize, formatSpeed } from '../lib/format.ts';
import { Icon } from './icons.tsx';

/** A round number at or above the largest value, for the right end of an axis. */
function niceMax(value: number): number {
  const unit = 10 ** Math.floor(Math.log10(value || 1));
  return ([1, 2, 4, 5, 10].find((n) => n * unit >= value) ?? 10) * unit;
}

const speedText = (mbps: number) => Object.values(formatSpeed(mbps)).join(' ');
/** Axis labels are round numbers: 25.0 Mbps reads better as 25 Mbps. */
const tidy = (text: string) => text.replace(/\.?0+(?= )/, (zeros) => (zeros.startsWith('.') ? '' : zeros));
const msText = (ms: number) => `${formatMs(ms)} ms`;

/** A box from the lower to the upper quarter, a line at the median, and every value as a dot. */
function BoxPlot({ values, max, format }: { values: number[]; max: number; format: (v: number) => string }) {
  const at = (v: number) => `${(v / max) * 100}%`;
  const [low, q1, mid, q3, high] = [0, 25, 50, 75, 100].map((p) => percentile(values, p)) as [number, number, number, number, number];
  const summary = values.length
    ? `Median ${format(mid)}, from ${format(low)} to ${format(high)}`
    : 'Nothing measured';
  return (
    <div className="box-plot" role="img" aria-label={summary} title={summary}>
      <div className="box-area">
        {values.length > 0 && (
          <>
            <div className="whisker" style={{ left: at(low), width: at(high - low) }} />
            <div className="box" style={{ left: at(q1), width: at(q3 - q1) }} />
            <div className="median" style={{ left: at(mid) }} />
            {values.map((v, i) => (
              <i key={i} style={{ left: at(v), top: `${24 + (i % 3) * 5}px` }} title={format(v)} />
            ))}
          </>
        )}
        <div className="axis">
          <span>0</span>
          <span>{tidy(format(max / 2))}</span>
          <span>{tidy(format(max))}</span>
        </div>
      </div>
    </div>
  );
}

function Card(props: { title: string; count: string; values: number[]; max: number; format: (v: number) => string }) {
  const { title, count, values, max, format } = props;
  return (
    <details className="card">
      <summary>
        <span className="card-title">
          {title} <small>({count})</small>
        </span>
        <Icon name="chevron" />
        <BoxPlot values={values} max={max} format={format} />
      </summary>
      <ol className="values">
        {values.map((v, i) => (
          <li key={i}>{format(v)}</li>
        ))}
      </ol>
    </details>
  );
}

export function SizeMeasurements({ kind, groups }: { kind: 'download' | 'upload'; groups?: SizeGroup[] }) {
  const done = groups?.filter((g) => g.mbps.length) ?? [];
  const max = niceMax(Math.max(0, ...done.flatMap((g) => g.mbps)));
  return (
    <section className={`column column-${kind}`}>
      <h2>{kind === 'download' ? 'Download' : 'Upload'} Measurements</h2>
      {done.length === 0 && <p className="empty">Start a test to see each request.</p>}
      {done.map((g) => (
        <Card
          key={g.bytes}
          title={`${formatSize(g.bytes)} ${kind} test`}
          count={`${g.mbps.length}/${g.planned}`}
          values={g.mbps}
          max={max}
          format={speedText}
        />
      ))}
    </section>
  );
}

export function LatencyMeasurements(props: { unloaded?: LatencyResult; download?: LatencyResult; upload?: LatencyResult }) {
  const rows = [
    { title: 'Unloaded latency', kind: 'latency', result: props.unloaded },
    { title: 'Latency during download', kind: 'download', result: props.download },
    { title: 'Latency during upload', kind: 'upload', result: props.upload },
  ];
  const max = niceMax(Math.max(0, ...rows.flatMap((r) => r.result?.samples ?? [])));
  return (
    <>
      <h2>Latency Measurements</h2>
      {rows.every((r) => !r.result) && <p className="empty">Start a test to see each ping.</p>}
      {rows.map(
        (r) =>
          r.result && (
            <div key={r.title} className={`column-${r.kind}`}>
              <Card title={r.title} count={String(r.result.samples.length)} values={r.result.samples} max={max} format={msText} />
            </div>
          ),
      )}
    </>
  );
}

export function LossMeasurement({ result }: { result?: LossResult }) {
  if (!result?.ok) return null;
  const lost = result.expected - result.received;
  const lostShare = (lost / result.expected) * 100;
  return (
    <>
      <h2>Packet Loss Measurements</h2>
      <div className="card card-static">
        <p className="card-title">
          Packet Loss Test <small>({result.expected} packets counted, both directions)</small>
        </p>
        <div className="loss-bar" aria-hidden="true">
          <div className="received" style={{ flexGrow: result.received }} />
          {lost > 0 && <div className="lost" style={{ flexGrow: lost }} />}
        </div>
        <p className="legend">
          <span>
            <b className="received" /> Received {result.received} ({formatPercent(100 - Number(formatPercent(lostShare)))}%)
          </span>
          <span>
            <b className="lost" /> Lost {lost} ({formatPercent(lostShare)}%)
          </span>
        </p>
      </div>
    </>
  );
}
