'use client';
import { useEffect, type RefObject } from 'react';
import { useOverlayEscape } from './overlayStack';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function isElementVisible(el: HTMLElement): boolean {
  if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') {
    return true;
  }
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') {
    return false;
  }
  return true;
}

export function useFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean,
  onEscape?: () => void
) {
  useOverlayEscape(active, onEscape);

  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;

    const previousFocus = document.activeElement as HTMLElement | null;

    const getFocusable = () =>
      Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => isElementVisible(el) || el === document.activeElement
      );

    requestAnimationFrame(() => {
      const first = getFocusable()[0] ?? container;
      first.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;

      const items = getFocusable();
      if (items.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }

      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement as HTMLElement | null;

      if (event.shiftKey) {
        if (current === first || !container.contains(current)) {
          event.preventDefault();
          last.focus();
        }
      } else if (current === last || !container.contains(current)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
        if (typeof document !== 'undefined' && document.activeElement !== previousFocus) {
          queueMicrotask(() => previousFocus.focus());
        }
      }
    };
  }, [active, containerRef]);
}

let scrollLockCount = 0;
let savedOverflow = '';
let savedPaddingRight = '';

export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof document === 'undefined') return;

    if (scrollLockCount === 0) {
      savedOverflow = document.body.style.overflow;
      savedPaddingRight = document.body.style.paddingRight;
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = 'hidden';
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }
    }
    scrollLockCount += 1;

    return () => {
      scrollLockCount = Math.max(0, scrollLockCount - 1);
      if (scrollLockCount === 0) {
        document.body.style.overflow = savedOverflow;
        document.body.style.paddingRight = savedPaddingRight;
      }
    };
  }, [active]);
}

const inertRefCounts = new WeakMap<Element, number>();
const savedAriaHidden = new WeakMap<Element, string | null>();
const savedInert = new WeakMap<Element, boolean>();

/**
 * Ref-counted background isolation for modal dialogs.
 * Marks sibling subtrees of the active modal portal as `inert` + `aria-hidden="true"`
 * so screen reader virtual cursors cannot escape an open dialog, while supporting nested modals.
 */
export function useBackgroundInert(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean
) {
  useEffect(() => {
    if (!active || typeof document === 'undefined') return;
    const container = containerRef.current;
    if (!container) return;

    const locked: Element[] = [];
    for (const child of Array.from(document.body.children)) {
      if (
        child.contains(container) ||
        child.tagName === 'SCRIPT' ||
        child.tagName === 'STYLE' ||
        child.tagName === 'LINK'
      ) {
        continue;
      }
      const prevCount = inertRefCounts.get(child) ?? 0;
      if (prevCount === 0) {
        savedAriaHidden.set(child, child.getAttribute('aria-hidden'));
        savedInert.set(child, child.hasAttribute('inert'));
        child.setAttribute('aria-hidden', 'true');
        child.setAttribute('inert', '');
      }
      inertRefCounts.set(child, prevCount + 1);
      locked.push(child);
    }

    return () => {
      for (const child of locked) {
        const nextCount = Math.max(0, (inertRefCounts.get(child) ?? 1) - 1);
        inertRefCounts.set(child, nextCount);
        if (nextCount === 0) {
          const origHidden = savedAriaHidden.get(child);
          if (origHidden === null || origHidden === undefined) {
            child.removeAttribute('aria-hidden');
          } else {
            child.setAttribute('aria-hidden', origHidden);
          }
          if (!savedInert.get(child)) {
            child.removeAttribute('inert');
          }
        }
      }
    };
  }, [active, containerRef]);
}
