'use client';
import {
  cloneElement,
  forwardRef,
  isValidElement,
  useId,
  useMemo,
  type FieldsetHTMLAttributes,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react';
import { AlertCircle } from 'lucide-react';
import { useMosaicLocale } from './core/i18n';
import { FieldContext, type FieldContextValue } from './core/fieldContext';

export interface FieldProps {
  label: string;
  htmlFor?: string;
  description?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  children: ReactNode;
  className?: string;
  style?: import('react').CSSProperties;
}

/**
 * Accessible form field wrapper that automatically wires `id`, `aria-describedby`,
 * `aria-invalid`, and `aria-required` onto a single child control (works cleanly with
 * React Hook Form, Zod, and React 19 `useActionState`).
 */
export function Field({
  label,
  htmlFor,
  description,
  error,
  required = false,
  disabled = false,
  children,
  className = '',
  style,
}: FieldProps) {
  const autoId = useId();
  const controlId = htmlFor ?? autoId;
  const descId = description ? `${controlId}-desc` : undefined;
  const errId = error ? `${controlId}-err` : undefined;
  const describedBy = [descId, errId].filter(Boolean).join(' ') || undefined;

  const ctxValue = useMemo<FieldContextValue>(
    () => ({
      controlId,
      describedBy,
      invalid: Boolean(error),
      required,
      disabled,
    }),
    [controlId, describedBy, disabled, error, required],
  );

  const enhancedChild = isValidElement(children) && typeof children.type === 'string'
    ? cloneElement(
        children as ReactElement<{
          id?: string;
          'aria-describedby'?: string;
          'aria-invalid'?: boolean;
          'aria-required'?: boolean;
          disabled?: boolean;
        }>,
        {
          id: (children.props as { id?: string }).id ?? controlId,
          'aria-describedby': [
            (children.props as { 'aria-describedby'?: string })['aria-describedby'],
            describedBy,
          ]
            .filter(Boolean)
            .join(' ') || undefined,
          'aria-invalid': error ? true : (children.props as { 'aria-invalid'?: boolean })['aria-invalid'],
          'aria-required': required || (children.props as { 'aria-required'?: boolean })['aria-required'],
          ...(disabled ? { disabled: true } : {}),
        },
      )
    : children;

  return (
    <FieldContext.Provider value={ctxValue}>
      <div className={`ui-field ${className}`.trim()} style={style} data-invalid={error ? 'true' : undefined}>
        <label htmlFor={controlId} className="ui-field__label">
          <span>{label}</span>
          {required && (
            <span className="ui-field__required" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {description && (
          <span id={descId} className="ui-field__hint">
            {description}
          </span>
        )}
        {enhancedChild}
        {error && (
          <span id={errId} role="alert" className="ui-field__error">
            {error}
          </span>
        )}
      </div>
    </FieldContext.Provider>
  );
}

export interface FieldsetProps extends FieldsetHTMLAttributes<HTMLFieldSetElement> {
  legend: string;
  description?: string;
  children: ReactNode;
}

/**
 * Semantic `<fieldset>` + `<legend>` container for grouping related form fields and radio/checkbox sets.
 */
export const Fieldset = forwardRef<HTMLFieldSetElement, FieldsetProps>(function Fieldset(
  { legend, description, children, className = '', ...props },
  ref,
) {
  return (
    <fieldset ref={ref} className={`ui-fieldset ${className}`.trim()} {...props}>
      <legend className="ui-fieldset__legend">{legend}</legend>
      {description && <p className="ui-fieldset__desc">{description}</p>}
      <div className="ui-fieldset__body">{children}</div>
    </fieldset>
  );
});

export interface FormErrorItem {
  fieldId?: string;
  label?: string;
  message: string;
}

export interface FormErrorSummaryProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  errors: readonly FormErrorItem[];
}

/**
 * Accessible error summary banner (`role="alert"`) that lists validation issues and
 * jumps focus directly to the offending field when clicked.
 */
export const FormErrorSummary = forwardRef<HTMLDivElement, FormErrorSummaryProps>(
  function FormErrorSummary({ title, errors = [], className = '', ...props }, ref) {
    const { locale } = useMosaicLocale();
    if (!errors || errors.length === 0) return null;

    const resolvedTitle =
      title ??
      (locale === 'vi'
        ? `Vui lòng kiểm tra lại ${errors.length} trường thông tin`
        : `Please fix ${errors.length} ${errors.length === 1 ? 'issue' : 'issues'} before continuing`);

    const focusField = (fieldId?: string) => {
      if (!fieldId || typeof document === 'undefined') return;
      const target = document.getElementById(fieldId);
      if (target) {
        target.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
        target.focus();
      }
    };

    return (
      <div
        ref={ref}
        role="alert"
        tabIndex={-1}
        className={`ui-form-errors ${className}`.trim()}
        {...props}
      >
        <div className="ui-form-errors__header">
          <AlertCircle size={16} aria-hidden="true" />
          <strong>{resolvedTitle}</strong>
        </div>
        <ul className="ui-form-errors__list">
          {errors.map((err, idx) => (
            <li key={`${err.fieldId ?? 'err'}-${idx}`}>
              {err.fieldId ? (
                <button
                  type="button"
                  className="ui-form-errors__link"
                  onClick={() => focusField(err.fieldId)}
                >
                  {err.label ? `${err.label}: ` : ''}
                  {err.message}
                </button>
              ) : (
                <span>
                  {err.label ? `${err.label}: ` : ''}
                  {err.message}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  },
);
