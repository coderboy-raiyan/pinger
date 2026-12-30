'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { runSpeedTest, SpeedTestError, type FailureCode, type Phase, type Results } from './engine/index.ts';
import { rememberTest, type Summary } from './previous-test.ts';
import { TEST_SERVER_URL } from './site.ts';

export interface TestState {
  status: 'idle' | 'running' | 'paused' | 'done' | 'failed';
  phase?: Phase;
  progress: number;
  results: Results;
  failure?: FailureCode;
  /** When the last test finished. */
  finishedAt?: Date;
  /** The test before this one, if this browser remembers it. */
  previous?: Summary;
}

export function useSpeedTest() {
  const [state, setState] = useState<TestState>({ status: 'idle', progress: 0, results: {} });
  const current = useRef<AbortController | null>(null);

  const run = useCallback(async (finished: Results) => {
    current.current?.abort();
    const run = new AbortController();
    current.current = run;
    // An aborted run may still report once more; only the newest run may touch the screen.
    const isCurrent = () => current.current === run && !run.signal.aborted;

    setState({ status: 'running', progress: 0, results: finished });
    try {
      const results = await runSpeedTest(
        TEST_SERVER_URL,
        run.signal,
        (update) => {
          if (isCurrent()) setState({ status: 'running', ...update });
        },
        finished,
      );
      if (!isCurrent()) return;
      const finishedAt = new Date();
      setState({ status: 'done', progress: 1, results, finishedAt, previous: rememberTest(results, finishedAt) });
    } catch (error) {
      if (!isCurrent()) return;
      if (!(error instanceof SpeedTestError)) console.error(error);
      const failure = error instanceof SpeedTestError ? error.code : 'interrupted';
      setState((s) => ({ status: 'failed', progress: 0, results: finishedOnly(s), failure }));
    }
  }, []);

  const start = useCallback(() => void run({}), [run]);
  const resume = () => void run(state.results);
  /** Ends the run but keeps finished phases. The phase that was cut off starts over on resume. */
  const pause = useCallback(() => {
    current.current?.abort();
    setState((s) => ({ status: 'paused', progress: 0, results: finishedOnly(s) }));
  }, []);

  useEffect(() => () => current.current?.abort(), []);

  return { state, start, pause, resume };
}

/** Drops a number that was still being measured, so a partial one never looks final. */
function finishedOnly({ results, phase }: TestState): Results {
  const { ping, download, upload, ...rest } = results;
  return {
    ...rest,
    ...(phase !== 'ping' && ping && { ping }),
    ...(download?.stoppedBy && { download }),
    ...(upload?.stoppedBy && { upload }),
  };
}
