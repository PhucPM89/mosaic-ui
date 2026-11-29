'use client';
import { useEffect, useState } from 'react';

export type PresenceState = 'entering' | 'open' | 'exiting';

export function usePresence(open: boolean, durationMs = 170) {
  const [mounted, setMounted] = useState(open);
  const [state, setState] = useState<PresenceState>(open ? 'open' : 'exiting');

  useEffect(() => {
    if (open) {
      setMounted(true);
      setState('entering');
      const raf = window.requestAnimationFrame(() => setState('open'));
      return () => window.cancelAnimationFrame(raf);
    }

    if (!mounted) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || durationMs <= 0) {
      setMounted(false);
      return;
    }

    setState('exiting');
    const timer = window.setTimeout(() => {
      setMounted(false);
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [durationMs, mounted, open]);

  return { mounted, state };
}
