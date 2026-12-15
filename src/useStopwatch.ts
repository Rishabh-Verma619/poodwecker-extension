import { useEffect, useState } from 'react';

const TICK_MS = 100;

// Counts only while the tab is visible, so switching away doesn't ruin your time
export function useStopwatch(isRunning: boolean): number {
  const [ms, setMs] = useState(0);

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    let last = performance.now();
    let wasHidden = document.hidden;

    function tick() {
      const now = performance.now();
      const elapsed = wasHidden ? 0 : now - last;
      last = now;
      wasHidden = document.hidden;
      setMs(total => total + elapsed);
    }

    const timer = setInterval(tick, TICK_MS);
    document.addEventListener('visibilitychange', tick);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [isRunning]);

  return ms;
}
