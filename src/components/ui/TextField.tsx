'use client';
import {
  forwardRef,
  useId,
  useRef,
  useState,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { Eye, EyeOff, Minus, Plus, X } from 'lucide-react';
import { useControllableState } from './core/useControllableState';
import { useIsomorphicLayoutEffect } from './core/hooks';
import { useFormReset } from './core/useFormReset';
import { mergeRefs } from './core/mergeRefs';
import { useFieldContext } from './core/fieldContext';
import { useMosaicLocale } from './core/i18n';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix' | 'value' | 'defaultValue'> {
  label?: string;
  value?: string;
  defaultValue?: string;
  helperText?: string;
  error?: string;
  prefix?: ReactNode;
  suffix?: ReactNode;
  clearable?: boolean;
  onClear?: () => void;
}

/**
 * Single-line text input with `forwardRef`, `useControllableState`, password reveal, and Escape clear.
 */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  {
    label,
    helperText,
    error,
    prefix,
    suffix,
    clearable = false,
    onClear,
    value,
    defaultValue = '',
    onChange,
    maxLength,
    disabled = false,
    type = 'text',
    id,
    onKeyDown,
    className = '',
    style,
    ...props
  },
  ref
) {
  const fieldCtx = useFieldContext();
  const { messages } = useMosaicLocale();
  const generatedId = useId();
  const inputId = id ?? fieldCtx?.controlId ?? generatedId;
  const hintId = `${inputId}-hint`;
  const effectiveDisabled = disabled || Boolean(fieldCtx?.disabled);
  const effectiveInvalid = Boolean(error) || Boolean(fieldCtx?.invalid);
  const effectiveDescribedBy = [
    fieldCtx?.describedBy,
    error || helperText ? hintId : undefined,
  ]
    .filter(Boolean)
    .join(' ') || undefined;
  const [revealed, setRevealed] = useState(false);
  const [currentValue, setCurrentValue] = useControllableState<string>({
    value,
    defaultValue,
  });

  const hasValue = currentValue.length > 0;
  const isPassword = type === 'password';
  const effectiveType = isPassword ? (revealed ? 'text' : 'password') : type;

  const handleClear = () => {
    setCurrentValue('');
    onClear?.();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape' && clearable && hasValue && !effectiveDisabled) {
      e.stopPropagation();
      handleClear();
    }
    onKeyDown?.(e);
  };

  return (
    <div className={`ui-field ${className}`.trim()} style={style}>
      {(label || typeof maxLength === 'number') && (
        <div className="ui-field__header">
          {label ? (
            <label htmlFor={inputId} className="ui-field__label">
              {label}
            </label>
          ) : (
            <span />
          )}
          {typeof maxLength === 'number' && (
            <span className="ui-field__counter tabular-nums">
              {currentValue.length}/{maxLength}
            </span>
          )}
        </div>
      )}
      <div
        className={`ui-field__control ${effectiveInvalid ? 'ui-field__control--error' : ''} ${
          effectiveDisabled ? 'ui-field__control--disabled' : ''
        }`.trim()}
      >
        {prefix && <span className="ui-field__affix">{prefix}</span>}
        <input
          ref={ref}
          id={inputId}
          type={effectiveType}
          value={currentValue}
          maxLength={maxLength}
          disabled={effectiveDisabled}
          required={props.required ?? (fieldCtx?.required || undefined)}
          aria-invalid={effectiveInvalid || undefined}
          aria-describedby={effectiveDescribedBy}
          className="ui-field__input"
          onChange={(e) => {
            setCurrentValue(e.target.value);
            onChange?.(e);
          }}
          onKeyDown={handleKeyDown}
          {...props}
        />
        {clearable && hasValue && !effectiveDisabled && (
          <button
            type="button"
            aria-label={messages.clearLabel(label ?? 'field')}
            className="ui-field__clear"
            onClick={handleClear}
          >
            <X size={14} />
          </button>
        )}
        {isPassword && !effectiveDisabled && (
          <button
            type="button"
            aria-label={
              revealed
                ? messages.hideLabel(label ?? 'password')
                : messages.showLabel(label ?? 'password')
            }
            className="ui-field__clear"
            onClick={() => setRevealed((r) => !r)}
          >
            {revealed ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        )}
        {suffix && <span className="ui-field__affix">{suffix}</span>}
      </div>
      {(error || helperText) && (
        <span id={hintId} className={error ? 'ui-field__error' : 'ui-field__hint'}>
          {error ?? helperText}
        </span>
      )}
    </div>
  );
});

export interface TextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'defaultValue'> {
  label?: string;
  value?: string;
  defaultValue?: string;
  helperText?: string;
  error?: string;
  autoResize?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    label,
    helperText,
    error,
    value,
    defaultValue = '',
    onChange,
    maxLength,
    disabled = false,
    autoResize = true,
    rows = 3,
    id,
    className = '',
    style,
    ...props
  },
  ref
) {
  const fieldCtx = useFieldContext();
  const generatedId = useId();
  const areaId = id ?? fieldCtx?.controlId ?? generatedId;
  const hintId = `${areaId}-hint`;
  const effectiveDisabled = disabled || Boolean(fieldCtx?.disabled);
  const effectiveInvalid = Boolean(error) || Boolean(fieldCtx?.invalid);
  const effectiveDescribedBy = [
    fieldCtx?.describedBy,
    error || helperText ? hintId : undefined,
  ]
    .filter(Boolean)
    .join(' ') || undefined;
  const innerRef = useRef<HTMLTextAreaElement | null>(null);
  const [currentValue, setCurrentValue] = useControllableState<string>({
    value,
    defaultValue,
  });

  useIsomorphicLayoutEffect(() => {
    const el = innerRef.current;
    if (!el || !autoResize) return;
    el.style.height = 'auto';
    if (el.scrollHeight > 0) {
      el.style.height = `${Math.min(240, el.scrollHeight)}px`;
    }
  }, [autoResize, currentValue]);

  return (
    <div className={`ui-field ${className}`.trim()} style={style}>
      {(label || typeof maxLength === 'number') && (
        <div className="ui-field__header">
          {label ? (
            <label htmlFor={areaId} className="ui-field__label">
              {label}
            </label>
          ) : (
            <span />
          )}
          {typeof maxLength === 'number' && (
            <span className="ui-field__counter tabular-nums">
              {currentValue.length}/{maxLength}
            </span>
          )}
        </div>
      )}
      <div
        className={`ui-field__control ui-field__control--textarea ${
          effectiveInvalid ? 'ui-field__control--error' : ''
        } ${effectiveDisabled ? 'ui-field__control--disabled' : ''}`.trim()}
      >
        <textarea
          ref={(node) => {
            innerRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref && 'current' in ref) ref.current = node;
          }}
          id={areaId}
          rows={rows}
          value={currentValue}
          maxLength={maxLength}
          disabled={effectiveDisabled}
          required={props.required ?? (fieldCtx?.required || undefined)}
          aria-invalid={effectiveInvalid || undefined}
          aria-describedby={effectiveDescribedBy}
          className="ui-field__textarea"
          onChange={(e) => {
            setCurrentValue(e.target.value);
            onChange?.(e);
          }}
          {...props}
        />
      </div>
      {(error || helperText) && (
        <span id={hintId} className={error ? 'ui-field__error' : 'ui-field__hint'}>
          {error ?? helperText}
        </span>
      )}
    </div>
  );
});

export interface NumberFieldProps {
  label?: string;
  name?: string;
  required?: boolean;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  helperText?: string;
  error?: string;
  id?: string;
  className?: string;
  style?: import('react').CSSProperties;
}

export const NumberField = forwardRef<HTMLInputElement, NumberFieldProps>(function NumberField(
  {
    label,
    name,
    required,
    value,
    defaultValue = 0,
    onChange,
    min = Number.NEGATIVE_INFINITY,
    max = Number.POSITIVE_INFINITY,
    step = 1,
    disabled = false,
    helperText,
    error,
    id,
    className = '',
    style,
  },
  ref
) {
  const fieldCtx = useFieldContext();
  const generatedId = useId();
  const inputId = id ?? fieldCtx?.controlId ?? generatedId;
  const hintId = `${inputId}-hint`;
  const effectiveDisabled = disabled || Boolean(fieldCtx?.disabled);
  const effectiveInvalid = Boolean(error) || Boolean(fieldCtx?.invalid);
  const effectiveDescribedBy = [
    fieldCtx?.describedBy,
    error || helperText ? hintId : undefined,
  ]
    .filter(Boolean)
    .join(' ') || undefined;
  const initialRef = useRef(defaultValue);
  const inputRef = useRef<HTMLInputElement>(null);
  const [current, setCurrent] = useControllableState({
    value,
    defaultValue,
    onChange,
  });
  const [draft, setDraft] = useState<string | null>(null);

  useFormReset(inputRef, () => {
    setDraft(null);
    setCurrent(initialRef.current);
  });

  const clamp = (n: number) => {
    const rounded = Number(n.toFixed(6));
    return Math.min(max, Math.max(min, rounded));
  };

  const commitDraft = (raw: string) => {
    setDraft(null);
    const normalized = raw.trim().replace(',', '.');
    if (normalized === '' || normalized === '-') return;
    const parsed = Number(normalized);
    if (!Number.isNaN(parsed)) {
      setCurrent(clamp(parsed));
    }
  };

  return (
    <div className={`ui-field ${className}`.trim()} style={style}>
      {label && (
        <label htmlFor={inputId} className="ui-field__label">
          {label}
        </label>
      )}
      <div
        className={`ui-field__control ${effectiveInvalid ? 'ui-field__control--error' : ''} ${
          effectiveDisabled ? 'ui-field__control--disabled' : ''
        }`.trim()}
      >
        <input
          ref={mergeRefs(inputRef, ref)}
          id={inputId}
          name={name}
          required={required ?? (fieldCtx?.required || undefined)}
          type="text"
          inputMode="decimal"
          role="spinbutton"
          aria-valuenow={current}
          aria-valuemin={Number.isFinite(min) ? min : undefined}
          aria-valuemax={Number.isFinite(max) ? max : undefined}
          value={draft !== null ? draft : String(current)}
          disabled={effectiveDisabled}
          aria-invalid={effectiveInvalid || undefined}
          aria-describedby={effectiveDescribedBy}
          className="ui-field__input tabular-nums"
          onChange={(e) => {
            const raw = e.target.value;
            if (/^-?[0-9.,]*$/.test(raw)) {
              setDraft(raw);
              const parsed = Number(raw.replace(',', '.'));
              if (raw !== '' && raw !== '-' && !Number.isNaN(parsed)) {
                setCurrent(clamp(parsed));
              }
            }
          }}
          onBlur={() => draft !== null && commitDraft(draft)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              setDraft(null);
              setCurrent(clamp(current + step));
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              setDraft(null);
              setCurrent(clamp(current - step));
            }
          }}
        />
        <div className="ui-number-steppers">
          <button
            type="button"
            className="ui-number-step"
            aria-label={`Decrease ${label}`}
            disabled={disabled || current <= min}
            onClick={() => {
              setDraft(null);
              setCurrent(clamp(current - step));
            }}
          >
            <Minus size={13} />
          </button>
          <button
            type="button"
            className="ui-number-step"
            aria-label={`Increase ${label}`}
            disabled={disabled || current >= max}
            onClick={() => {
              setDraft(null);
              setCurrent(clamp(current + step));
            }}
          >
            <Plus size={13} />
          </button>
        </div>
      </div>
      {(error || helperText) && (
        <span id={hintId} className={error ? 'ui-field__error' : 'ui-field__hint'}>
          {error ?? helperText}
        </span>
      )}
    </div>
  );
});
