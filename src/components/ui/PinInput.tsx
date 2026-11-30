'use client';
import { forwardRef, useId, useRef, type ClipboardEvent, type KeyboardEvent } from 'react';
import { isComposingEvent } from './core/overlayStack';
import { useControllableState } from './core/useControllableState';
import { useFormReset } from './core/useFormReset';
import { mergeRefs } from './core/mergeRefs';
import { useFieldContext } from './core/fieldContext';

export interface PinInputProps {
  label?: string;
  name?: string;
  length?: number;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onComplete?: (value: string) => void;
  masked?: boolean;
  error?: string;
  disabled?: boolean;
  className?: string;
  style?: import('react').CSSProperties;
}

export const PinInput = forwardRef<HTMLInputElement, PinInputProps>(function PinInput(
  {
    label,
    name,
    length = 6,
    value,
    defaultValue = '',
    onChange,
    onComplete,
    masked = false,
    error,
    disabled = false,
    className = '',
    style,
  },
  ref
) {
  const fieldCtx = useFieldContext();
  const effectiveDisabled = disabled || Boolean(fieldCtx?.disabled);
  const effectiveInvalid = Boolean(error) || Boolean(fieldCtx?.invalid);
  const initialRef = useRef(defaultValue);
  const [current, setCurrent] = useControllableState({
    value,
    defaultValue,
    onChange,
  });
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const baseId = useId();
  const firstInputId = fieldCtx?.controlId ?? `${baseId}-0`;
  const errorId = `${baseId}-error`;
  const effectiveDescribedBy =
    [fieldCtx?.describedBy, error ? errorId : undefined].filter(Boolean).join(' ') || undefined;

  useFormReset(wrapRef, () => setCurrent(initialRef.current));

  const chars = Array.from({ length }, (_, idx) => current[idx] ?? '');

  const commit = (nextChars: string[]) => {
    const joined = nextChars.join('').slice(0, length);
    setCurrent(joined);
    if (joined.length === length) {
      onComplete?.(joined);
    }
  };

  const handleDigitChange = (idx: number, raw: string) => {
    const clean = raw.replace(/[^a-zA-Z0-9]/g, '');
    if (!clean) return;
    const next = [...chars];
    next[idx] = clean[clean.length - 1];
    commit(next);
    if (idx < length - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (isComposingEvent(event)) return;
    if (event.key === 'Backspace') {
      event.preventDefault();
      const next = [...chars];
      if (next[idx]) {
        next[idx] = '';
        commit(next);
      } else if (idx > 0) {
        next[idx - 1] = '';
        commit(next);
        inputRefs.current[idx - 1]?.focus();
      }
    } else if (event.key === 'ArrowLeft' && idx > 0) {
      event.preventDefault();
      inputRefs.current[idx - 1]?.focus();
    } else if (event.key === 'ArrowRight' && idx < length - 1) {
      event.preventDefault();
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    if (effectiveDisabled) return;
    const pasted = event.clipboardData
      .getData('text')
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, length);
    if (!pasted) return;
    const next = Array.from({ length }, (_, i) => pasted[i] ?? '');
    commit(next);
    const focusIdx = Math.min(pasted.length, length - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  return (
    <div ref={wrapRef} className={`ui-field ${className}`.trim()} style={style}>
      {label && (
        <label htmlFor={firstInputId} className="ui-field__label">
          {label}
        </label>
      )}
      {name && <input type="hidden" name={name} value={current} />}
      <div className="ui-pin-group" role="group" aria-label={label ?? 'Verification code'}>
        {chars.map((char, idx) => (
          <input
            key={idx}
            ref={
              idx === 0
                ? mergeRefs((el) => {
                    inputRefs.current[0] = el;
                  }, ref)
                : (el) => {
                    inputRefs.current[idx] = el;
                  }
            }
            id={idx === 0 ? firstInputId : `${baseId}-${idx}`}
            type={masked ? 'password' : 'text'}
            inputMode="numeric"
            autoComplete={idx === 0 ? 'one-time-code' : 'off'}
            maxLength={2}
            disabled={effectiveDisabled}
            value={char}
            aria-label={`${label ?? 'Code'} character ${idx + 1}`}
            aria-invalid={effectiveInvalid || undefined}
            aria-describedby={effectiveDescribedBy}
            className={`ui-pin-cell tabular-nums ${effectiveInvalid ? 'ui-pin-cell--error' : ''}`.trim()}
            onChange={(e) => handleDigitChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            onPaste={handlePaste}
          />
        ))}
      </div>
      {error && (
        <span id={errorId} className="ui-field__error">
          {error}
        </span>
      )}
    </div>
  );
});
