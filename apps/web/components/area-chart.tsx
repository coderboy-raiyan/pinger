'use client';

import { useId, useState, type PointerEvent } from 'react';
import { percentile } from '@speedtest/shared';
import { formatSpeed } from '../lib/format.ts';

type Point = { t: number; mbps: number };

/** Speed over time, with a line at the 90th percentile. */
export function AreaChart({ series, label }: { series: Point[]; label: string }) {
  const [hover, setHover] = useState<number>();
  const gradient = useId();
  if (series.length < 2) return <div className="chart chart-empty" />;

  const end = series.at(-1)!.t;
  const start = series[0]!.t;
  const top = Math.max(...series.map((p) => p.mbps)) * 1.05 || 1;
  const p90 = percentile(
    series.map((p) => p.mbps),
    90,
  );
  const x = (p: Point) => ((p.t - start) / (end - start)) * 100;
  const y = (mbps: number) => 100 - (mbps / top) * 100;
  const line = series.map((p, i) => `${i ? 'L' : 'M'}${x(p).toFixed(2)} ${y(p.mbps).toFixed(2)}`).join('');
  const speed = (mbps: number) => Object.values(formatSpeed(mbps)).join(' ');

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * 100;
    setHover(series.reduce((best, p, i) => (Math.abs(x(p) - at) < Math.abs(x(series[best]!) - at) ? i : best), 0));
  };
  const point = hover === undefined ? undefined : series[hover];

  return (
    <div
      className="chart"
      role="img"
      aria-label={`${label} speed over ${(end / 1000).toFixed(0)} seconds. 90th percentile ${speed(p90)}.`}
      onPointerMove={move}
      onPointerLeave={() => setHover(undefined)}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.55" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.02" />
        </linearGradient>
        <path d={`${line}L100 100L0 100Z`} fill={`url(#${gradient})`} />
        <path d={line} className="chart-line" />
      </svg>
      <div className="chart-p90" style={{ top: `${y(p90)}%` }}>
        <span>90th percentile</span>
      </div>
      {point && (
        <>
          <div className="chart-cross" style={{ left: `${x(point)}%` }} />
          <div className="chart-dot" style={{ left: `${x(point)}%`, top: `${y(point.mbps)}%` }} />
          <div className="chart-tip" style={{ left: `${x(point)}%`, translate: `${-x(point)}% 0` }}>
            <strong>{speed(point.mbps)}</strong> at {(point.t / 1000).toFixed(1)} s
          </div>
        </>
      )}
    </div>
  );
}
