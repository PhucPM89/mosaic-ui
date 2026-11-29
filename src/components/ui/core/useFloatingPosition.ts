'use client';
import { useCallback, useRef, useState, type RefObject } from 'react';
import { useIsomorphicLayoutEffect } from './hooks';
import { isRtlElement } from './rtl';

export type FloatingPlacement = 'bottom-start' | 'bottom-end' | 'top-center' | 'bottom-center';

export interface FloatingCoords {
  top: number;
  left: number;
  width: number;
  maxWidth: number;
  actualPlacement: FloatingPlacement;
}

export function useFloatingPosition(
  triggerRef: RefObject<HTMLElement | null>,
  floatingRef: RefObject<HTMLElement | null>,
  open: boolean,
  placement: FloatingPlacement = 'bottom-start',
  offset = 6
): FloatingCoords {
  const [coords, setCoords] = useState<FloatingCoords>({
    top: 0,
    left: 0,
    width: 0,
    maxWidth: 640,
    actualPlacement: placement,
  });
  const rafRef = useRef<number | null>(null);

  const measure = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const floatEl = floatingRef.current;
    const margin = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const maxWidth = Math.max(160, Math.round(vw - margin * 2));
    const floatWidth = Math.min(floatEl?.offsetWidth ?? rect.width, maxWidth);
    const floatHeight = floatEl?.offsetHeight ?? 240;

    let actualPlacement = placement;
    let top = rect.bottom + offset;

    if (placement === 'top-center') {
      top = rect.top - floatHeight - offset;
      if (top < margin) {
        top = rect.bottom + offset;
        actualPlacement = 'bottom-center';
      }
    } else if (
      rect.bottom + offset + floatHeight > vh - margin &&
      rect.top - floatHeight - offset > margin
    ) {
      top = rect.top - floatHeight - offset;
      actualPlacement = 'top-center';
    }

    const rtl = isRtlElement(trigger);
    let left = rect.left;
    if (placement === 'bottom-start') {
      left = rtl ? rect.right - floatWidth : rect.left;
    } else if (placement === 'bottom-end') {
      left = rtl ? rect.left : rect.right - floatWidth;
    } else if (placement === 'top-center' || placement === 'bottom-center') {
      left = rect.left + rect.width / 2 - floatWidth / 2;
    }

    left = Math.max(margin, Math.min(left, vw - floatWidth - margin));

    setCoords((prev) => {
      const nextTop = Math.round(top);
      const nextLeft = Math.round(left);
      const nextWidth = Math.min(Math.round(rect.width), maxWidth);
      if (
        prev.top === nextTop &&
        prev.left === nextLeft &&
        prev.width === nextWidth &&
        prev.maxWidth === maxWidth &&
        prev.actualPlacement === actualPlacement
      ) {
        return prev;
      }
      return {
        top: nextTop,
        left: nextLeft,
        width: nextWidth,
        maxWidth,
        actualPlacement,
      };
    });
  }, [floatingRef, offset, placement, triggerRef]);

  const scheduleMeasure = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      measure();
    });
  }, [measure]);

  useIsomorphicLayoutEffect(() => {
    if (!open) return;
    measure();
    window.addEventListener('resize', scheduleMeasure, { passive: true });
    window.addEventListener('scroll', scheduleMeasure, { capture: true, passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(scheduleMeasure);
      if (triggerRef.current) ro.observe(triggerRef.current);
      if (floatingRef.current) ro.observe(floatingRef.current);
    }

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      ro?.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('scroll', scheduleMeasure, { capture: true });
    };
  }, [floatingRef, measure, open, scheduleMeasure, triggerRef]);

  return coords;
}
