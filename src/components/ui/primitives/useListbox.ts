'use client';
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type UIEvent,
} from 'react';
import { isComposingEvent } from '../core/overlayStack';

export interface ListboxOptionLike {
  value: string;
  label: string;
  disabled?: boolean;
  group?: string;
}

export interface UseListboxOptions<T extends ListboxOptionLike> {
  options: readonly T[];
  selectedValues?: readonly string[];
  onSelect?: (option: T, index: number) => void;
  /** Optional trailing virtual item count (e.g. Combobox inline "Create ..." action). */
  extraItemCount?: number;
  onSelectExtra?: (extraIndex: number) => void;
  loop?: boolean;
  multiselectable?: boolean;
  initialActiveIndex?: number;
  typeahead?: boolean;
  virtualized?: boolean;
  autoVirtualizeThreshold?: number;
  itemHeight?: number;
  viewportHeight?: number;
  overscan?: number;
  groupHeaderHeight?: number;
  getGroupKey?: (option: T) => string | undefined;
}

export interface UseListboxReturn<T extends ListboxOptionLike> {
  listboxId: string;
  activeIndex: number;
  activeOptionId: string | undefined;
  setActiveIndex: (index: number) => void;
  handleKeyDown: (event: KeyboardEvent) => void;
  isVirtualized: boolean;
  scrollTop: number;
  setScrollTop: (next: number) => void;
  handleScroll: (event: UIEvent<HTMLElement>) => void;
  resetScroll: (container: HTMLElement | null) => void;
  syncScrollToIndex: (container: HTMLElement | null, index: number) => void;
  startIdx: number;
  endIdx: number;
  renderedOptions: readonly T[];
  topSpacerHeight: number;
  bottomSpacerHeight: number;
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
 * Headless WAI-ARIA Listbox state machine with IME composition safety,
 * optional typeahead, and cumulative-offset virtualization (including grouped headers).
 */
export function useListbox<T extends ListboxOptionLike>({
  options = [],
  selectedValues = [],
  onSelect,
  extraItemCount = 0,
  onSelectExtra,
  loop = true,
  multiselectable = false,
  initialActiveIndex,
  typeahead = false,
  virtualized,
  autoVirtualizeThreshold = 100,
  itemHeight = 38,
  viewportHeight = 260,
  overscan = 4,
  groupHeaderHeight = 28,
  getGroupKey,
}: UseListboxOptions<T>): UseListboxReturn<T> {
  const listboxId = useId();
  const enabledIndices = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < options.length; i++) {
      if (!options[i].disabled) out.push(i);
    }
    for (let e = 0; e < extraItemCount; e++) {
      out.push(options.length + e);
    }
    return out;
  }, [options, extraItemCount]);

  const [activeIndex, setActiveIndex] = useState<number>(
    initialActiveIndex ?? enabledIndices[0] ?? -1,
  );
  const [scrollTop, setScrollTop] = useState(0);
  const typeaheadRef = useRef('');
  const typeaheadTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (typeaheadTimerRef.current) window.clearTimeout(typeaheadTimerRef.current);
    },
    [],
  );

  const isVirtualized = virtualized ?? options.length > autoVirtualizeThreshold;

  const virtualMetrics = useMemo(() => {
    if (!isVirtualized) return null;
    const tops = new Array<number>(options.length);
    const heights = new Array<number>(options.length);
    let y = 0;
    for (let i = 0; i < options.length; i++) {
      const currGroup = getGroupKey ? getGroupKey(options[i]) : options[i].group;
      const prevGroup =
        i > 0 ? (getGroupKey ? getGroupKey(options[i - 1]) : options[i - 1].group) : undefined;
      const showGroup = Boolean(currGroup && currGroup !== prevGroup);
      const h = itemHeight + (showGroup ? groupHeaderHeight : 0);
      tops[i] = y;
      heights[i] = h;
      y += h;
    }
    return { tops, heights, totalHeight: y };
  }, [getGroupKey, groupHeaderHeight, isVirtualized, itemHeight, options]);

  let startIdx = 0;
  let endIdx = options.length;
  let topSpacerHeight = 0;
  let bottomSpacerHeight = 0;

  if (isVirtualized && virtualMetrics && options.length > 0) {
    const { tops, heights, totalHeight } = virtualMetrics;
    let lo = 0;
    let hi = options.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tops[mid] + heights[mid] <= scrollTop) lo = mid + 1;
      else hi = mid;
    }
    startIdx = Math.max(0, lo - overscan);
    let last = lo;
    const bottomEdge = scrollTop + viewportHeight;
    while (last < options.length && tops[last] < bottomEdge) {
      last++;
    }
    endIdx = Math.min(options.length, last + overscan);
    topSpacerHeight = tops[startIdx] ?? 0;
    const lastRenderedBottom =
      endIdx > 0 ? tops[endIdx - 1] + heights[endIdx - 1] : 0;
    bottomSpacerHeight = Math.max(0, totalHeight - lastRenderedBottom);
  }

  const renderedOptions = useMemo(
    () => (isVirtualized ? options.slice(startIdx, endIdx) : options),
    [endIdx, isVirtualized, options, startIdx],
  );

  const handleScroll = useCallback((event: UIEvent<HTMLElement>) => {
    setScrollTop(event.currentTarget.scrollTop);
  }, []);

  const resetScroll = useCallback((container: HTMLElement | null) => {
    setScrollTop(0);
    if (container) container.scrollTop = 0;
  }, []);

  const syncScrollToIndex = useCallback(
    (container: HTMLElement | null, index: number) => {
      if (!container || !isVirtualized || !virtualMetrics || options.length === 0 || index < 0) {
        return;
      }
      const clampedIdx = Math.min(index, options.length - 1);
      const itemTop = virtualMetrics.tops[clampedIdx];
      const itemBottom = itemTop + virtualMetrics.heights[clampedIdx];
      const viewTop = container.scrollTop;
      const viewBottom = viewTop + viewportHeight;
      if (itemTop < viewTop) {
        container.scrollTop = itemTop;
        setScrollTop(itemTop);
      } else if (itemBottom > viewBottom) {
        const next = itemBottom - viewportHeight;
        container.scrollTop = next;
        setScrollTop(next);
      }
    },
    [isVirtualized, options.length, viewportHeight, virtualMetrics],
  );

  const move = useCallback(
    (delta: number) => {
      if (enabledIndices.length === 0) return;
      const pos = enabledIndices.indexOf(activeIndex);
      if (pos === -1) {
        setActiveIndex(delta >= 0 ? enabledIndices[0] : enabledIndices[enabledIndices.length - 1]);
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
      if (isComposingEvent(event) || enabledIndices.length === 0) return;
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
      } else if (event.key === 'Enter' || (typeahead && event.key === ' ')) {
        if (activeIndex >= 0 && activeIndex < options.length) {
          const opt = options[activeIndex];
          if (opt && !opt.disabled) {
            event.preventDefault();
            onSelect?.(opt, activeIndex);
          }
        } else if (activeIndex >= options.length && activeIndex < options.length + extraItemCount) {
          event.preventDefault();
          onSelectExtra?.(activeIndex - options.length);
        }
      } else if (typeahead && event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
        if (typeaheadTimerRef.current) window.clearTimeout(typeaheadTimerRef.current);
        typeaheadRef.current += event.key.toLowerCase();
        const match = options.findIndex(
          (opt) => !opt.disabled && opt.label.toLowerCase().startsWith(typeaheadRef.current),
        );
        if (match >= 0) setActiveIndex(match);
        typeaheadTimerRef.current = window.setTimeout(() => {
          typeaheadRef.current = '';
        }, 500);
      }
    },
    [
      activeIndex,
      enabledIndices,
      extraItemCount,
      move,
      onSelect,
      onSelectExtra,
      options,
      typeahead,
    ],
  );

  const totalCount = options.length + extraItemCount;
  const activeOptionId =
    activeIndex >= 0 && activeIndex < totalCount
      ? `${listboxId}-opt-${activeIndex}`
      : undefined;

  return {
    listboxId,
    activeIndex,
    activeOptionId,
    setActiveIndex,
    handleKeyDown,
    isVirtualized,
    scrollTop,
    setScrollTop,
    handleScroll,
    resetScroll,
    syncScrollToIndex,
    startIdx,
    endIdx,
    renderedOptions,
    topSpacerHeight,
    bottomSpacerHeight,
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
