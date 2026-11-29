'use client';
import { useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useIsomorphicLayoutEffect } from './hooks';

export interface PortalProps {
  children: ReactNode;
}

const THEME_ATTRS = [
  'data-surface',
  'data-theme',
  'data-accent',
  'data-radius',
  'data-perceptual',
  'dir',
] as const;

export function Portal({ children }: PortalProps) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [container] = useState<HTMLDivElement | null>(() => {
    if (typeof document === 'undefined') return null;
    const el = document.createElement('div');
    el.className = 'ui-portal-root';
    return el;
  });

  useIsomorphicLayoutEffect(() => {
    if (!container) return;

    const syncTheme = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;
      for (const attr of THEME_ATTRS) {
        const host = anchor.closest(`[${attr}]`);
        const inherited = host?.getAttribute(attr);
        if (inherited) {
          container.setAttribute(attr, inherited);
        } else {
          container.removeAttribute(attr);
        }
      }

      // Propagate inline CSS variable overrides (e.g. from Token Studio)
      const styledHost = anchor.closest('[style]') as HTMLElement | null;
      if (styledHost) {
        for (const prop of [
          '--accent',
          '--accent-hover',
          '--accent-soft',
          '--accent-text',
          '--text-on-accent',
          '--focus-ring',
          '--bg-surface',
          '--text-primary',
          '--text-muted',
          '--border-hairline',
          '--radius-sm',
          '--radius-md',
          '--radius-lg',
        ]) {
          const val = styledHost.style.getPropertyValue(prop);
          if (val) container.style.setProperty(prop, val);
          else container.style.removeProperty(prop);
        }
      }
    };

    document.body.appendChild(container);
    syncTheme();

    // Observe only direct ancestor chain (zero subtree:true global DOM overhead)
    const observers: MutationObserver[] = [];
    let current: HTMLElement | null = anchorRef.current?.parentElement ?? null;
    while (current) {
      const obs = new MutationObserver(syncTheme);
      obs.observe(current, {
        attributes: true,
        attributeFilter: [...THEME_ATTRS, 'style'],
      });
      observers.push(obs);
      current = current.parentElement;
    }

    return () => {
      for (const obs of observers) obs.disconnect();
      container.remove();
    };
  }, [container]);

  return (
    <>
      <span ref={anchorRef} style={{ display: 'none' }} aria-hidden="true" />
      {container ? createPortal(children, container) : null}
    </>
  );
}
