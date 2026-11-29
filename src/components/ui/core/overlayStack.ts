'use client';
import { useEffect, useId, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';

const stack: string[] = [];

export function useOverlayEscape(active: boolean, onEscape?: () => void) {
  const id = useId();
  const onEscapeRef = useRef(onEscape);
  onEscapeRef.current = onEscape;

  useEffect(() => {
    if (!active) return;
    stack.push(id);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (stack[stack.length - 1] !== id) return;
      event.stopPropagation();
      onEscapeRef.current?.();
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      const idx = stack.lastIndexOf(id);
      if (idx !== -1) stack.splice(idx, 1);
    };
  }, [active, id]);
}

export function isComposingEvent(
  event: ReactKeyboardEvent | KeyboardEvent
): boolean {
  const native = 'nativeEvent' in event ? event.nativeEvent : event;
  return Boolean(native.isComposing || native.keyCode === 229);
}
