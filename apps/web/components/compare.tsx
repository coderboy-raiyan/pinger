'use client';

import { formatMs, formatPercent, formatSpeed } from '../lib/format.ts';
import type { Summary } from '../lib/previous-test.ts';

const speed = (mbps: number) => Object.values(formatSpeed(mbps)).join(' ');
const ms = (value: number) => `${formatMs(value)} ms`;

const ROWS: { key: Exclude<keyof Summary, 'at'>; name: string; format: (v: number) => string; higherIsBetter?: boolean }[] = [
  { key: 'download', name: 'Download', format: speed, higherIsBetter: true },
  { key: 'upload', name: 'Upload', format: speed, higherIsBetter: true },
  { key: 'ping', name: 'Latency', format: ms },
  { key: 'jitter', name: 'Jitter', format: ms },
  { key: 'loss', name: 'Packet loss', format: (v) => `${formatPercent(v)}%` },
];

function verdict(now: number, before: number, higherIsBetter?: boolean): string {
  if (Math.abs(now - before) <= 0.02 * Math.max(now, before)) return 'About the same';
  return now > before === Boolean(higherIsBetter) ? 'Better' : 'Worse';
}

/** This test beside the one before it. */
export function Compare({ now, before }: { now: Summary; before: Summary }) {
  return (
    <table>
      <caption>Compared with your test on {new Date(before.at).toLocaleString()}</caption>
      <thead>
        <tr>
          <th scope="col">Measurement</th>
          <th scope="col">Now</th>
          <th scope="col">Before</th>
          <th scope="col">Change</th>
        </tr>
      </thead>
      <tbody>
        {ROWS.map(({ key, name, format, higherIsBetter }) => {
          const [a, b] = [now[key], before[key]];
          return (
            <tr key={key}>
              <th scope="row">{name}</th>
              <td>{a === undefined ? 'Not measured' : format(a)}</td>
              <td>{b === undefined ? 'Not measured' : format(b)}</td>
              <td>{a === undefined || b === undefined ? '–' : verdict(a, b, higherIsBetter)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
