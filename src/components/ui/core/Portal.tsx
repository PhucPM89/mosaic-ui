'use client';
import { useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useIsomorphicLayoutEffect } from './hooks';
import {
  useFloatingPosition,
  type FloatingCoords,
  type FloatingPlacement,
} from './useFloatingPosition';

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

      // Propagate inline CSS variable overrides across ALL ancestors (closest ancestor wins per token)
      const TOKEN_PROPS = [
        '--accent',
        '--accent-hover',
        '--accent-soft',
        '--accent-text',
        '--text-on-accent',
        '--focus-ring',
        '--bg-page',
        '--bg-surface',
        '--bg-subtle',
        '--bg-hover',
        '--text-primary',
        '--text-muted',
        '--border-hairline',
        '--border-strong',
        '--radius-sm',
        '--radius-md',
        '--radius-lg',
        '--font-sans',
        '--font-mono',
        '--success',
        '--warning',
        '--danger',
        '--info',
      ] as const;
      const resolvedVars = new Map<string, string>();
      let walkEl: HTMLElement | null = anchor.parentElement;
      while (walkEl) {
        if (walkEl.hasAttribute('style')) {
          for (const prop of TOKEN_PROPS) {
            if (!resolvedVars.has(prop)) {
              const val = walkEl.style.getPropertyValue(prop).trim();
              if (val) resolvedVars.set(prop, val);
            }
          }
        }
        walkEl = walkEl.parentElement;
      }
      for (const prop of TOKEN_PROPS) {
        const val = resolvedVars.get(prop);
        if (val) container.style.setProperty(prop, val);
        else container.style.removeProperty(prop);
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

export interface FloatingPortalProps {
  anchorRef: RefObject<HTMLElement | null>;
  floatingRef: RefObject<HTMLElement | null>;
  placement?: FloatingPlacement;
  offset?: number;
  children: (coords: FloatingCoords) => ReactNode;
}

/**
 * Lazy floating Portal that only attaches `useFloatingPosition` layout observers when mounted/open,
 * ensuring closed triggers emit zero SSR `useLayoutEffect` hooks.
 */
export function FloatingPortal({
  anchorRef,
  floatingRef,
  placement = 'bottom-start',
  offset = 6,
  children,
}: FloatingPortalProps) {
  const coords = useFloatingPosition(anchorRef, floatingRef, true, placement, offset);
  return <Portal>{children(coords)}</Portal>;
}
