'use client';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Portal } from './core/Portal';
import { useIsomorphicLayoutEffect } from './core/hooks';
import { useOverlayEscape } from './core/overlayStack';
import { isRtlElement } from './core/rtl';
import type { MenuItem } from './DropdownMenu';

export interface ContextMenuProps {
  items: readonly MenuItem[];
  children: ReactNode;
}

export function ContextMenu({ items, children }: ContextMenuProps) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [clampedPos, setClampedPos] = useState<{ x: number; y: number } | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const enabledIndices = items
    .map((item, idx) => (!item.disabled ? idx : -1))
    .filter((idx) => idx !== -1);

  useOverlayEscape(pos !== null, () => setPos(null));

  useIsomorphicLayoutEffect(() => {
    if (!pos) {
      setClampedPos(null);
      return;
    }
    const menuEl = menuRef.current;
    const margin = 8;
    const menuW = Math.min(menuEl?.offsetWidth || 224, window.innerWidth - margin * 2);
    const menuH = menuEl?.offsetHeight || 220;
    const rtl = isRtlElement(menuEl);
    const preferredX = rtl ? pos.x - menuW : pos.x;
    const x = Math.max(margin, Math.min(preferredX, window.innerWidth - menuW - margin));
    const y = Math.max(margin, Math.min(pos.y, window.innerHeight - menuH - margin));
    setClampedPos({ x: Math.round(x), y: Math.round(y) });
  }, [pos, items.length]);

  useEffect(() => {
    if (!pos) return;
    const first = enabledIndices[0] ?? 0;
    setActiveIndex(first);
    requestAnimationFrame(() => itemRefs.current[first]?.focus());

    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setPos(null);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => {
      document.removeEventListener('mousedown', onOutside);
    };
  }, [pos]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (enabledIndices.length === 0) return;
    const p = enabledIndices.indexOf(activeIndex);
    let nextIdx: number | undefined;

    if (event.key === 'ArrowDown') {
      nextIdx = enabledIndices[(p + 1) % enabledIndices.length];
    } else if (event.key === 'ArrowUp') {
      nextIdx = enabledIndices[(p - 1 + enabledIndices.length) % enabledIndices.length];
    }

    if (nextIdx !== undefined) {
      event.preventDefault();
      setActiveIndex(nextIdx);
      itemRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <div
      onContextMenu={(e) => {
        e.preventDefault();
        setPos({
          x: e.clientX,
          y: e.clientY,
        });
      }}
    >
      {children}
      {pos && (
        <Portal>
          <div
            ref={menuRef}
            role="menu"
            className="ui-floating-menu ui-menu"
            style={{ top: (clampedPos ?? pos).y, left: (clampedPos ?? pos).x }}
            onKeyDown={handleKeyDown}
          >
            {items.map((item, idx) => (
              <div key={item.id} role="none">
                {item.separatorBefore && <div role="separator" className="ui-menu__separator" />}
                <button
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  className={`ui-menu__item ${
                    item.tone === 'danger' ? 'ui-menu__item--danger' : ''
                  } ${idx === activeIndex ? 'ui-menu__item--active' : ''}`.trim()}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    if (item.disabled) return;
                    item.onSelect();
                    setPos(null);
                  }}
                >
                  <span className="ui-menu__left">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.shortcut && <span className="ui-menu__shortcut">{item.shortcut}</span>}
                </button>
              </div>
            ))}
          </div>
        </Portal>
      )}
    </div>
  );
}
