import { expect, it } from 'vitest';
import { axis, boxOf, smoothCurve } from '../lib/chart.ts';

it('draws a curve through the points without overshooting', () => {
  const points = [0, 10, 10, 2, 8].map((y, x) => ({ x, y }));
  const curve = smoothCurve(points, 401);
  for (const p of points) expect(curve[p.x * 100]!.y).toBeCloseTo(p.y);
  expect(Math.max(...curve.map((p) => p.y))).toBeLessThanOrEqual(10.0001);
  expect(Math.min(...curve.map((p) => p.y))).toBeGreaterThanOrEqual(0);
  expect(smoothCurve(points.slice(0, 1), 10)).toEqual([]);
});

it('picks round axis ticks', () => {
  expect(axis(95).ticks).toEqual([0, 50, 100]);
  expect(axis(230).ticks).toEqual([0, 100, 200]);
  expect(axis(0).ticks).toEqual([0]);
});

it('keeps outliers out of the whiskers', () => {
  const box = boxOf([10, 11, 12, 13, 100])!;
  expect(box).toMatchObject({ low: 10, median: 12, high: 13 });
  expect(box.mean).toBeCloseTo(29.2);
  expect(boxOf([7])).toMatchObject({ low: 7, q1: 7, high: 7 });
  expect(boxOf([])).toBeUndefined();
});
