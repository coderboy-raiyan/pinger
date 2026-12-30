import type { Phase, Results } from './engine/types.ts';

/** How many segments each phase gets on the progress bar, roughly by how long it takes. */
const SEGMENTS: [Phase, number][] = [
  ['ping', 4],
  ['download', 14],
  ['upload', 14],
  ['loss', 5],
];

export interface Segment {
  phase: Phase;
  state: 'finished' | 'current' | 'next' | 'later';
}

/** The first phase without a finished result: where a paused test will carry on. */
function nextPhase({ ping, download, upload }: Results): Phase {
  if (!ping) return 'ping';
  if (!download?.stoppedBy) return 'download';
  return upload?.stoppedBy ? 'loss' : 'upload';
}

/** One segment is being measured; the rest of its phase comes next, other phases later. */
export function progressSegments(progress: number, results: Results, phase = nextPhase(results)): Segment[] {
  const at = SEGMENTS.findIndex(([p]) => p === phase);
  return SEGMENTS.flatMap(([p, count], index) => {
    const current = Math.min(count - 1, Math.floor(progress * count));
    return Array.from({ length: count }, (_, i): Segment => {
      if (index !== at) return { phase: p, state: index < at ? 'finished' : 'later' };
      return { phase: p, state: i < current ? 'finished' : i === current ? 'current' : 'next' };
    });
  });
}
