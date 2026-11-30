'use client';
import { useEffect, useId, type RefObject } from 'react';
import { useOverlayEscape } from './overlayStack';

const focusTrapStack: string[] = [];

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
  const trapId = useId();
  useOverlayEscape(active, onEscape);

  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;

    focusTrapStack.push(trapId);
    const previousFocus = document.activeElement as HTMLElement | null;

    const getFocusable = () =>
      Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => isElementVisible(el) || el === document.activeElement
      );

    let cancelled = false;
    const rafId = requestAnimationFrame(() => {
      if (cancelled || focusTrapStack[focusTrapStack.length - 1] !== trapId) return;
      const first = getFocusable()[0] ?? container;
      first.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      // LIFO top-layer guard: background modals must never steal Tab focus from a nested modal
      if (focusTrapStack[focusTrapStack.length - 1] !== trapId) return;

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
      cancelled = true;
      cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', handleKeyDown);
      const idx = focusTrapStack.lastIndexOf(trapId);
      if (idx !== -1) focusTrapStack.splice(idx, 1);
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
        if (typeof document !== 'undefined' && document.activeElement !== previousFocus) {
          queueMicrotask(() => previousFocus.focus());
        }
      }
    };
  }, [active, containerRef, trapId]);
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

const activeInertContainers: HTMLElement[] = [];
const managedInertElements = new Set<Element>();
const savedAriaHidden = new WeakMap<Element, string | null>();
const savedInert = new WeakMap<Element, boolean>();

function syncBackgroundInert() {
  if (typeof document === 'undefined') return;
  const topContainer = activeInertContainers[activeInertContainers.length - 1] ?? null;

  if (!topContainer) {
    for (const child of Array.from(managedInertElements)) {
      const origHidden = savedAriaHidden.get(child);
      if (origHidden === null || origHidden === undefined) {
        child.removeAttribute('aria-hidden');
      } else {
        child.setAttribute('aria-hidden', origHidden);
      }
      if (!savedInert.get(child)) {
        child.removeAttribute('inert');
      }
      managedInertElements.delete(child);
    }
    return;
  }

  for (const child of Array.from(document.body.children)) {
    if (child.tagName === 'SCRIPT' || child.tagName === 'STYLE' || child.tagName === 'LINK') {
      continue;
    }
    if (child.contains(topContainer)) {
      if (managedInertElements.has(child)) {
        const origHidden = savedAriaHidden.get(child);
        if (origHidden === null || origHidden === undefined) {
          child.removeAttribute('aria-hidden');
        } else {
          child.setAttribute('aria-hidden', origHidden);
        }
        if (!savedInert.get(child)) {
          child.removeAttribute('inert');
        }
        managedInertElements.delete(child);
      }
      continue;
    }
    if (!managedInertElements.has(child)) {
      savedAriaHidden.set(child, child.getAttribute('aria-hidden'));
      savedInert.set(child, child.hasAttribute('inert'));
      managedInertElements.add(child);
    }
    child.setAttribute('aria-hidden', 'true');
    child.setAttribute('inert', '');
  }
}

/**
 * LIFO stack-coordinated background isolation for modal dialogs.
 * Always keeps only the topmost modal portal interactive while marking all lower modals
 * and background siblings `inert` + `aria-hidden="true"` — even when two modals mount simultaneously.
 */
export function useBackgroundInert(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean
) {
  useEffect(() => {
    if (!active || typeof document === 'undefined') return;
    const container = containerRef.current;
    if (!container) return;

    activeInertContainers.push(container);
    syncBackgroundInert();

    return () => {
      const idx = activeInertContainers.lastIndexOf(container);
      if (idx !== -1) activeInertContainers.splice(idx, 1);
      syncBackgroundInert();
    };
  }, [active, containerRef]);
}
