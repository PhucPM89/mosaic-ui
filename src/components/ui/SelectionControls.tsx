'use client';
import { forwardRef, useEffect, useId, useRef, type ReactElement, type Ref } from 'react';
import { Check, Minus } from 'lucide-react';
import { mergeRefs } from './core/mergeRefs';

export interface CheckboxProps {
  label: string;
  name?: string;
  value?: string;
  ariaLabel?: string;
  description?: string;
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  {
    label,
    name,
    value,
    ariaLabel,
    description,
    checked,
    indeterminate = false,
    disabled = false,
    onChange,
  },
  ref
) {
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  const active = checked || indeterminate;

  return (
    <label
      htmlFor={id}
      className={`ui-check-row ${disabled ? 'ui-check-row--disabled' : ''}`.trim()}
    >
      <input
        ref={mergeRefs(inputRef, ref)}
        id={id}
        name={name}
        value={value}
        type="checkbox"
        aria-label={ariaLabel}
        checked={checked}
        disabled={disabled}
        aria-checked={indeterminate ? 'mixed' : checked}
        onChange={(e) => onChange(e.target.checked)}
        className="ui-check-input"
      />
      <span className={`ui-checkbox ${active ? 'ui-checkbox--checked' : ''}`.trim()} aria-hidden="true">
        {indeterminate ? <Minus size={12} strokeWidth={2.5} /> : checked ? <Check size={12} strokeWidth={2.5} /> : null}
      </span>
      {(label || description) && (
        <span className="ui-control-text">
          {label && <span className="ui-control-title">{label}</span>}
          {description && <span className="ui-control-desc">{description}</span>}
        </span>
      )}
    </label>
  );
});

export interface SwitchProps {
  label: string;
  name?: string;
  value?: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  {
    label,
    name,
    value,
    description,
    checked,
    disabled = false,
    onChange,
  },
  ref
) {
  const id = useId();

  return (
    <label
      htmlFor={id}
      className={`ui-check-row ${disabled ? 'ui-check-row--disabled' : ''}`.trim()}
    >
      <input
        ref={ref}
        id={id}
        name={name}
        value={value}
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="ui-check-input"
      />
      <span className={`ui-switch ${checked ? 'ui-switch--checked' : ''}`.trim()} aria-hidden="true">
        <span className="ui-switch__thumb" />
      </span>
      <span className="ui-control-text">
        <span className="ui-control-title">{label}</span>
        {description && <span className="ui-control-desc">{description}</span>}
      </span>
    </label>
  );
});

export interface RadioOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps<T extends string> {
  name: string;
  ariaLabel: string;
  options: readonly RadioOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

function RadioGroupInner<T extends string>(
  {
    name,
    ariaLabel,
    options = [],
    value,
    onChange,
  }: RadioGroupProps<T>,
  ref: Ref<HTMLDivElement>
) {
  return (
    <div ref={ref} role="radiogroup" aria-label={ariaLabel} className="ui-radio-group">
      {options.map((opt) => {
        const checked = opt.value === value;
        return (
          <label
            key={opt.value}
            className={`ui-radio-option ${checked ? 'ui-radio-option--checked' : ''} ${
              opt.disabled ? 'ui-radio-option--disabled' : ''
            }`.trim()}
          >
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={checked}
              disabled={opt.disabled}
              onChange={() => onChange(opt.value)}
              className="ui-check-input"
            />
            <span className="ui-radio-dot" aria-hidden="true" />
            <span className="ui-control-text">
              <span className="ui-control-title">{opt.label}</span>
              {opt.description && <span className="ui-control-desc">{opt.description}</span>}
            </span>
          </label>
        );
      })}
    </div>
  );
}

export const RadioGroup = forwardRef(RadioGroupInner) as <T extends string>(
  props: RadioGroupProps<T> & { ref?: Ref<HTMLDivElement> }
) => ReactElement;
