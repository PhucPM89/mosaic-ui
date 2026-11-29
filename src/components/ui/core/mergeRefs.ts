'use client';
import type { MutableRefObject, Ref } from 'react';

/**
 * Composes multiple React refs (callback refs and RefObjects) into a single callback ref.
 */
export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): (value: T | null) => void {
  return (value: T | null) => {
    for (const ref of refs) {
      if (typeof ref === 'function') {
        ref(value);
      } else if (ref && typeof ref === 'object' && 'current' in ref) {
        (ref as MutableRefObject<T | null>).current = value;
      }
    }
  };
}
