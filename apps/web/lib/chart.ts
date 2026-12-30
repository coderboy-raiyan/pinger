import { percentile } from '@speedtest/shared';

export interface Point {
  x: number;
  y: number;
}

/**
 * A smooth curve through the points that never rises above or falls below them, read at
 * `count` even steps. A fixed count lets one chart melt into the next.
 */
export function smoothCurve(points: readonly Point[], count: number): Point[] {
  const n = points.length;
  if (n < 2) return [];
  const slope = (i: number) => (points[i + 1]!.y - points[i]!.y) / (points[i + 1]!.x - points[i]!.x);
  // Monotone cubic (Fritsch-Carlson): flat at every peak, so nothing overshoots.
  const tangent = points.map((_, i) => {
    if (i === 0) return slope(0);
    if (i === n - 1) return slope(n - 2);
    const [a, b] = [slope(i - 1), slope(i)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  const from = points[0]!.x;
  const to = points[n - 1]!.x;
  let i = 0;
  return Array.from({ length: count }, (_, k) => {
    const x = from + ((to - from) * k) / (count - 1);
    while (i < n - 2 && x > points[i + 1]!.x) i++;
    const [a, b] = [points[i]!, points[i + 1]!];
    const h = b.x - a.x;
    const t = Math.min(1, (x - a.x) / h);
    const y =
      a.y * (2 * t ** 3 - 3 * t ** 2 + 1) +
      tangent[i]! * h * (t ** 3 - 2 * t ** 2 + t) +
      b.y * (3 * t ** 2 - 2 * t ** 3) +
      tangent[i + 1]! * h * (t ** 3 - t ** 2);
    return { x, y };
  });
}

/** Round tick values from 0, and where the axis ends. */
export function axis(largest: number): { ticks: number[]; end: number } {
  if (!(largest > 0)) return { ticks: [0], end: 1 };
  const end = largest * 1.08;
  // The smallest round step that needs at most two labels after 0.
  const unit = 10 ** Math.floor(Math.log10(end / 3));
  const step = [1, 2, 5].map((n) => n * unit).find((s) => s > end / 3) ?? 10 * unit;
  return { ticks: Array.from({ length: Math.floor(end / step) + 1 }, (_, i) => i * step), end };
}

export interface Box {
  low: number;
  q1: number;
  median: number;
  mean: number;
  q3: number;
  high: number;
}

/** Whiskers reach the furthest value within 1.5 box lengths; anything beyond is an outlier. */
export function boxOf(values: readonly number[]): Box | undefined {
  if (values.length === 0) return undefined;
  const [q1, median, q3] = [25, 50, 75].map((p) => percentile(values, p)) as [number, number, number];
  const reach = 1.5 * (q3 - q1);
  const inside = values.filter((v) => v >= q1 - reach && v <= q3 + reach);
  return {
    low: Math.min(q1, ...inside),
    q1,
    median,
    mean: values.reduce((a, b) => a + b, 0) / values.length,
    q3,
    high: Math.max(q3, ...inside),
  };
}
