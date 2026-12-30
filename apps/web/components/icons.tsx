const PATHS = {
  moon: 'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z',
  retry: 'M20 11a8 8 0 0 0-14-4L4 9m0-5v5h5M4 13a8 8 0 0 0 14 4l2-2m0 5v-5h-5',
  stop: 'M7 7h10v10H7z',
  play: 'M8 5l11 7-11 7z',
  save: 'M12 3v12m-5-5 5 5 5-5M4 20h16',
  streaming: 'M3 4h18v13H3zM10 8l5 3-5 3zM8 21h8',
  gaming: 'M7 7h10a5 5 0 0 1 5 6c0 6-4 5-6 2H8c-2 3-6 4-6-2a5 5 0 0 1 5-6ZM6 11h4M8 9v4M16 11h.01M18 9h.01',
  video: 'M3 6h12v12H3zM15 10l6-3v10l-6-3',
  chevron: 'M6 9l6 6 6-6',
} as const;

export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

/** A small "i" that explains a number. */
export function Info({ children }: { children: string }) {
  return (
    <span className="info" tabIndex={0} role="note" aria-label={children}>
      i<span aria-hidden="true">{children}</span>
    </span>
  );
}
