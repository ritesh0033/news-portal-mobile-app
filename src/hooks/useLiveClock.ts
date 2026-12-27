import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Returns a `Date` synchronized to the start of each minute and refreshed
 * immediately when the app returns to the foreground, so live clocks flip on
 * `:00` instead of lagging behind by up to 30 seconds.
 */
export function useLiveClock(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;

    const scheduleNextTick = () => {
      if (timer !== null) clearTimeout(timer);
      const current = Date.now();
      const msUntilNextMinute = 60_000 - (current % 60_000) + 50;
      timer = setTimeout(() => {
        setNow(new Date());
        scheduleNextTick();
      }, msUntilNextMinute);
    };

    scheduleNextTick();

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setNow(new Date());
        scheduleNextTick();
      }
    });

    return () => {
      if (timer !== null) clearTimeout(timer);
      sub.remove();
    };
  }, []);

  return now;
}
