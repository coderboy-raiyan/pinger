'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { qualityStars, TEST_CONFIG, type QualityUse } from '@speedtest/shared';
import type { Results } from '../lib/engine/types.ts';
import { Icon, Info, type IconName } from './icons.tsx';
import { rise } from './motion.tsx';

const USES: { use: QualityUse; name: string; icon: IconName }[] = [
  { use: 'streaming', name: 'Streaming', icon: 'streaming' },
  { use: 'gaming', name: 'Gaming', icon: 'gaming' },
  { use: 'videoCalls', name: 'Video Calls', icon: 'video' },
];
const METRICS = {
  download: 'Download, at least (Mbps)',
  upload: 'Upload, at least (Mbps)',
  loadedPing: 'Latency under load, at most (ms)',
  jitter: 'Jitter, at most (ms)',
  loss: 'Packet loss, at most (%)',
} as const;

export function Quality({ results, running, done }: { results: Results; running: boolean; done: boolean }) {
  const [open, setOpen] = useState(false);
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
    <motion.section className="quality" variants={rise}>
      <h2>
        Network Quality Score <Info>How well this connection suits each use. The weakest measurement decides.</Info>{' '}
        <button type="button" className="link" aria-expanded={open} onClick={() => setOpen(!open)}>
          Learn more
        </button>
      </h2>
      <div className="panel">
        <ul>
          {USES.map(({ use, name, icon }) => {
            const stars = done ? qualityStars(use, input) : undefined;
            return (
              <li key={use}>
                <Icon name={icon} />
                <div>
                  {name}
                  <Stars count={stars} waiting={running} />
                  {done && !stars && <small>{input.loss === undefined ? 'Needs packet loss' : 'Needs latency under load'}</small>}
                </div>
              </li>
            );
          })}
        </ul>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              className="levels"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
            >
              <table>
                <caption>What each score needs for 2 / 3 / 4 / 5 stars</caption>
                <thead>
                  <tr>
                    <th scope="col">Measurement</th>
                    {USES.map((u) => (
                      <th scope="col" key={u.use}>
                        {u.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(METRICS).map(([metric, label]) => (
                    <tr key={metric}>
                      <th scope="row">{label}</th>
                      {USES.map(({ use }) => {
                        const levels = (TEST_CONFIG.quality[use] as Partial<Record<string, readonly number[]>>)[metric];
                        return <td key={use}>{levels?.join(' / ') ?? 'Not used'}</td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.section>
  );
}

function Stars({ count, waiting }: { count?: number; waiting: boolean }) {
  return (
    <span className={waiting ? 'stars stars-waiting' : 'stars'} role="img" aria-label={count ? `${count} of 5 stars` : 'No score yet'}>
      {[1, 2, 3, 4, 5].map((n) => (
        <motion.span
          // A new key replays the pop when a star is earned.
          key={`${n}-${count !== undefined && n <= count}`}
          className={count !== undefined && n <= count ? 'earned' : ''}
          initial={{ scale: 0.2, rotate: -40 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', bounce: 0.55, delay: n * 0.07 }}
        >
          <Icon name="star" />
        </motion.span>
      ))}
    </span>
  );
}
