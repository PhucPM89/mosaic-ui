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
import { FloatingPortal } from './core/Portal';
import { isComposingEvent, useOverlayEscape } from './core/overlayStack';
import { useControllableState } from './core/useControllableState';
import { useMosaicLocale } from './core/i18n';
import { useFormReset } from './core/useFormReset';
import { mergeRefs } from './core/mergeRefs';
import { useFieldContext } from './core/fieldContext';
import { useListbox } from './primitives/useListbox';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  group?: string;
  disabled?: boolean;
}

export interface SelectProps<T extends string = string> {
  id?: string;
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
  className?: string;
  style?: import('react').CSSProperties;
}

function SelectInner<T extends string = string>(
  {
    id,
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
    className = '',
    style,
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
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useFormReset(triggerRef, () => {
    setCurrentValue(initialRef.current);
    setQuery('');
  });
  const triggerId = useId();

  const selected = useMemo(
    () => options.find((opt) => opt.value === currentValue),
    [options, currentValue],
  );
  const filtered = useMemo(
    () =>
      searchable
        ? options.filter((opt) =>
            opt.label.toLowerCase().includes(query.trim().toLowerCase())
          )
        : options,
    [options, query, searchable]
  );

  const selectOption = (opt: SelectOption<T>) => {
    if (opt.disabled) return;
    setCurrentValue(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const {
    listboxId,
    activeIndex,
    setActiveIndex,
    handleKeyDown: handleListboxKeyDown,
    isVirtualized,
    handleScroll,
    resetScroll,
    syncScrollToIndex,
    startIdx,
    renderedOptions,
    topSpacerHeight,
    bottomSpacerHeight,
  } = useListbox<SelectOption<T>>({
    options: filtered,
    selectedValues: currentValue ? [currentValue] : [],
    onSelect: selectOption,
    initialActiveIndex: -1,
    typeahead: !searchable,
    virtualized,
    itemHeight,
  });

  useEffect(() => {
    resetScroll(listboxRef.current);
  }, [query, open, resetScroll]);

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
    // Reset active item when popover opens/closes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, searchable]);

  useEffect(() => {
    if (open && activeIndex >= 0) {
      if (isVirtualized) {
        syncScrollToIndex(listboxRef.current, activeIndex);
      } else {
        optionRefs.current[activeIndex]?.scrollIntoView?.({ block: 'nearest' });
      }
    }
  }, [activeIndex, open, isVirtualized, syncScrollToIndex]);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (isComposingEvent(event)) return;
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }
    handleListboxKeyDown(event);
  };

  const resolvedTriggerId = id ?? fieldCtx?.controlId ?? triggerId;

  return (
    <div className={`ui-field ${className}`.trim()} style={style}>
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
          <FloatingPortal
            anchorRef={triggerRef}
            floatingRef={menuRef}
            placement="bottom-start"
            offset={6}
          >
            {(coords) => (
              <div
                ref={menuRef}
                className={`ui-floating-menu ${isVirtualized ? 'ui-floating-menu--virtual' : ''}`.trim()}
                style={{
                  top: coords.top,
                  left: coords.left,
                  minWidth: coords.width,
                  maxWidth: coords.maxWidth,
                }}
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
                  ref={listboxRef}
                  id={listboxId}
                  role="listbox"
                  aria-label={label ?? ariaLabel}
                  data-virtualized={isVirtualized ? 'true' : undefined}
                  className={isVirtualized ? 'ui-select__listbox--scroll' : undefined}
                  onScroll={isVirtualized ? handleScroll : undefined}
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
            )}
          </FloatingPortal>
        )}
      </div>
      {error && <span className="ui-field__error">{error}</span>}
    </div>
  );
}

export const Select = forwardRef(SelectInner) as <T extends string = string>(
  props: SelectProps<T> & { ref?: Ref<HTMLButtonElement> }
) => ReactElement;
