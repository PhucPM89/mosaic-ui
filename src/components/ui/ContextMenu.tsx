'use client';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Portal } from './core/Portal';
import { useOverlayEscape } from './core/overlayStack';
import type { MenuItem } from './DropdownMenu';

export interface ContextMenuProps {
  items: readonly MenuItem[];
  children: ReactNode;
}

export function ContextMenu({ items, children }: ContextMenuProps) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const enabledIndices = items
    .map((item, idx) => (!item.disabled ? idx : -1))
    .filter((idx) => idx !== -1);

  useOverlayEscape(pos !== null, () => setPos(null));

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
        const maxLeft = window.innerWidth - 224;
        const maxTop = window.innerHeight - 220;
        setPos({
          x: Math.max(8, Math.min(e.clientX, maxLeft)),
          y: Math.max(8, Math.min(e.clientY, maxTop)),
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
            style={{ top: pos.y, left: pos.x }}
            onKeyDown={handleKeyDown}
          >
            {items.map((item, idx) => (
              <div key={item.id}>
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
