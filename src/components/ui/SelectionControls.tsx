'use client';
import { forwardRef, useEffect, useId, useRef, type ReactElement, type Ref } from 'react';
import { Check, Minus } from 'lucide-react';
import { mergeRefs } from './core/mergeRefs';
import { useControllableState } from './core/useControllableState';
import { useFormReset } from './core/useFormReset';
import { useFieldContext } from './core/fieldContext';

export interface CheckboxProps {
  id?: string;
  label: string;
  name?: string;
  value?: string;
  ariaLabel?: string;
  description?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
  className?: string;
  style?: import('react').CSSProperties;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  {
    id: idProp,
    label,
    name,
    value,
    ariaLabel,
    description,
    checked,
    defaultChecked = false,
    indeterminate = false,
    disabled = false,
    onChange,
    className = '',
    style,
  },
  ref
) {
  const fieldCtx = useFieldContext();
  const effectiveDisabled = disabled || Boolean(fieldCtx?.disabled);
  const initialRef = useRef(defaultChecked);
  const [isChecked, setIsChecked] = useControllableState<boolean>({
    value: checked,
    defaultValue: defaultChecked,
    onChange,
  });
  const inputRef = useRef<HTMLInputElement>(null);
  const autoId = useId();
  const id = idProp ?? fieldCtx?.controlId ?? autoId;

  useFormReset(inputRef, () => setIsChecked(initialRef.current));

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  const active = isChecked || indeterminate;

  return (
    <label
      htmlFor={id}
      className={`ui-check-row ${effectiveDisabled ? 'ui-check-row--disabled' : ''} ${className}`.trim()}
      style={style}
    >
      <input
        ref={mergeRefs(inputRef, ref)}
        id={id}
        name={name}
        value={value}
        type="checkbox"
        aria-label={ariaLabel}
        aria-invalid={fieldCtx?.invalid || undefined}
        aria-describedby={fieldCtx?.describedBy}
        checked={isChecked}
        disabled={effectiveDisabled}
        aria-checked={indeterminate ? 'mixed' : isChecked}
        onChange={(e) => setIsChecked(e.target.checked)}
        className="ui-check-input"
      />
      <span className={`ui-checkbox ${active ? 'ui-checkbox--checked' : ''}`.trim()} aria-hidden="true">
        {indeterminate ? <Minus size={12} strokeWidth={2.5} /> : isChecked ? <Check size={12} strokeWidth={2.5} /> : null}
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
  id?: string;
  label: string;
  name?: string;
  value?: string;
  description?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
  className?: string;
  style?: import('react').CSSProperties;
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  {
    id: idProp,
    label,
    name,
    value,
    description,
    checked,
    defaultChecked = false,
    disabled = false,
    onChange,
    className = '',
    style,
  },
  ref
) {
  const initialRef = useRef(defaultChecked);
  const [isChecked, setIsChecked] = useControllableState<boolean>({
    value: checked,
    defaultValue: defaultChecked,
    onChange,
  });
  const fieldCtx = useFieldContext();
  const effectiveDisabled = disabled || Boolean(fieldCtx?.disabled);
  const inputRef = useRef<HTMLInputElement>(null);
  const autoId = useId();
  const id = idProp ?? fieldCtx?.controlId ?? autoId;

  useFormReset(inputRef, () => setIsChecked(initialRef.current));

  return (
    <label
      htmlFor={id}
      className={`ui-check-row ${effectiveDisabled ? 'ui-check-row--disabled' : ''} ${className}`.trim()}
      style={style}
    >
      <input
        ref={mergeRefs(inputRef, ref)}
        id={id}
        name={name}
        value={value}
        type="checkbox"
        role="switch"
        checked={isChecked}
        disabled={effectiveDisabled}
        aria-invalid={fieldCtx?.invalid || undefined}
        aria-describedby={fieldCtx?.describedBy}
        onChange={(e) => setIsChecked(e.target.checked)}
        className="ui-check-input"
      />
      <span className={`ui-switch ${isChecked ? 'ui-switch--checked' : ''}`.trim()} aria-hidden="true">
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
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  className?: string;
  style?: import('react').CSSProperties;
}

function RadioGroupInner<T extends string>(
  {
    name,
    ariaLabel,
    options = [],
    value,
    defaultValue,
    onChange,
    className = '',
    style,
  }: RadioGroupProps<T>,
  ref: Ref<HTMLDivElement>
) {
  const fallbackVal = (defaultValue ?? options[0]?.value ?? '') as T;
  const initialRef = useRef<T>(fallbackVal);
  const [selected, setSelected] = useControllableState<T>({
    value,
    defaultValue: fallbackVal,
    onChange,
  });
  const groupRef = useRef<HTMLDivElement>(null);

  useFormReset(groupRef, () => setSelected(initialRef.current));

  return (
    <div ref={mergeRefs(groupRef, ref)} role="radiogroup" aria-label={ariaLabel} className={`ui-radio-group ${className}`.trim()} style={style}>
      {options.map((opt) => {
        const checked = opt.value === selected;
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
              onChange={() => setSelected(opt.value)}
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
