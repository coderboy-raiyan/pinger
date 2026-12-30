/** Always Mbps, so every speed on the page can be compared at a glance. */
export function formatSpeed(mbps: number): { value: string; unit: string } {
  const digits = mbps < 1 ? 3 : mbps < 10 ? 2 : mbps < 100 ? 1 : 0;
  const value = mbps.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return { value, unit: 'Mbps' };
}

export function formatMs(ms: number): string {
  // Three digits at most, and no trailing zeros: 3.74, 38.9, 533, 1.
  return String(Number(ms.toFixed(ms < 10 ? 2 : ms < 100 ? 1 : 0)));
}

export function formatPercent(percent: number): string {
  return percent === 0 ? '0' : percent.toFixed(1);
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`;
  return `${(bytes / 1e6).toFixed(bytes < 1e7 ? 1 : 0)} MB`;
}

/** A request size: 100 kB, 10 MB. */
export function formatSize(bytes: number): string {
  return bytes < 1e6 ? `${bytes / 1e3} kB` : `${bytes / 1e6} MB`;
}

/** Axis label: 0.05, 50, 2,000. */
export function formatTick(value: number): string {
  return value.toLocaleString('en-US', { maximumSignificantDigits: 3 });
}
