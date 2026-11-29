'use client';
import { useCallback, useId, useState, type HTMLAttributes, type KeyboardEvent } from 'react';

export interface ListboxOptionLike {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface UseListboxOptions<T extends ListboxOptionLike> {
  options: readonly T[];
  selectedValues?: readonly string[];
  onSelect?: (option: T, index: number) => void;
  loop?: boolean;
  multiselectable?: boolean;
}

export interface UseListboxReturn<T extends ListboxOptionLike> {
  listboxId: string;
  activeIndex: number;
  activeOptionId: string | undefined;
  setActiveIndex: (index: number) => void;
  handleKeyDown: (event: KeyboardEvent) => void;
  getListboxProps: (ariaLabel?: string) => HTMLAttributes<HTMLDivElement>;
  getOptionProps: (option: T, index: number) => HTMLAttributes<HTMLElement> & {
    id: string;
    role: 'option';
    'aria-selected': boolean;
    'aria-disabled'?: boolean;
    'data-active'?: 'true';
  };
}

/**
 * Headless WAI-ARIA Listbox keyboard & selection state machine.
 * Handles ArrowUp/ArrowDown/Home/End/Enter/Space while skipping disabled items
 * and exposing deterministic `aria-activedescendant` IDs.
 */
export function useListbox<T extends ListboxOptionLike>({
  options = [],
  selectedValues = [],
  onSelect,
  loop = true,
  multiselectable = false,
}: UseListboxOptions<T>): UseListboxReturn<T> {
  const listboxId = useId();
  const enabledIndices = options
    .map((opt, idx) => (!opt.disabled ? idx : -1))
    .filter((idx) => idx !== -1);

  const [activeIndex, setActiveIndex] = useState<number>(enabledIndices[0] ?? -1);

  const move = useCallback(
    (delta: number) => {
      if (enabledIndices.length === 0) return;
      const pos = enabledIndices.indexOf(activeIndex);
      if (pos === -1) {
        setActiveIndex(enabledIndices[0]);
        return;
      }
      const rawNext = pos + delta;
      const nextPos = loop
        ? (rawNext + enabledIndices.length) % enabledIndices.length
        : Math.max(0, Math.min(enabledIndices.length - 1, rawNext));
      setActiveIndex(enabledIndices[nextPos]);
    },
    [activeIndex, enabledIndices, loop],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (enabledIndices.length === 0) return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        move(1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        move(-1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        setActiveIndex(enabledIndices[0]);
      } else if (event.key === 'End') {
        event.preventDefault();
        setActiveIndex(enabledIndices[enabledIndices.length - 1]);
      } else if (event.key === 'Enter' || event.key === ' ') {
        const opt = options[activeIndex];
        if (opt && !opt.disabled) {
          event.preventDefault();
          onSelect?.(opt, activeIndex);
        }
      }
    },
    [activeIndex, enabledIndices, move, onSelect, options],
  );

  const activeOptionId =
    activeIndex >= 0 && activeIndex < options.length
      ? `${listboxId}-opt-${activeIndex}`
      : undefined;

  return {
    listboxId,
    activeIndex,
    activeOptionId,
    setActiveIndex,
    handleKeyDown,
    getListboxProps: (ariaLabel?: string) => ({
      id: listboxId,
      role: 'listbox',
      'aria-label': ariaLabel,
      'aria-multiselectable': multiselectable || undefined,
      'aria-activedescendant': activeOptionId,
      onKeyDown: handleKeyDown,
    }),
    getOptionProps: (option: T, index: number) => ({
      id: `${listboxId}-opt-${index}`,
      role: 'option',
      'aria-selected': selectedValues.includes(option.value),
      'aria-disabled': option.disabled || undefined,
      'data-active': index === activeIndex ? 'true' : undefined,
      onMouseEnter: () => {
        if (!option.disabled) setActiveIndex(index);
      },
      onClick: () => {
        if (!option.disabled) onSelect?.(option, index);
      },
    }),
  };
}
