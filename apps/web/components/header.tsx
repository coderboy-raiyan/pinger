'use client';

import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { SITE_NAME } from '../lib/site.ts';
import { Icon } from './icons.tsx';

const draw = (delay: number) => ({
  initial: { pathLength: 0 },
  animate: { pathLength: 1 },
  transition: { duration: 0.7, delay, ease: 'easeOut' as const },
});

export function Header() {
  return (
    <header className="header">
      <Link href="/" className="brand">
        <svg viewBox="5 5 21 21" aria-hidden="true">
          <motion.path d="M9 23a10 10 0 0 1 14-14" {...draw(0.35)} />
          <motion.path d="M14.5 23a5 5 0 0 1 8.5-8.5" {...draw(0.2)} />
          <motion.circle cx="22" cy="22" r="2.6" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.5 }} />
        </svg>
        {SITE_NAME} Speed Test
      </Link>
      <ThemeToggle />
    </header>
  );
}

function ThemeToggle() {
  const [light, setLight] = useState(false);
  useEffect(() => setLight(document.documentElement.dataset.theme === 'light'), []);

  const toggle = () => {
    const theme = light ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    setLight(!light);
    try {
      localStorage.setItem('theme', theme);
    } catch {
      // Storage is blocked; the choice still applies to this visit.
    }
  };
  return (
    <motion.button type="button" className="theme" onClick={toggle} whileTap={{ scale: 0.85 }} aria-label="Switch theme" title="Switch theme">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={String(light)}
          initial={{ rotate: -90, opacity: 0 }}
          animate={{ rotate: 0, opacity: 1 }}
          exit={{ rotate: 90, opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <Icon name={light ? 'sun' : 'moon'} />
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
