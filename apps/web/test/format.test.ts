import { expect, it } from 'vitest';
import { formatBytes, formatMs, formatPercent, formatSpeed } from '../lib/format.ts';

it('formats speeds with sensible precision', () => {
  expect(formatSpeed(0.298)).toEqual({ value: '298', unit: 'kbps' });
  expect(formatSpeed(4.567)).toEqual({ value: '4.57', unit: 'Mbps' });
  expect(formatSpeed(45.67)).toEqual({ value: '45.7', unit: 'Mbps' });
  expect(formatSpeed(456.7)).toEqual({ value: '457', unit: 'Mbps' });
  expect(formatSpeed(2345)).toEqual({ value: '2.35', unit: 'Gbps' });
});
it('formats the small print', () => {
  expect(formatMs(3.14)).toBe('3.1');
  expect(formatMs(31.4)).toBe('31');
  expect(formatPercent(0)).toBe('0');
  expect(formatPercent(0.1)).toBe('0.1');
  expect(formatBytes(2_500_000)).toBe('2.5 MB');
  expect(formatBytes(1e9)).toBe('1.00 GB');
});
