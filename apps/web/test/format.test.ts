import { expect, it } from 'vitest';
import { formatBytes, formatMs, formatPercent, formatSpeed, formatTick } from '../lib/format.ts';

it('formats speeds with sensible precision', () => {
  expect(formatSpeed(0.298)).toEqual({ value: '0.298', unit: 'Mbps' });
  expect(formatSpeed(4.567)).toEqual({ value: '4.57', unit: 'Mbps' });
  expect(formatSpeed(45.67)).toEqual({ value: '45.7', unit: 'Mbps' });
  expect(formatSpeed(456.7)).toEqual({ value: '457', unit: 'Mbps' });
  expect(formatSpeed(2345)).toEqual({ value: '2,345', unit: 'Mbps' });
});
it('formats the small print', () => {
  expect(formatMs(3.742)).toBe('3.74');
  expect(formatMs(38.94)).toBe('38.9');
  expect(formatMs(533.2)).toBe('533');
  expect(formatMs(1)).toBe('1');
  expect(formatTick(0.05)).toBe('0.05');
  expect(formatTick(50)).toBe('50');
  expect(formatTick(2000)).toBe('2,000');
  expect(formatPercent(0)).toBe('0');
  expect(formatPercent(0.1)).toBe('0.1');
  expect(formatBytes(2_500_000)).toBe('2.5 MB');
  expect(formatBytes(1e9)).toBe('1.00 GB');
});
