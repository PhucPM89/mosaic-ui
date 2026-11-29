'use client';
import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type Ref,
} from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Portal } from './core/Portal';
import { isComposingEvent, useOverlayEscape } from './core/overlayStack';
import { useControllableState } from './core/useControllableState';
import { useFloatingPosition } from './core/useFloatingPosition';
import { useMosaicLocale } from './core/i18n';
import { useFormReset } from './core/useFormReset';
import { mergeRefs } from './core/mergeRefs';
import { useFieldContext } from './core/fieldContext';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  group?: string;
  disabled?: boolean;
}

export interface SelectProps<T extends string = string> {
  label?: string;
  name?: string;
  ariaLabel?: string;
  options: readonly SelectOption<T>[];
  value?: T | '';
  defaultValue?: T | '';
  onChange?: (value: T) => void;
  placeholder?: string;
  searchable?: boolean;
  disabled?: boolean;
  error?: string;
  /** Virtualize option rendering for large lists. Defaults to auto (> 100 options). */
  virtualized?: boolean;
  /** Row height in px when virtualized. Defaults to 38. */
  itemHeight?: number;
}

const VIRTUAL_VIEWPORT_HEIGHT = 260;
const VIRTUAL_OVERSCAN = 4;
const VIRTUAL_AUTO_THRESHOLD = 100;

function SelectInner<T extends string = string>(
  {
    label,
    name,
    ariaLabel,
    options = [],
    value,
    defaultValue = '',
    onChange,
    placeholder,
    searchable = false,
    disabled = false,
    error,
    virtualized,
    itemHeight = 38,
  }: SelectProps<T>,
  ref: Ref<HTMLButtonElement>
) {
  const fieldCtx = useFieldContext();
  const { messages } = useMosaicLocale();
  const effectiveDisabled = disabled || Boolean(fieldCtx?.disabled);
  const effectiveInvalid = Boolean(error) || Boolean(fieldCtx?.invalid);
  const initialRef = useRef<T | ''>(defaultValue);
  const resolvedPlaceholder = placeholder ?? messages.chooseOption;
  const [currentValue, setCurrentValue] = useControllableState<T | ''>({
    value,
    defaultValue,
    onChange: (next) => {
      if (next !== '') onChange?.(next as T);
    },
  });
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [scrollTop, setScrollTop] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const typeaheadRef = useRef('');
  const typeaheadTimerRef = useRef<number | null>(null);

  useFormReset(triggerRef, () => {
    setCurrentValue(initialRef.current);
    setQuery('');
  });
  const triggerId = useId();
  const listboxId = useId();

  const coords = useFloatingPosition(triggerRef, menuRef, open, 'bottom-start', 6);

  const selected = options.find((opt) => opt.value === currentValue);
  const filtered = useMemo(
    () =>
      searchable
        ? options.filter((opt) =>
            opt.label.toLowerCase().includes(query.trim().toLowerCase())
          )
        : options,
    [options, query, searchable]
  );

  const isVirtualized = virtualized ?? filtered.length > VIRTUAL_AUTO_THRESHOLD;
  const visibleCount = Math.max(1, Math.ceil(VIRTUAL_VIEWPORT_HEIGHT / itemHeight));
  const startIdx = isVirtualized
    ? Math.max(0, Math.floor(scrollTop / itemHeight) - VIRTUAL_OVERSCAN)
    : 0;
  const endIdx = isVirtualized
    ? Math.min(filtered.length, startIdx + visibleCount + VIRTUAL_OVERSCAN * 2)
    : filtered.length;
  const renderedOptions = isVirtualized ? filtered.slice(startIdx, endIdx) : filtered;
  const topSpacerHeight = isVirtualized ? startIdx * itemHeight : 0;
  const bottomSpacerHeight = isVirtualized ? Math.max(0, (filtered.length - endIdx) * itemHeight) : 0;

  useEffect(() => {
    setScrollTop(0);
    if (menuRef.current) menuRef.current.scrollTop = 0;
  }, [query, open]);

  useOverlayEscape(open, () => {
    setOpen(false);
    triggerRef.current?.focus();
  });

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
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
  }, [open]);

  useEffect(() => {
    if (open) {
      const idx = filtered.findIndex((opt) => opt.value === currentValue && !opt.disabled);
      setActiveIndex(idx);
      if (searchable) {
        requestAnimationFrame(() => searchRef.current?.focus());
      } else if (idx >= 0) {
        requestAnimationFrame(() => optionRefs.current[idx]?.scrollIntoView?.({ block: 'nearest' }));
      }
    } else {
      setQuery('');
    }
  }, [open, searchable]);

  useEffect(() => {
    if (open && activeIndex >= 0) {
      if (isVirtualized && menuRef.current) {
        const itemTop = activeIndex * itemHeight;
        const itemBottom = itemTop + itemHeight;
        const viewTop = menuRef.current.scrollTop;
        const viewBottom = viewTop + VIRTUAL_VIEWPORT_HEIGHT;
        if (itemTop < viewTop) {
          menuRef.current.scrollTop = itemTop;
          setScrollTop(itemTop);
        } else if (itemBottom > viewBottom) {
          const next = itemBottom - VIRTUAL_VIEWPORT_HEIGHT;
          menuRef.current.scrollTop = next;
          setScrollTop(next);
        }
      } else {
        optionRefs.current[activeIndex]?.scrollIntoView?.({ block: 'nearest' });
      }
    }
  }, [activeIndex, open, isVirtualized, itemHeight]);

  useEffect(
    () => () => {
      if (typeaheadTimerRef.current) window.clearTimeout(typeaheadTimerRef.current);
    },
    []
  );

  const selectOption = (opt: SelectOption<T>) => {
    if (opt.disabled) return;
    setCurrentValue(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (isComposingEvent(event)) return;
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    const enabledIndices = filtered
      .map((opt, idx) => (!opt.disabled ? idx : -1))
      .filter((idx) => idx !== -1);
    if (enabledIndices.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const pos = enabledIndices.indexOf(activeIndex);
      setActiveIndex(enabledIndices[(pos + 1) % enabledIndices.length]);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const pos = enabledIndices.indexOf(activeIndex);
      setActiveIndex(
        enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length]
      );
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(enabledIndices[0]);
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(enabledIndices[enabledIndices.length - 1]);
    } else if (event.key === 'Enter' && activeIndex >= 0 && filtered[activeIndex]) {
      event.preventDefault();
      selectOption(filtered[activeIndex]);
    } else if (!searchable && event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
      if (typeaheadTimerRef.current) window.clearTimeout(typeaheadTimerRef.current);
      typeaheadRef.current += event.key.toLowerCase();
      const match = filtered.findIndex(
        (opt) => !opt.disabled && opt.label.toLowerCase().startsWith(typeaheadRef.current)
      );
      if (match >= 0) setActiveIndex(match);
      typeaheadTimerRef.current = window.setTimeout(() => {
        typeaheadRef.current = '';
      }, 500);
    }
  };

  const resolvedTriggerId = fieldCtx?.controlId ?? triggerId;

  return (
    <div className="ui-field">
      {label && (
        <label htmlFor={resolvedTriggerId} className="ui-field__label">
          {label}
        </label>
      )}
      {name && <input type="hidden" name={name} value={currentValue} />}
      <div className="ui-select" onKeyDown={handleKeyDown}>
        <button
          ref={mergeRefs(triggerRef, ref)}
          id={resolvedTriggerId}
          type="button"
          disabled={effectiveDisabled}
          aria-label={!label && !fieldCtx ? ariaLabel : undefined}
          aria-invalid={effectiveInvalid || undefined}
          aria-describedby={fieldCtx?.describedBy}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          className="ui-select__trigger"
          onClick={() => setOpen((prev) => !prev)}
        >
          <span className={selected ? undefined : 'ui-select__placeholder'}>
            {selected ? selected.label : resolvedPlaceholder}
          </span>
          <ChevronDown
            size={16}
            aria-hidden="true"
            style={{
              transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform var(--dur-fast) var(--ease-out)',
            }}
          />
        </button>

        {open && (
          <Portal>
            <div
              ref={menuRef}
              className="ui-floating-menu"
              style={{
                top: coords.top,
                left: coords.left,
                minWidth: coords.width,
              }}
              onScroll={isVirtualized ? (e) => setScrollTop(e.currentTarget.scrollTop) : undefined}
              onKeyDown={handleKeyDown}
            >
              {searchable && (
                <div className="ui-select__search">
                  <input
                    ref={searchRef}
                    id={`${listboxId}-search`}
                    name={`${listboxId}-search`}
                    type="text"
                    value={query}
                    placeholder={messages.filterOptions}
                    aria-label={`Filter ${label ?? ariaLabel ?? 'options'}`}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
              )}
              <div
                id={listboxId}
                role="listbox"
                aria-label={label ?? ariaLabel}
                data-virtualized={isVirtualized ? 'true' : undefined}
              >
                {filtered.length === 0 ? (
                  <div className="ui-select__empty" role="status">
                    {messages.noMatchingOptions}
                  </div>
                ) : (
                  <>
                    {topSpacerHeight > 0 && (
                      <div
                        role="presentation"
                        aria-hidden="true"
                        style={{ height: topSpacerHeight }}
                      />
                    )}
                    {renderedOptions.map((opt, offset) => {
                      const idx = startIdx + offset;
                      const isSelected = opt.value === currentValue;
                      const isActive = idx === activeIndex;
                      const prevGroup = idx > 0 ? filtered[idx - 1].group : undefined;
                      const showGroup = opt.group && opt.group !== prevGroup;
                      return (
                        <div key={opt.value} role="none">
                          {showGroup && (
                            <div role="presentation" className="ui-select__group-label">
                              {opt.group}
                            </div>
                          )}
                          <button
                            ref={(el) => {
                              optionRefs.current[idx] = el;
                            }}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            disabled={opt.disabled}
                            className={`ui-select__option ${
                              isActive ? 'ui-select__option--active' : ''
                            }`.trim()}
                            onMouseEnter={() => setActiveIndex(idx)}
                            onClick={() => selectOption(opt)}
                          >
                            <span>{opt.label}</span>
                            {isSelected && <Check size={15} aria-hidden="true" />}
                          </button>
                        </div>
                      );
                    })}
                    {bottomSpacerHeight > 0 && (
                      <div
                        role="presentation"
                        aria-hidden="true"
                        style={{ height: bottomSpacerHeight }}
                      />
                    )}
                  </>
                )}
              </div>
            </div>
          </Portal>
        )}
      </div>
      {error && <span className="ui-field__error">{error}</span>}
    </div>
  );
}

export const Select = forwardRef(SelectInner) as <T extends string = string>(
  props: SelectProps<T> & { ref?: Ref<HTMLButtonElement> }
) => ReactElement;
