'use client';

import { Icon } from './icons.tsx';

export function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try {
      localStorage.setItem('theme', root.dataset.theme);
    } catch {
      // Storage is blocked; the choice still applies to this visit.
    }
  };
  return (
    <button type="button" className="icon-button plain" onClick={toggle} aria-label="Switch theme" title="Switch theme">
      <Icon name="moon" />
    </button>
  );
}
