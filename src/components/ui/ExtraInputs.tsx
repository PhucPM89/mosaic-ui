'use client';
import { useId, useState, type KeyboardEvent } from 'react';
import { Check, Pencil, Search, X } from 'lucide-react';
import { useControllableState } from './core/useControllableState';
import { isComposingEvent } from './core/overlayStack';
import { useMosaicLocale } from './core/i18n';

export interface SearchInputProps {
  label?: string;
  ariaLabel?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  shortcutHint?: string;
}

export function SearchInput({
  label,
  ariaLabel,
  value,
  defaultValue = '',
  onChange,
  placeholder,
  shortcutHint,
}: SearchInputProps) {
  const { messages } = useMosaicLocale();
  const resolvedAriaLabel = ariaLabel ?? messages.search;
  const resolvedPlaceholder = placeholder ?? messages.searchPlaceholder;
  const [current, setCurrent] = useControllableState({
    value,
    defaultValue,
    onChange,
  });
  const id = useId();

  return (
    <div className="ui-field">
      {label && (
        <label htmlFor={id} className="ui-field__label">
          {label}
        </label>
      )}
      <div className="ui-field__control">
        <Search size={15} className="ui-field__affix" aria-hidden="true" />
        <input
          id={id}
          type="search"
          aria-label={!label ? resolvedAriaLabel : undefined}
          value={current}
          placeholder={resolvedPlaceholder}
          className="ui-field__input"
          onChange={(e) => setCurrent(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && current) {
              e.stopPropagation();
              setCurrent('');
            }
          }}
        />
        {current ? (
          <button
            type="button"
            aria-label={messages.clearSearch}
            className="ui-field__clear"
            onClick={() => setCurrent('')}
          >
            <X size={14} />
          </button>
        ) : shortcutHint ? (
          <kbd className="ui-kbd">{shortcutHint}</kbd>
        ) : null}
      </div>
    </div>
  );
}

export interface EditableTextProps {
  value?: string;
  defaultValue?: string;
  onSave?: (next: string) => void;
  ariaLabel?: string;
}

export function EditableText({
  value,
  defaultValue,
  onSave,
  ariaLabel,
}: EditableTextProps) {
  const { messages } = useMosaicLocale();
  const resolvedAriaLabel = ariaLabel ?? messages.editText;
  const [current, setCurrent] = useControllableState({
    value,
    defaultValue: defaultValue ?? messages.untitled,
    onChange: onSave,
  });
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(current);

  const commit = () => {
    const trimmed = draft.trim();
    if (trimmed) setCurrent(trimmed);
    else setDraft(current);
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="ui-editable-row">
        <input
          type="text"
          autoFocus
          aria-label={resolvedAriaLabel}
          value={draft}
          className="ui-editable-input"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (isComposingEvent(e)) return;
            if (e.key === 'Enter') commit();
            if (e.key === 'Escape') {
              setDraft(current);
              setEditing(false);
            }
          }}
        />
        <button
          type="button"
          aria-label={messages.confirmEdit}
          className="ui-field__clear"
          onMouseDown={(e) => e.preventDefault()}
          onClick={commit}
        >
          <Check size={14} />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      className="ui-editable-display"
      aria-label={`${resolvedAriaLabel}: ${current}`}
      onClick={() => {
        setDraft(current);
        setEditing(true);
      }}
    >
      <span>{current}</span>
      <Pencil size={13} aria-hidden="true" style={{ color: 'var(--text-muted)' }} />
    </button>
  );
}

const DEFAULT_SWATCHES = ['#1d4ed8', '#047857', '#6d28d9', '#be123c', '#b45309', '#1f2937'];

export interface ColorPickerProps {
  label: string;
  value?: string;
  defaultValue?: string;
  onChange?: (hex: string) => void;
  swatches?: readonly string[];
}

export function ColorPicker({
  label,
  value,
  defaultValue = '#1d4ed8',
  onChange,
  swatches = DEFAULT_SWATCHES,
}: ColorPickerProps) {
  const [current, setCurrent] = useControllableState({
    value,
    defaultValue,
    onChange,
  });
  const id = useId();

  return (
    <div className="ui-field">
      <label htmlFor={id} className="ui-field__label">
        {label}
      </label>
      <div className="ui-color-picker">
        <div className="ui-color-picker__swatches">
          {swatches.map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={`Color ${hex}`}
              aria-pressed={current.toLowerCase() === hex.toLowerCase()}
              className="ui-color-swatch"
              style={{
                backgroundColor: hex,
                boxShadow:
                  current.toLowerCase() === hex.toLowerCase()
                    ? '0 0 0 2px var(--bg-surface), 0 0 0 4px var(--accent)'
                    : undefined,
              }}
              onClick={() => setCurrent(hex)}
            />
          ))}
        </div>
        <div className="ui-color-picker__input-wrap">
          <input
            id={id}
            type="color"
            value={current}
            aria-label={`${label} picker`}
            onChange={(e) => setCurrent(e.target.value)}
            className="ui-color-native"
          />
          <code className="tabular-nums" style={{ fontSize: 'var(--text-sm)' }}>
            {current.toUpperCase()}
          </code>
        </div>
      </div>
    </div>
  );
}

export interface TagInputProps {
  label: string;
  value?: string[];
  defaultValue?: string[];
  onChange?: (tags: string[]) => void;
  placeholder?: string;
}

export function TagInput({
  label,
  value,
  defaultValue = [],
  onChange,
  placeholder = 'Type and press Enter...',
}: TagInputProps) {
  const [tags, setTags] = useControllableState<string[]>({
    value,
    defaultValue,
    onChange,
  });
  const [draft, setDraft] = useState('');
  const id = useId();

  const addTag = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    if (!tags.includes(clean)) {
      setTags([...tags, clean]);
    }
    setDraft('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (isComposingEvent(e)) return;
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(draft);
    } else if (e.key === 'Backspace' && draft === '' && tags.length > 0) {
      setTags(tags.slice(0, -1));
    }
  };

  return (
    <div className="ui-field">
      <label htmlFor={id} className="ui-field__label">
        {label}
      </label>
      <div className="ui-combobox">
        <div className="ui-combobox__tags">
          {tags.map((tag) => (
            <span key={tag} className="ui-tag">
              <span>{tag}</span>
              <button
                type="button"
                aria-label={`Remove ${tag}`}
                className="ui-tag__remove"
                onClick={() => setTags(tags.filter((t) => t !== tag))}
              >
                <X size={12} />
              </button>
            </span>
          ))}
          <input
            id={id}
            type="text"
            value={draft}
            placeholder={tags.length === 0 ? placeholder : ''}
            className="ui-combobox__input"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>
      </div>
    </div>
  );
}
