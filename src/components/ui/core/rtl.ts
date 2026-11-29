'use client';

/**
 * Resolves whether an element renders in right-to-left (RTL) direction.
 * Checks explicit ancestor `[dir]` first (works reliably in jsdom & SSR hydration)
 * and falls back to `getComputedStyle(el).direction` in live browsers.
 */
export function isRtlElement(el: Element | null | undefined): boolean {
  if (!el) return false;
  const closestDir = el.closest('[dir]')?.getAttribute('dir')?.toLowerCase();
  if (closestDir === 'rtl') return true;
  if (closestDir === 'ltr') return false;
  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    return window.getComputedStyle(el).direction === 'rtl';
  }
  return false;
}
