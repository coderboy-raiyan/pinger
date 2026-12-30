export function formatSpeed(mbps: number): { value: string; unit: string } {
  if (mbps >= 1000) return { value: (mbps / 1000).toFixed(2), unit: 'Gbps' };
  if (mbps < 1) return { value: (mbps * 1000).toFixed(0), unit: 'kbps' };
  return { value: mbps.toFixed(mbps < 10 ? 2 : mbps < 100 ? 1 : 0), unit: 'Mbps' };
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

/** Short axis label: 200K, 50M, 2.5G. */
export function formatCompact(value: number): string {
  for (const [size, suffix] of [[1e9, 'G'], [1e6, 'M'], [1e3, 'K']] as const) {
    if (value >= size) return `${Number((value / size).toFixed(1))}${suffix}`;
  }
  return String(Number(value.toFixed(1)));
}
