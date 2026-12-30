'use client';

import { motion } from 'motion/react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { TEST_CONFIG } from '@speedtest/shared';
import { SITE_NAME } from '../lib/site.ts';
import { Icon } from './icons.tsx';

const MAX_DATA = `${(TEST_CONFIG.throughput.maxBytes * 2) / 1e9} GB`;

/** Covers the blurred results until the visitor starts the first test. */
export function StartGate({ onStart }: { onStart: () => void }) {
  // The page arrives before its script does. Until then a press would be lost, so do not invite one.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <motion.div className="gate" exit={{ opacity: 0, backdropFilter: 'blur(0px)' }} transition={{ duration: 0.35, ease: 'easeOut' }}>
      <motion.button
        type="button"
        className="gate-start"
        aria-label="Start test"
        aria-busy={!ready}
        disabled={!ready}
        onClick={onStart}
        {...(ready && { whileHover: { scale: 1.1 }, whileTap: { scale: 0.95 } })}
        exit={{ scale: 1.3 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
      >
        <Icon name="play" />
        Start
      </motion.button>
      <p>
        A test takes up to a minute and {MAX_DATA} of data. When you run {SITE_NAME}, your IP address is shared with our
        test server, as our <Link href="/privacy">privacy policy</Link> explains.
      </p>
    </motion.div>
  );
}
