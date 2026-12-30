import { expect, test } from 'vitest';
import type { Results } from '../lib/engine/types.ts';
import { progressSegments } from '../lib/progress.ts';

const states = (...args: Parameters<typeof progressSegments>) =>
  progressSegments(...args)
    .map((s) => s.state[0])
    .join('');

test('marks finished, current, next and later segments', () => {
  expect(states(0, {}, 'ping')).toBe('cnnn' + 'l'.repeat(33));
  expect(states(0.5, {}, 'download')).toBe('ffff' + 'fffffffcnnnnnn' + 'l'.repeat(19));
});

test('a finished phase never runs past its last segment', () => {
  expect(states(1, {}, 'loss')).toBe('f'.repeat(36) + 'c');
});

test('a paused test points at the first unfinished phase', () => {
  const ping = { pingMs: 1, jitterMs: 1, samples: [1] } as Results['ping'];
  const partial = { mbps: 5 } as Results['download'];
  expect(states(0, { ping })).toBe('ffff' + 'c' + 'n'.repeat(13) + 'l'.repeat(19));
  expect(states(0, { ping, download: partial })).toBe(states(0, { ping }));
});
