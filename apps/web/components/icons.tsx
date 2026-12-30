'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useId, useState } from 'react';

const LINES = {
  moon: 'M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  retry: 'M20 7.5A9 9 0 0 0 4 9m0 0h4.5M4 9V4.5M4 16.5A9 9 0 0 0 20 15m0 0h-4.5M20 15v4.5',
  pause: 'M7 5h3v14H7zM14 5h3v14h-3z',
  play: 'M8 5l11 7-11 7z',
  compare: 'M12 3a9 9 0 1 0 9 9M12 12l6-6m0 0h-4m4 0v4',
  save: 'M12 4v11m-4-4 4 4 4-4M4 16v3.5h16V16',
  image: 'M3 4h18v16H3zM3 17l5.5-6 4.500 5 3-3 5 5M15.500 8.500h.01',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2',
  streaming: 'M2 4h20v14H2zM10 8.2l5 2.8-5 2.8zM8 21h8',
  gaming: 'M7.5 5.5h9c3 0 4.500 2.500 5 6.500.6 4-.2 7-2.300 7-2 0-2.700-3-4.200-4.500h-6C7.500 16 6.800 19 4.800 19c-2.100 0-2.900-3-2.300-7 .5-4 2-6.500 5-6.500ZM6 10h4M8 8v4M15 11.200h.01M18 9h.01',
  video: 'M1.500 5.500h15v13h-15zM16.500 11l6-3.500v9l-6-3.500',
  chevron: 'M6 9l6 6 6-6',
  connection: 'M3 4h6v6H3zM15 4h6v6h-6zM15 15h6v5h-6zM9 7h6M12 7v10.500h3',
  building: 'M3 21h18M5 21V9h6v12M11 21V4h8v17M14.500 8h1M14.500 12h1M14.500 16h1',
  network: 'M6 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5ZM18 3a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5ZM18 16a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5ZM8.200 10.800l7.600-4M8.200 13.200l7.600 4',
  window: 'M3 4h18v16H3zM3 8.500h18',
  warning: 'M12 3.500 22 20.500H2ZM12 10v5M12 17.800h.01',
} as const;

const SOLIDS = {
  x: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  facebook:
    'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z',
  star: 'M12 1.500l3.200 6.900 7.500.9-5.500 5.200 1.400 7.400L12 18.300l-6.600 3.600 1.400-7.400L1.300 9.300l7.500-.9z',
} as const;

export type IconName = keyof typeof LINES | keyof typeof SOLIDS;

export function Icon({ name }: { name: IconName }) {
  const solid = name in SOLIDS;
  return (
    <svg className={solid ? 'icon icon-solid' : 'icon'} viewBox="0 0 24 24" aria-hidden="true">
      <path d={solid ? SOLIDS[name as keyof typeof SOLIDS] : LINES[name as keyof typeof LINES]} />
    </svg>
  );
}

/** A small "i" that explains what is beside it. */
export function Info({ children }: { children: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const show = () => setOpen(true);
  const hide = () => setOpen(false);
  return (
    <span className="info" onPointerEnter={show} onPointerLeave={hide}>
      <button type="button" aria-label="More information" aria-describedby={id} onFocus={show} onBlur={hide} onClick={show}>
        i
      </button>
      <span id={id} className="visually-hidden">
        {children}
      </span>
      <AnimatePresence>
        {open && (
          <motion.span
            className="tip"
            aria-hidden="true"
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
          >
            {children}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
