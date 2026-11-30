'use client';
import {
  createContext,
  useCallback,
  useContext,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { useIsomorphicLayoutEffect } from './core/hooks';
import { isRtlElement } from './core/rtl';
import { useControllableState } from './core/useControllableState';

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
  className?: string;
  style?: import('react').CSSProperties;
}

interface TabsCompoundContextValue {
  baseId: string;
  activeValue: string;
  setActiveValue: (val: string) => void;
}

const TabsCompoundContext = createContext<TabsCompoundContextValue | null>(null);

function useTabsCompoundContext(component: string) {
  const ctx = useContext(TabsCompoundContext);
  if (!ctx) {
    throw new Error(`<${component}> must be rendered inside <Tabs.Root>.`);
  }
  return ctx;
}

export interface TabsRootProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  children: ReactNode;
}

function TabsRoot({
  value,
  defaultValue = '',
  onValueChange,
  children,
}: TabsRootProps) {
  const baseId = useId();
  const [activeValue, setActiveValue] = useControllableState({
    value,
    defaultValue,
    onChange: onValueChange,
  });

  return (
    <TabsCompoundContext.Provider value={{ baseId, activeValue, setActiveValue }}>
      <div>{children}</div>
    </TabsCompoundContext.Provider>
  );
}

export interface TabsListProps {
  ariaLabel: string;
  children: ReactNode;
  className?: string;
}

function TabsList({ ariaLabel, children, className = '' }: TabsListProps) {
  const { activeValue, setActiveValue } = useTabsCompoundContext('Tabs.List');
  const listRef = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<{ x: number; w: number; ready: boolean }>({
    x: 0,
    w: 0,
    ready: false,
  });

  const syncBar = useCallback(() => {
    const activeEl = listRef.current?.querySelector<HTMLButtonElement>(
      '[role="tab"][aria-selected="true"]'
    );
    if (!activeEl || activeEl.offsetWidth === 0) return;
    const x = activeEl.offsetLeft;
    const w = activeEl.offsetWidth;
    setBar((prev) =>
      prev.ready && prev.x === x && prev.w === w ? prev : { x, w, ready: true }
    );
  }, []);

  useIsomorphicLayoutEffect(() => {
    syncBar();
    if (typeof ResizeObserver === 'undefined' || !listRef.current) return;
    const ro = new ResizeObserver(syncBar);
    ro.observe(listRef.current);
    return () => ro.disconnect();
  }, [activeValue, syncBar]);

  const handleListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const tabs = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)') ?? []
    );
    if (tabs.length === 0) return;
    const current = tabs.findIndex((t) => t === document.activeElement);
    const pos = current >= 0 ? current : tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
    const rtl = isRtlElement(listRef.current);
    let nextEl: HTMLButtonElement | undefined;

    if ((event.key === 'ArrowRight' && !rtl) || (event.key === 'ArrowLeft' && rtl)) {
      nextEl = tabs[(Math.max(0, pos) + 1) % tabs.length];
    } else if ((event.key === 'ArrowLeft' && !rtl) || (event.key === 'ArrowRight' && rtl)) {
      nextEl = tabs[(Math.max(0, pos) - 1 + tabs.length) % tabs.length];
    } else if (event.key === 'Home') {
      nextEl = tabs[0];
    } else if (event.key === 'End') {
      nextEl = tabs[tabs.length - 1];
    }

    if (nextEl) {
      event.preventDefault();
      const val = nextEl.getAttribute('data-tab-value');
      if (val !== null) setActiveValue(val);
      nextEl.focus();
    }
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`ui-tabs__list ${bar.ready ? 'ui-tabs__list--animated' : ''} ${className}`.trim()}
      onKeyDown={handleListKeyDown}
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
      {children}
    </div>
  );
}

export interface TabsTriggerProps {
  value: string;
  disabled?: boolean;
  children: ReactNode;
}

function TabsTrigger({ value, disabled = false, children }: TabsTriggerProps) {
  const { baseId, activeValue, setActiveValue } = useTabsCompoundContext('Tabs.Trigger');
  const selected = activeValue === value;

  return (
    <button
      type="button"
      role="tab"
      id={`${baseId}-tab-${value}`}
      data-tab-value={value}
      aria-selected={selected}
      aria-controls={`${baseId}-panel-${value}`}
      disabled={disabled}
      tabIndex={selected ? 0 : -1}
      className="ui-tabs__tab"
      onClick={() => setActiveValue(value)}
    >
      {children}
    </button>
  );
}

export interface TabsContentProps {
  value: string;
  children: ReactNode;
  className?: string;
}

function TabsContent({ value, children, className = '' }: TabsContentProps) {
  const { baseId, activeValue } = useTabsCompoundContext('Tabs.Content');
  if (activeValue !== value) return null;

  return (
    <div
      role="tabpanel"
      id={`${baseId}-panel-${value}`}
      aria-labelledby={`${baseId}-tab-${value}`}
      className={`ui-tabs__panel ${className}`.trim()}
    >
      {children}
    </div>
  );
}

function TabsBase<T extends string>({
  ariaLabel,
  items = [],
  activeId,
  onChange,
  className = '',
  style,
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

  useIsomorphicLayoutEffect(() => {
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
    <div className={className || undefined} style={style}>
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

export const Tabs = Object.assign(TabsBase, {
  Root: TabsRoot,
  List: TabsList,
  Trigger: TabsTrigger,
  Content: TabsContent,
});
