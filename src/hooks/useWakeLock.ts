import { useEffect, useState } from 'react';

/**
 * Keep the device screen awake while reading when supported by the browser.
 * Automatically re-acquires the lock when the page returns to the foreground
 * and releases it on unmount or when disabled.
 */
export function useWakeLock(enabled: boolean) {
  const isSupported =
    typeof navigator !== 'undefined' &&
    'wakeLock' in navigator &&
    typeof navigator.wakeLock?.request === 'function';

  const [lockHeld, setLockHeld] = useState(false);

  useEffect(() => {
    if (!enabled || !isSupported) {
      return;
    }

    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    const acquire = async () => {
      if (cancelled || document.visibilityState !== 'visible') return;
      try {
        const lock = await navigator.wakeLock.request('screen');
        if (cancelled) {
          await lock.release().catch(() => {});
          return;
        }
        sentinel = lock;
        setLockHeld(true);
        lock.addEventListener('release', () => {
          if (!cancelled) setLockHeld(false);
        });
      } catch {
        if (!cancelled) setLockHeld(false);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        acquire();
      }
    };

    acquire();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (sentinel && !sentinel.released) {
        sentinel.release().catch(() => {});
      }
      setLockHeld(false);
    };
  }, [enabled, isSupported]);

  return { isSupported, isActive: enabled && isSupported && lockHeld };
}
