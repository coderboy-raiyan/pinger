'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { runSpeedTest, SpeedTestError, type FailureCode, type Phase, type Results } from './engine/index.ts';
import { TEST_SERVER_URL } from './site.ts';

export interface TestState {
  status: 'idle' | 'running' | 'done' | 'stopped' | 'failed';
  phase?: Phase;
  progress: number;
  results: Results;
  failure?: FailureCode;
  /** When the last test finished. */
  finishedAt?: Date;
}

export function useSpeedTest() {
  const [state, setState] = useState<TestState>({ status: 'idle', progress: 0, results: {} });
  const current = useRef<AbortController | null>(null);

  const start = useCallback(async () => {
    current.current?.abort();
    const run = new AbortController();
    current.current = run;
    // A stopped run may still report once more; only the newest run may touch the screen.
    const isCurrent = () => current.current === run && !run.signal.aborted;

    setState({ status: 'running', progress: 0, results: {} });
    try {
      const results = await runSpeedTest(TEST_SERVER_URL, run.signal, (update) => {
        if (isCurrent()) setState({ status: 'running', ...update });
      });
      if (isCurrent()) setState({ status: 'done', progress: 1, results, finishedAt: new Date() });
    } catch (error) {
      if (!isCurrent()) return;
      if (!(error instanceof SpeedTestError)) console.error(error);
      const failure = error instanceof SpeedTestError ? error.code : 'interrupted';
      setState((s) => ({ status: 'failed', progress: 0, results: finishedOnly(s.results, s.phase), failure }));
    }
  }, []);

  const stop = useCallback(() => {
    current.current?.abort();
    setState((s) => ({ status: 'stopped', progress: 0, results: finishedOnly(s.results, s.phase) }));
  }, []);

  useEffect(() => () => current.current?.abort(), []);

  return { state, start, stop };
}

/** Drops a speed that was still being measured, so a partial number never looks final. */
function finishedOnly(results: Results, phase?: Phase): Results {
  const { ping, download, upload, loss, ...measurements } = results;
  return {
    ...measurements,
    ...(phase !== 'ping' && ping && { ping }),
    ...(download?.stoppedBy && { download }),
    ...(upload?.stoppedBy && { upload }),
    ...(loss && { loss }),
  };
}
