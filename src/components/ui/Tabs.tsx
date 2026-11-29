'use client';
import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { isRtlElement } from './core/rtl';

export interface TabItem<T extends string> {
  id: T;
  label: string;
  disabled?: boolean;
  content: ReactNode;
}

export interface TabsProps<T extends string> {
  ariaLabel: string;
  items: readonly TabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
}

export function Tabs<T extends string>({
  ariaLabel,
  items = [],
  activeId,
  onChange,
}: TabsProps<T>) {
  const baseId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [bar, setBar] = useState<{ x: number; w: number; ready: boolean }>({
    x: 0,
    w: 0,
    ready: false,
  });

  const activeItem = items.find((item) => item.id === activeId) ?? items[0];

  const itemKeys = items.map((i) => i.id).join('|');

  const syncBar = useCallback(() => {
    const idx = items.findIndex((item) => item.id === activeItem.id);
    const el = tabRefs.current[idx];
    if (!el || el.offsetWidth === 0) return;
    const x = el.offsetLeft;
    const w = el.offsetWidth;
    setBar((prev) =>
      prev.ready && prev.x === x && prev.w === w ? prev : { x, w, ready: true }
    );
  }, [activeItem.id, itemKeys]);

  useLayoutEffect(() => {
    syncBar();
    if (typeof ResizeObserver === 'undefined' || !listRef.current) return;
    const ro = new ResizeObserver(syncBar);
    ro.observe(listRef.current);
    return () => ro.disconnect();
  }, [syncBar]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const enabled = items
      .map((item, idx) => (!item.disabled ? idx : -1))
      .filter((idx) => idx !== -1);
    if (enabled.length === 0) return;

    const rtl = isRtlElement(listRef.current);
    const pos = enabled.indexOf(index);
    let nextIdx: number | undefined;

    if ((event.key === 'ArrowRight' && !rtl) || (event.key === 'ArrowLeft' && rtl)) {
      nextIdx = enabled[(pos + 1) % enabled.length];
    } else if ((event.key === 'ArrowLeft' && !rtl) || (event.key === 'ArrowRight' && rtl)) {
      nextIdx = enabled[(pos - 1 + enabled.length) % enabled.length];
    } else if (event.key === 'Home') {
      nextIdx = enabled[0];
    } else if (event.key === 'End') {
      nextIdx = enabled[enabled.length - 1];
    }

    if (nextIdx !== undefined) {
      event.preventDefault();
      onChange(items[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <div>
      <div
        ref={listRef}
        role="tablist"
        aria-label={ariaLabel}
        className={`ui-tabs__list ${bar.ready ? 'ui-tabs__list--animated' : ''}`.trim()}
      >
        {bar.ready && (
          <span
            aria-hidden="true"
            className="ui-tabs__indicator"
            style={{
              width: bar.w,
              transform: `translate3d(${bar.x}px, 0, 0)`,
            }}
          />
        )}
        {items.map((item, index) => {
          const selected = item.id === activeItem.id;
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${item.id}`}
              disabled={item.disabled}
              tabIndex={selected ? 0 : -1}
              className="ui-tabs__tab"
              onClick={() => onChange(item.id)}
              onKeyDown={(e) => handleKeyDown(e, index)}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`${baseId}-panel-${activeItem.id}`}
        aria-labelledby={`${baseId}-tab-${activeItem.id}`}
        className="ui-tabs__panel"
      >
        {activeItem.content}
      </div>
    </div>
  );
}
