'use client';
import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { Button, type ButtonSize, type ButtonVariant } from './Button';
import { useMosaicLocale } from './core/i18n';

export interface ToggleButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
  size?: ButtonSize;
  leftIcon?: ReactNode;
}

/**
 * Stateful toggle button using `aria-pressed`.
 * EN: Represents an on/off action such as pinning, bold formatting, or filter locking.
 * VI: Nút bật/tắt trạng thái dùng `aria-pressed`, phù hợp cho ghim, lọc nhanh hoặc thanh định dạng.
 */
export const ToggleButton = forwardRef<HTMLButtonElement, ToggleButtonProps>(function ToggleButton(
  { pressed, onPressedChange, size = 'sm', leftIcon, children, className = '', ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={pressed}
      className={`ui-btn ui-btn--toggle ui-btn--${size} ${
        pressed ? 'ui-btn--toggle-active' : ''
      } ${className}`.trim()}
      onClick={() => onPressedChange(!pressed)}
      {...props}
    >
      {leftIcon}
      <span>{children}</span>
    </button>
  );
});

export interface ToggleGroupOption<T extends string> {
  value: T;
  label: ReactNode;
  ariaLabel?: string;
}

export interface ToggleGroupProps<T extends string> {
  ariaLabel: string;
  options: readonly ToggleGroupOption<T>[];
  value: readonly T[];
  onChange: (next: T[]) => void;
  size?: ButtonSize;
  className?: string;
  style?: CSSProperties;
}

export function ToggleGroup<T extends string>({
  ariaLabel,
  options = [],
  value = [],
  onChange,
  size = 'sm',
  className = '',
  style,
}: ToggleGroupProps<T>) {
  const toggle = (itemVal: T) => {
    if (value.includes(itemVal)) {
      onChange(value.filter((v) => v !== itemVal));
    } else {
      onChange([...value, itemVal]);
    }
  };

  return (
    <div role="group" aria-label={ariaLabel} className={`ui-btn-group ${className}`.trim()} style={style}>
      {options.map((opt) => {
        const pressed = value.includes(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            aria-label={opt.ariaLabel}
            aria-pressed={pressed}
            className={`ui-btn ui-btn--toggle ui-btn--${size} ${
              pressed ? 'ui-btn--toggle-active' : ''
            }`.trim()}
            onClick={() => toggle(opt.value)}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export interface HoldToConfirmButtonProps {
  label: string;
  holdingLabel?: string;
  holdDurationMs?: number;
  onConfirm: () => void;
  size?: ButtonSize;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function HoldToConfirmButton({
  label,
  holdingLabel,
  holdDurationMs = 950,
  onConfirm,
  size = 'md',
  disabled = false,
  className = '',
  style,
}: HoldToConfirmButtonProps) {
  const { messages } = useMosaicLocale();
  const resolvedHoldingLabel = holdingLabel ?? messages.keepHolding;
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const firedRef = useRef(false);

  const stop = () => {
    setHolding(false);
    setProgress(0);
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const start = () => {
    if (disabled) return;
    firedRef.current = false;
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now: number) => {
      const pct = Math.min(100, ((now - startRef.current) / holdDurationMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        if (!firedRef.current) {
          firedRef.current = true;
          onConfirm();
        }
        stop();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => stop, []);

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={holding ? holdingLabel : label}
      className={`ui-btn ui-btn--destructive ui-btn--${size} ui-hold-btn ${className}`.trim()}
      style={style}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') stop();
      }}
    >
      <span
        aria-hidden="true"
        className="ui-hold-btn__fill"
        style={{ width: `${progress}%` }}
      />
      <span style={{ position: 'relative', zIndex: 1 }}>
        {holding ? resolvedHoldingLabel : label}
      </span>
    </button>
  );
}

export interface FileTriggerButtonProps {
  label: string;
  accept?: string;
  multiple?: boolean;
  onFilesSelected: (files: File[]) => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function FileTriggerButton({
  label,
  accept,
  multiple = false,
  onFilesSelected,
  variant = 'secondary',
  size = 'md',
  leftIcon,
  className,
  style,
}: FileTriggerButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        style={{ display: 'none' }}
        onChange={(e) => {
          const files = e.target.files ? Array.from(e.target.files) : [];
          if (files.length > 0) onFilesSelected(files);
          e.target.value = '';
        }}
      />
      <Button
        variant={variant}
        size={size}
        className={className}
        style={style}
        leftIcon={leftIcon}
        onClick={() => inputRef.current?.click()}
      >
        {label}
      </Button>
    </>
  );
}
