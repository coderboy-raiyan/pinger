export function formatSpeed(mbps: number): { value: string; unit: string } {
  if (mbps >= 1000) return { value: (mbps / 1000).toFixed(2), unit: 'Gbps' };
  return { value: mbps.toFixed(mbps < 10 ? 2 : mbps < 100 ? 1 : 0), unit: 'Mbps' };
}

export function formatMs(ms: number): string {
  return ms.toFixed(ms < 10 ? 1 : 0);
}

export function formatPercent(percent: number): string {
  return percent === 0 ? '0' : percent.toFixed(1);
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`;
  return `${(bytes / 1e6).toFixed(bytes < 1e7 ? 1 : 0)} MB`;
}
