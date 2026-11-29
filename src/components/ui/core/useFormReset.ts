'use client';
import { useEffect, useRef, type RefObject } from 'react';

/**
 * Listens for native HTML `<form>` `reset` events on the nearest ancestor form
 * so custom controlled/uncontrolled inputs restore their initial default value.
 */
export function useFormReset(
  elementRef: RefObject<HTMLElement | null>,
  onReset: () => void,
) {
  const onResetRef = useRef(onReset);
  onResetRef.current = onReset;

  useEffect(() => {
    const el = elementRef.current;
    const form = el?.closest('form');
    if (!form) return;

    const handleReset = () => {
      onResetRef.current();
    };

    form.addEventListener('reset', handleReset);
    return () => form.removeEventListener('reset', handleReset);
  }, [elementRef]);
}
