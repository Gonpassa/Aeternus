import { useEffect, useState } from 'react';

// The current time, redrawn each second while `running`, and at once when the app comes back on
// screen: a locked phone pauses the page, and the count it shows is always now minus the saved
// time, so nothing needs to have kept ticking.
export const useNow = (running: boolean): number => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return undefined;
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [running]);
  return now;
};
