'use client';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { FloatingPortal } from './core/Portal';
import { useMosaicLocale } from './core/i18n';
import { useOverlayEscape } from './core/overlayStack';

export interface MenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  shortcut?: string;
  tone?: 'default' | 'danger';
  disabled?: boolean;
  separatorBefore?: boolean;
  onSelect: () => void;
}

export interface DropdownMenuProps {
  trigger: (props: {
    onClick: () => void;
    'aria-expanded': boolean;
    'aria-haspopup': 'menu';
  }) => ReactNode;
  items: readonly MenuItem[];
  ariaLabel?: string;
  align?: 'start' | 'end';
  className?: string;
  style?: import('react').CSSProperties;
}

export function DropdownMenu({
  trigger,
  items,
  ariaLabel,
  align = 'start',
  className = '',
  style,
}: DropdownMenuProps) {
  const { messages } = useMosaicLocale();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();
  const placement = align === 'end' ? 'bottom-end' : 'bottom-start';

  const enabledIndices = items
    .map((item, idx) => (!item.disabled ? idx : -1))
    .filter((idx) => idx !== -1);
  const firstEnabled = enabledIndices[0] ?? -1;

  useOverlayEscape(open, () => {
    setOpen(false);
    const btn = wrapRef.current?.querySelector('button');
    btn?.focus();
  });

  useEffect(() => {
    if (!open) return;
    setActiveIndex(firstEnabled);
    if (firstEnabled >= 0) {
      itemRefs.current[firstEnabled]?.focus();
    }

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        wrapRef.current &&
        !wrapRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [firstEnabled, open]);

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (enabledIndices.length === 0) return;
    const pos = enabledIndices.indexOf(activeIndex);
    let nextIdx: number | undefined;

    if (event.key === 'ArrowDown') {
      nextIdx = enabledIndices[(pos + 1) % enabledIndices.length];
    } else if (event.key === 'ArrowUp') {
      nextIdx = enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (event.key === 'Home') {
      nextIdx = enabledIndices[0];
    } else if (event.key === 'End') {
      nextIdx = enabledIndices[enabledIndices.length - 1];
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const ch = event.key.toLowerCase();
      const ordered = [...enabledIndices.slice(pos + 1), ...enabledIndices.slice(0, Math.max(0, pos + 1))];
      nextIdx = ordered.find((idx) => items[idx]?.label.toLowerCase().startsWith(ch));
    }

    if (nextIdx !== undefined) {
      event.preventDefault();
      setActiveIndex(nextIdx);
      itemRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <>
      <span ref={wrapRef} style={{ display: 'inline-flex' }}>
        {trigger({
          onClick: () => setOpen((prev) => !prev),
          'aria-expanded': open,
          'aria-haspopup': 'menu',
        })}
      </span>
      {open && (
        <FloatingPortal anchorRef={wrapRef} floatingRef={menuRef} placement={placement} offset={6}>
          {(coords) => (
            <div
              ref={menuRef}
              id={menuId}
              role="menu"
              aria-label={ariaLabel ?? messages.actionsMenu}
              className={`ui-floating-menu ui-menu ${className}`.trim()}
              style={{ top: coords.top, left: coords.left, maxWidth: coords.maxWidth, ...style }}
              onKeyDown={handleMenuKeyDown}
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
                    tabIndex={idx === activeIndex ? 0 : -1}
                    className={`ui-menu__item ${
                      item.tone === 'danger' ? 'ui-menu__item--danger' : ''
                    } ${idx === activeIndex ? 'ui-menu__item--active' : ''}`.trim()}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      if (item.disabled) return;
                      item.onSelect();
                      setOpen(false);
                      const btn = wrapRef.current?.querySelector('button');
                      btn?.focus();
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
          )}
        </FloatingPortal>
      )}
    </>
  );
}
