'use client';

export function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    const isDark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = isDark ? 'light' : 'dark';
    try {
      localStorage.setItem('theme', root.dataset.theme);
    } catch {
      // Storage is blocked; the choice still applies to this visit.
    }
  };
  return (
    <button type="button" className="quiet-button" onClick={toggle}>
      Switch theme
    </button>
  );
}
