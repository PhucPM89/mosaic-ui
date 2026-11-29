'use client';
import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react';
import { Check, ChevronDown, Plus, X } from 'lucide-react';
import { Portal } from './core/Portal';
import { isComposingEvent, useOverlayEscape } from './core/overlayStack';
import { useControllableState } from './core/useControllableState';
import { useFloatingPosition } from './core/useFloatingPosition';
import { useMosaicLocale } from './core/i18n';
import { useFormReset } from './core/useFormReset';
import { mergeRefs } from './core/mergeRefs';
import { useFieldContext } from './core/fieldContext';

export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface ComboboxProps {
  label?: string;
  name?: string;
  options: readonly ComboboxOption[];
  value?: string[];
  defaultValue?: string[];
  onChange?: (values: string[]) => void;
  onCreateOption?: (label: string) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Virtualize option rendering for large lists. Defaults to auto (> 100 options). */
  virtualized?: boolean;
  /** Row height in px when virtualized. Defaults to 38. */
  itemHeight?: number;
}

const VIRTUAL_VIEWPORT_HEIGHT = 260;
const VIRTUAL_OVERSCAN = 4;
const VIRTUAL_AUTO_THRESHOLD = 100;

export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(function Combobox(
  {
    label,
    name,
    options,
    value,
    defaultValue = [],
    onChange,
    onCreateOption,
    placeholder,
    disabled = false,
    virtualized,
    itemHeight = 38,
  },
  ref
) {
  const fieldCtx = useFieldContext();
  const { messages } = useMosaicLocale();
  const effectiveDisabled = disabled || Boolean(fieldCtx?.disabled);
  const initialRef = useRef<string[]>(defaultValue);
  const resolvedPlaceholder = placeholder ?? messages.searchOrSelect;
  const [selected, setSelected] = useControllableState<string[]>({
    value,
    defaultValue,
    onChange,
  });
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);

  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const autoInputId = useId();
  const inputId = fieldCtx?.controlId ?? autoInputId;
  const listboxId = useId();

  useFormReset(wrapRef, () => {
    setSelected(initialRef.current);
    setQuery('');
  });

  const coords = useFloatingPosition(wrapRef, menuRef, open, 'bottom-start', 6);

  const filtered = useMemo(
    () =>
      options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase())),
    [options, query]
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

  const exactMatch = options.some(
    (o) => o.label.toLowerCase() === query.trim().toLowerCase()
  );
  const canCreate = Boolean(onCreateOption && query.trim().length > 0 && !exactMatch);
  const totalCount = filtered.length + (canCreate ? 1 : 0);
  const activeOptionId =
    open && activeIndex >= 0 && activeIndex < totalCount
      ? `${listboxId}-opt-${activeIndex}`
      : undefined;

  useOverlayEscape(open && !disabled, () => setOpen(false));

  useEffect(() => {
    setScrollTop(0);
    if (menuRef.current) menuRef.current.scrollTop = 0;
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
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
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (open) {
      if (isVirtualized && menuRef.current) {
        const effectiveIndex = Math.min(activeIndex, filtered.length);
        const itemTop = effectiveIndex * itemHeight;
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
  }, [activeIndex, open, isVirtualized, itemHeight, filtered.length]);

  const toggleValue = (val: string) => {
    if (selected.includes(val)) {
      setSelected(selected.filter((v) => v !== val));
    } else {
      setSelected([...selected, val]);
    }
    inputRef.current?.focus();
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const raw = event.clipboardData.getData('text');
    if (!raw.includes(',') && !raw.includes('\n')) return;
    event.preventDefault();
    const tokens = raw
      .split(/[,\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (tokens.length === 0) return;

    const next = [...selected];
    for (const token of tokens) {
      const existing = options.find(
        (o) =>
          o.label.toLowerCase() === token.toLowerCase() ||
          o.value.toLowerCase() === token.toLowerCase()
      );
      if (existing && !existing.disabled) {
        if (!next.includes(existing.value)) next.push(existing.value);
      } else if (onCreateOption) {
        onCreateOption(token);
      }
    }
    setSelected(next);
    setQuery('');
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isComposingEvent(event)) return;
    if (event.key === 'Backspace' && query === '' && selected.length > 0) {
      setSelected(selected.slice(0, -1));
      return;
    }

    if (event.key === 'Escape') {
      setOpen(false);
      return;
    }

    if (!open && (event.key === 'ArrowDown' || event.key === 'Enter')) {
      event.preventDefault();
      setOpen(true);
      return;
    }

    if (totalCount === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((p) => (p + 1) % totalCount);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((p) => (p - 1 + totalCount) % totalCount);
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      if (activeIndex < filtered.length) {
        const opt = filtered[activeIndex];
        if (!opt.disabled) toggleValue(opt.value);
      } else if (canCreate && onCreateOption) {
        onCreateOption(query.trim());
        setQuery('');
      }
    }
  };

  return (
    <div className="ui-field">
      {(label || (selected.length > 1 && !effectiveDisabled)) && (
        <div className="ui-field__header">
          {label ? (
            <label htmlFor={inputId} className="ui-field__label">
              {label}
            </label>
          ) : (
            <span />
          )}
          {selected.length > 1 && !effectiveDisabled && (
            <button
              type="button"
              className="ui-combobox__clear-all"
              onClick={() => setSelected([])}
            >
              Clear all
            </button>
          )}
        </div>
      )}
      {name && <input type="hidden" name={name} value={selected.join(',')} />}
      <div
        ref={wrapRef}
        className={`ui-combobox ${disabled ? 'ui-field__control--disabled' : ''}`.trim()}
        onClick={() => {
          if (!disabled) {
            setOpen(true);
            inputRef.current?.focus();
          }
        }}
      >
        <div className="ui-combobox__tags">
          {selected.map((val) => {
            const labelText = options.find((o) => o.value === val)?.label ?? val;
            return (
              <span key={val} className="ui-tag">
                <span>{labelText}</span>
                {!disabled && (
                  <button
                    type="button"
                    aria-label={`Remove ${labelText}`}
                    className="ui-tag__remove"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleValue(val);
                    }}
                  >
                    <X size={12} />
                  </button>
                )}
              </span>
            );
          })}
          <input
            ref={mergeRefs(inputRef, ref)}
            id={inputId}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-activedescendant={activeOptionId}
            aria-invalid={fieldCtx?.invalid || undefined}
            aria-describedby={fieldCtx?.describedBy}
            disabled={effectiveDisabled}
            value={query}
            placeholder={selected.length === 0 ? resolvedPlaceholder : ''}
            className="ui-combobox__input"
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onPaste={handlePaste}
            onKeyDown={handleKeyDown}
          />
        </div>
        <ChevronDown
          size={16}
          aria-hidden="true"
          style={{
            color: 'var(--text-muted)',
            flexShrink: 0,
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform var(--dur-fast) var(--ease-out)',
          }}
        />
      </div>

      {open && !disabled && (
        <Portal>
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            aria-label={label}
            aria-multiselectable="true"
            data-virtualized={isVirtualized ? 'true' : undefined}
            className="ui-floating-menu"
            style={{
              top: coords.top,
              left: coords.left,
              minWidth: coords.width,
              maxWidth: coords.maxWidth,
            }}
            onScroll={isVirtualized ? (e) => setScrollTop(e.currentTarget.scrollTop) : undefined}
          >
            {filtered.length === 0 && !canCreate ? (
              <div className="ui-select__empty">{messages.noMatchingOptions}</div>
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
                  const isSelected = selected.includes(opt.value);
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={opt.value}
                      id={`${listboxId}-opt-${idx}`}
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
                      onClick={() => !opt.disabled && toggleValue(opt.value)}
                    >
                      <span>{opt.label}</span>
                      {isSelected && <Check size={15} aria-hidden="true" />}
                    </button>
                  );
                })}
                {bottomSpacerHeight > 0 && (
                  <div
                    role="presentation"
                    aria-hidden="true"
                    style={{ height: bottomSpacerHeight }}
                  />
                )}
                {canCreate && (
                  <button
                    id={`${listboxId}-opt-${filtered.length}`}
                    ref={(el) => {
                      optionRefs.current[filtered.length] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={false}
                    className={`ui-select__option ${
                      activeIndex === filtered.length ? 'ui-select__option--active' : ''
                    }`.trim()}
                    onMouseEnter={() => setActiveIndex(filtered.length)}
                    onClick={() => {
                      onCreateOption?.(query.trim());
                      setQuery('');
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Plus size={14} aria-hidden="true" />
                      Create "{query.trim()}"
                    </span>
                  </button>
                )}
              </>
            )}
          </div>
        </Portal>
      )}
    </div>
  );
});
