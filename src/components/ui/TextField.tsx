import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes,
} from 'react';
import { Eye, EyeOff, Minus, Plus, X } from 'lucide-react';
import { useControllableState } from './core/useControllableState';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  ref?: Ref<HTMLInputElement>;
  label: string;
  helperText?: string;
  error?: string;
  prefix?: ReactNode;
  suffix?: ReactNode;
  clearable?: boolean;
  onClear?: () => void;
}

export function TextField({
  ref,
  label,
  helperText,
  error,
  prefix,
  suffix,
  clearable = false,
  onClear,
  value,
  maxLength,
  disabled = false,
  type = 'text',
  id,
  onKeyDown,
  ...props
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = `${inputId}-hint`;
  const [revealed, setRevealed] = useState(false);
  const hasValue = typeof value === 'string' && value.length > 0;
  const isPassword = type === 'password';
  const effectiveType = isPassword ? (revealed ? 'text' : 'password') : type;

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape' && clearable && hasValue && !disabled && onClear) {
      e.stopPropagation();
      onClear();
    }
    onKeyDown?.(e);
  };

  return (
    <div className="ui-field">
      <div className="ui-field__header">
        <label htmlFor={inputId} className="ui-field__label">
          {label}
        </label>
        {typeof maxLength === 'number' && typeof value === 'string' && (
          <span className="ui-field__counter">
            {value.length}/{maxLength}
          </span>
        )}
      </div>
      <div
        className={`ui-field__control ${error ? 'ui-field__control--error' : ''} ${
          disabled ? 'ui-field__control--disabled' : ''
        }`.trim()}
      >
        {prefix && <span className="ui-field__affix">{prefix}</span>}
        <input
          ref={ref}
          id={inputId}
          type={effectiveType}
          value={value}
          maxLength={maxLength}
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error || helperText ? hintId : undefined}
          className="ui-field__input"
          onKeyDown={handleKeyDown}
          {...props}
        />
        {clearable && hasValue && !disabled && (
          <button
            type="button"
            aria-label={`Clear ${label}`}
            className="ui-field__clear"
            onClick={onClear}
          >
            <X size={14} />
          </button>
        )}
        {isPassword && !disabled && (
          <button
            type="button"
            aria-label={revealed ? `Hide ${label}` : `Show ${label}`}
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
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  ref?: Ref<HTMLTextAreaElement>;
  label: string;
  helperText?: string;
  error?: string;
  autoResize?: boolean;
}

export function Textarea({
  ref,
  label,
  helperText,
  error,
  value,
  maxLength,
  disabled = false,
  autoResize = true,
  rows = 3,
  id,
  ...props
}: TextareaProps) {
  const generatedId = useId();
  const areaId = id ?? generatedId;
  const hintId = `${areaId}-hint`;
  const innerRef = useRef<HTMLTextAreaElement | null>(null);

  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el || !autoResize) return;
    el.style.height = 'auto';
    if (el.scrollHeight > 0) {
      el.style.height = `${Math.min(240, el.scrollHeight)}px`;
    }
  }, [autoResize, value]);

  return (
    <div className="ui-field">
      <div className="ui-field__header">
        <label htmlFor={areaId} className="ui-field__label">
          {label}
        </label>
        {typeof maxLength === 'number' && typeof value === 'string' && (
          <span className="ui-field__counter">
            {value.length}/{maxLength}
          </span>
        )}
      </div>
      <div
        className={`ui-field__control ui-field__control--textarea ${
          error ? 'ui-field__control--error' : ''
        } ${disabled ? 'ui-field__control--disabled' : ''}`.trim()}
      >
        <textarea
          ref={(node) => {
            innerRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref && 'current' in ref) (ref as { current: HTMLTextAreaElement | null }).current = node;
          }}
          id={areaId}
          rows={rows}
          value={value}
          maxLength={maxLength}
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error || helperText ? hintId : undefined}
          className="ui-field__textarea"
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
}

export interface NumberFieldProps {
  label: string;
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
}

export function NumberField({
  label,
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
}: NumberFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = `${inputId}-hint`;
  const [current, setCurrent] = useControllableState({
    value,
    defaultValue,
    onChange,
  });

  const clamp = (n: number) => Math.min(max, Math.max(min, n));

  return (
    <div className="ui-field">
      <label htmlFor={inputId} className="ui-field__label">
        {label}
      </label>
      <div
        className={`ui-field__control ${error ? 'ui-field__control--error' : ''} ${
          disabled ? 'ui-field__control--disabled' : ''
        }`.trim()}
      >
        <input
          id={inputId}
          type="number"
          value={current}
          min={Number.isFinite(min) ? min : undefined}
          max={Number.isFinite(max) ? max : undefined}
          step={step}
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error || helperText ? hintId : undefined}
          className="ui-field__input tabular-nums"
          onChange={(e) => {
            const parsed = Number(e.target.value);
            if (!Number.isNaN(parsed)) {
              setCurrent(clamp(parsed));
            }
          }}
        />
        <div className="ui-number-steppers">
          <button
            type="button"
            className="ui-number-step"
            aria-label={`Decrease ${label}`}
            disabled={disabled || current <= min}
            onClick={() => setCurrent(clamp(current - step))}
          >
            <Minus size={13} />
          </button>
          <button
            type="button"
            className="ui-number-step"
            aria-label={`Increase ${label}`}
            disabled={disabled || current >= max}
            onClick={() => setCurrent(clamp(current + step))}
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
}
