'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useId, useState, type PointerEvent } from 'react';
import { percentile } from '@speedtest/shared';
import { smoothCurve } from '../lib/chart.ts';
import { formatSpeed } from '../lib/format.ts';
import { SPRING } from './motion.tsx';

type Reading = { t: number; mbps: number };

/** Enough to look smooth at the size it is drawn. */
const CURVE_POINTS = 160;
/** Shorter than the time between readings, so the curve and its dots meet before the next one. */
const FLOW = { duration: 0.15, ease: 'linear' } as const;

/** Speed over time, with a dot for every reading and a line at the 90th percentile. */
export function AreaChart({ series, label }: { series: Reading[]; label: string }) {
  const [hover, setHover] = useState<number>();
  const gradient = useId();
  if (series.length < 2) return <div className="chart" />;

  const start = series[0]!.t;
  const end = series.at(-1)!.t;
  const speeds = series.map((r) => r.mbps);
  const top = Math.max(...speeds) || 1;
  const p90 = percentile(speeds, 90);
  const x = (r: Reading) => ((r.t - start) / (end - start)) * 100;
  const y = (mbps: number) => 100 - (mbps / top) * 100;
  const text = (mbps: number) => Object.values(formatSpeed(mbps)).join(' ');

  const line = smoothCurve(series.map((r) => ({ x: x(r), y: y(r.mbps) })), CURVE_POINTS)
    .map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join('');

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * 100;
    setHover(series.reduce((best, r, i) => (Math.abs(x(r) - at) < Math.abs(x(series[best]!) - at) ? i : best), 0));
  };
  const reading = hover === undefined ? undefined : series[hover];

  return (
    <div
      className="chart"
      role="img"
      aria-label={`${label} speed over ${((end - start) / 1000).toFixed(0)} seconds. 90th percentile ${text(p90)}.`}
      onPointerMove={move}
      onPointerLeave={() => setHover(undefined)}
    >
      <motion.svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        initial={{ clipPath: 'inset(-4% 100% -4% 0%)' }}
        animate={{ clipPath: 'inset(-4% 0% -4% 0%)' }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      >
        <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.65" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <motion.path initial={false} animate={{ d: `${line}L100 100L0 100Z` }} transition={FLOW} fill={`url(#${gradient})`} />
        <motion.path initial={false} animate={{ d: line }} transition={FLOW} className="chart-line" />
      </motion.svg>
      {series.map((r) => {
        const place = { left: `${x(r)}%`, top: `${y(r.mbps)}%` };
        return <motion.i key={r.t} initial={{ ...place, scale: 0 }} animate={{ ...place, scale: 1 }} transition={{ ...FLOW, scale: SPRING }} />;
      })}
      <motion.div className="chart-p90" initial={false} animate={{ top: `${y(p90)}%` }} transition={FLOW}>
        <span>90th percentile</span>
      </motion.div>
      <AnimatePresence>
        {reading && (
          <motion.div className="chart-hover" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
            <div className="chart-cross" style={{ left: `${x(reading)}%` }} />
            <div className="chart-dot" style={{ left: `${x(reading)}%`, top: `${y(reading.mbps)}%` }} />
            <div className="chart-tip" style={{ left: `${x(reading)}%`, translate: `${-x(reading)}% 0` }}>
              <strong>{text(reading.mbps)}</strong> at {(reading.t / 1000).toFixed(1)} s
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
