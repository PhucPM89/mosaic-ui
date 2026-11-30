'use client';
import { useCallback, useRef, useState, type KeyboardEvent } from 'react';
import { useIsomorphicLayoutEffect } from './core/hooks';
import { isRtlElement } from './core/rtl';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string> {
  ariaLabel: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  className?: string;
  style?: import('react').CSSProperties;
}

export function SegmentedControl<T extends string>({
  ariaLabel,
  options = [],
  value,
  onChange,
  size = 'md',
  fullWidth = false,
  className = '',
  style,
}: SegmentedControlProps<T>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [indicator, setIndicator] = useState<{ x: number; w: number; ready: boolean }>({
    x: 0,
    w: 0,
    ready: false,
  });

  const optionKeys = options.map((o) => o.value).join('|');

  const syncIndicator = useCallback(() => {
    const activeIndex = options.findIndex((o) => o.value === value);
    const activeEl = itemRefs.current[activeIndex];
    if (!activeEl || activeEl.offsetWidth === 0) return;
    const x = activeEl.offsetLeft;
    const w = activeEl.offsetWidth;
    setIndicator((prev) =>
      prev.ready && prev.x === x && prev.w === w ? prev : { x, w, ready: true }
    );
  }, [optionKeys, value]);

  useIsomorphicLayoutEffect(() => {
    syncIndicator();
    if (typeof ResizeObserver === 'undefined' || !rootRef.current) return;
    const ro = new ResizeObserver(syncIndicator);
    ro.observe(rootRef.current);
    return () => ro.disconnect();
  }, [syncIndicator]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const enabledIndices = options
      .map((opt, idx) => (!opt.disabled ? idx : -1))
      .filter((idx) => idx !== -1);
    if (enabledIndices.length === 0) return;

    const rtl = isRtlElement(rootRef.current);
    const currentPos = enabledIndices.indexOf(index);
    let nextIdx: number | undefined;

    if (event.key === 'ArrowDown' || (event.key === 'ArrowRight' && !rtl) || (event.key === 'ArrowLeft' && rtl)) {
      nextIdx = enabledIndices[(currentPos + 1) % enabledIndices.length];
    } else if (event.key === 'ArrowUp' || (event.key === 'ArrowLeft' && !rtl) || (event.key === 'ArrowRight' && rtl)) {
      nextIdx = enabledIndices[(currentPos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (event.key === 'Home') {
      nextIdx = enabledIndices[0];
    } else if (event.key === 'End') {
      nextIdx = enabledIndices[enabledIndices.length - 1];
    }

    if (nextIdx !== undefined) {
      event.preventDefault();
      onChange(options[nextIdx].value);
      itemRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <div
      ref={rootRef}
      role="radiogroup"
      aria-label={ariaLabel}
      className={`ui-segmented ui-segmented--${size} ${fullWidth ? 'ui-segmented--full' : ''} ${
        indicator.ready ? 'ui-segmented--animated' : ''
      } ${className}`.trim()}
      style={style}
    >
      {indicator.ready && (
        <span
          aria-hidden="true"
          className="ui-segmented__indicator"
          style={{
            width: indicator.w,
            transform: `translate3d(${indicator.x}px, 0, 0)`,
          }}
        />
      )}
      {options.map((option, index) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            ref={(el) => {
              itemRefs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            disabled={option.disabled}
            tabIndex={checked ? 0 : -1}
            className="ui-segmented__item"
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => handleKeyDown(e, index)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
