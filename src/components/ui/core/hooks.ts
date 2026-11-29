'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

/** SSR-safe layout effect avoiding React 18 server-rendering warnings. */
export const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function useDisclosure(initialOpen = false) {
  const [isOpen, setIsOpen] = useState(initialOpen);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);
  return { isOpen, open, close, toggle, setIsOpen };
}

export function useClipboard(timeoutMs = 1800) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const timerRef = useRef<number | null>(null);

  const copy = useCallback(
    async (text: string) => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setError(null);
        timerRef.current = window.setTimeout(() => setCopied(false), timeoutMs);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Clipboard write failed'));
        setCopied(false);
        return false;
      }
    },
    [timeoutMs]
  );

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  return { copy, copied, error };
}

export interface HotkeyBinding {
  combo: string;
  handler: (event: KeyboardEvent) => void;
  allowInInputs?: boolean;
}

function matchesCombo(event: KeyboardEvent, combo: string): boolean {
  const parts = combo.toLowerCase().split('+').map((p) => p.trim());
  const key = parts[parts.length - 1];
  const needsMod = parts.includes('mod');
  const needsCtrl = parts.includes('ctrl');
  const needsMeta = parts.includes('meta');
  const needsShift = parts.includes('shift');
  const needsAlt = parts.includes('alt');

  const modPressed = event.metaKey || event.ctrlKey;
  if (needsMod && !modPressed) return false;
  if (needsCtrl && !event.ctrlKey) return false;
  if (needsMeta && !event.metaKey) return false;
  if (needsShift !== event.shiftKey) return false;
  if (needsAlt !== event.altKey) return false;

  return event.key.toLowerCase() === key;
}

export function useHotkeys(bindings: readonly HotkeyBinding[], enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      for (const binding of bindings) {
        if (isInput && !binding.allowInInputs) continue;
        if (matchesCombo(event, binding.combo)) {
          event.preventDefault();
          binding.handler(event);
          break;
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bindings, enabled]);
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(query).matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(query);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    setMatches(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}
