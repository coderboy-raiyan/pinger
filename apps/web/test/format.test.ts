import { expect, it } from 'vitest';
import { formatBytes, formatMs, formatPercent, formatSpeed, formatTick } from '../lib/format.ts';

it('formats speeds with sensible precision', () => {
  expect(formatSpeed(45.5)).toEqual({ value: '45.5', unit: 'Mbps' });
  const value = (mbps: number) => formatSpeed(mbps).value;
  expect(value(0.042)).toBe('0.042');
  expect(value(0.298)).toBe('0.30');
  expect(value(0.996)).toBe('1.0');
  expect(value(4.567)).toBe('4.6');
  expect(value(99.94)).toBe('99.9');
  expect(value(99.96)).toBe('100');
  expect(value(456.7)).toBe('457');
  expect(value(7172)).toBe('7172');
});
it('formats the small print', () => {
  expect(formatMs(3.742)).toBe('3.74');
  expect(formatMs(38.94)).toBe('38.9');
  expect(formatMs(533.2)).toBe('533');
  expect(formatMs(1)).toBe('1');
  expect(formatTick(0.05)).toBe('0.05');
  expect(formatTick(50)).toBe('50');
  expect(formatTick(2000)).toBe('2000');
  expect(formatPercent(0)).toBe('0');
  expect(formatPercent(0.1)).toBe('0.1');
  expect(formatBytes(2_500_000)).toBe('2.5 MB');
  expect(formatBytes(1e9)).toBe('1.00 GB');
});
