/** Always Mbps, written plainly: 0.25, 4.6, 45.5, 100, 2345. */
export function formatSpeed(mbps: number): { value: string; unit: string } {
  // Very slow connections need more decimals, or they would read as 0. 99.95 and up rounds to 100.
  const digits = mbps < 0.1 ? 3 : mbps < 0.995 ? 2 : mbps < 99.95 ? 1 : 0;
  return { value: mbps.toFixed(digits), unit: 'Mbps' };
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

/** Axis label: 0.05, 50, 2000. */
export function formatTick(value: number): string {
  return value.toLocaleString('en-US', { maximumSignificantDigits: 3, useGrouping: false });
}
