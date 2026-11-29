'use client';
import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react';
import { Check, ChevronDown, Copy } from 'lucide-react';
import { DropdownMenu, type MenuItem } from './DropdownMenu';
import { Slot } from './core/Slot';
import { useClipboard } from './core/hooks';
import { useMosaicLocale } from './core/i18n';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'soft'
  | 'outline'
  | 'ghost'
  | 'destructive'
  | 'link';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * Visual emphasis level.
   * EN: Use one `primary` button per section; pair with `secondary`, `soft`, `outline`, `ghost`, `destructive`, or `link`.
   * VI: Chỉ nên dùng 1 nút `primary` trong mỗi vùng nội dung; kết hợp với `secondary`, `soft`, `outline`, `ghost`, `destructive` hoặc `link`.
   */
  variant?: ButtonVariant;
  /** Button height and padding scale (`sm` = 32px, `md` = 38px, `lg` = 44px). */
  size?: ButtonSize;
  /** Shows an inline spinner, locks interaction, and sets `aria-busy="true"`. */
  loading?: boolean;
  /** Renders props and styling onto the single child element (e.g. Router `<Link>` or `<a>`). */
  asChild?: boolean;
  /** Optional leading icon slot. */
  leftIcon?: ReactNode;
  /** Optional trailing icon slot. */
  rightIcon?: ReactNode;
}

/**
 * Standard action trigger button (React 18/19 `forwardRef` + `asChild` compatible).
 * EN: Triggers an action or wraps a navigation link via `asChild` with consistent sizing and focus states.
 * VI: Nút kích hoạt hành động hỗ trợ `forwardRef` và `asChild` (dùng với Router Link / thẻ `<a>`).
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    asChild = false,
    leftIcon,
    rightIcon,
    children,
    className = '',
    type = 'button',
    ...props
  },
  ref
) {
  const isDisabled = disabled || loading;
  const classes = `ui-btn ui-btn--${variant} ui-btn--${size} ${className}`.trim();

  if (asChild) {
    return (
      <Slot
        ref={ref as never}
        aria-disabled={isDisabled || undefined}
        aria-busy={loading || undefined}
        className={classes}
        {...props}
      >
        {children}
      </Slot>
    );
  }

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={classes}
      {...props}
    >
      {loading ? <span className="ui-spinner" aria-hidden="true" /> : leftIcon}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
});

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Required accessible label for screen readers since no visible text is rendered. */
  'aria-label': string;
  icon: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

/**
 * Compact icon-only button with mandatory `aria-label` (React 18/19 `forwardRef` compatible).
 * EN: Ideal for toolbars and table row actions; pair with `<Tooltip>` for mouse discoverability.
 * VI: Nút chỉ hiển thị biểu tượng (bắt buộc có `aria-label`), phù hợp cho toolbar hoặc thao tác theo dòng.
 */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    icon,
    variant = 'secondary',
    size = 'md',
    loading = false,
    disabled = false,
    className = '',
    type = 'button',
    ...props
  },
  ref
) {
  const isDisabled = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`ui-btn ui-btn--icon ui-btn--${variant} ui-btn--${size} ${className}`.trim()}
      {...props}
    >
      {loading ? <span className="ui-spinner" aria-hidden="true" /> : icon}
    </button>
  );
});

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

export interface SplitButtonProps {
  label: string;
  onPrimaryClick: () => void;
  menuItems: readonly MenuItem[];
  variant?: 'primary' | 'secondary';
  size?: ButtonSize;
  disabled?: boolean;
  menuAriaLabel?: string;
}

export function SplitButton({
  label,
  onPrimaryClick,
  menuItems,
  variant = 'primary',
  size = 'md',
  disabled = false,
  menuAriaLabel = 'More options',
}: SplitButtonProps) {
  return (
    <div role="group" aria-label={label} className="ui-btn-group">
      <Button variant={variant} size={size} disabled={disabled} onClick={onPrimaryClick}>
        {label}
      </Button>
      <DropdownMenu
        align="end"
        ariaLabel={menuAriaLabel}
        items={menuItems}
        trigger={(props) => (
          <button
            type="button"
            disabled={disabled}
            aria-label={menuAriaLabel}
            className={`ui-btn ui-btn--icon ui-btn--${variant} ui-btn--${size} ui-split-btn__arrow`.trim()}
            {...props}
          >
            <ChevronDown size={15} aria-hidden="true" />
          </button>
        )}
      />
    </div>
  );
}

export function ButtonGroup({
  children,
  ariaLabel,
}: {
  children: ReactNode;
  ariaLabel?: string;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className="ui-btn-group">
      {children}
    </div>
  );
}

export interface CopyButtonProps {
  value: string;
  label?: string;
  copiedLabel?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function CopyButton({
  value,
  label,
  copiedLabel,
  variant = 'secondary',
  size = 'sm',
}: CopyButtonProps) {
  const { messages } = useMosaicLocale();
  const { copy, copied } = useClipboard();

  return (
    <Button
      variant={variant}
      size={size}
      leftIcon={copied ? <Check size={14} /> : <Copy size={14} />}
      onClick={() => copy(value)}
    >
      {copied ? (copiedLabel ?? messages.copied) : (label ?? messages.copy)}
    </Button>
  );
}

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
}

export function ToggleGroup<T extends string>({
  ariaLabel,
  options = [],
  value = [],
  onChange,
  size = 'sm',
}: ToggleGroupProps<T>) {
  const toggle = (itemVal: T) => {
    if (value.includes(itemVal)) {
      onChange(value.filter((v) => v !== itemVal));
    } else {
      onChange([...value, itemVal]);
    }
  };

  return (
    <div role="group" aria-label={ariaLabel} className="ui-btn-group">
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
}

export function HoldToConfirmButton({
  label,
  holdingLabel,
  holdDurationMs = 950,
  onConfirm,
  size = 'md',
  disabled = false,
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
      className={`ui-btn ui-btn--destructive ui-btn--${size} ui-hold-btn`.trim()}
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
}

export function FileTriggerButton({
  label,
  accept,
  multiple = false,
  onFilesSelected,
  variant = 'secondary',
  size = 'md',
  leftIcon,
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
        leftIcon={leftIcon}
        onClick={() => inputRef.current?.click()}
      >
        {label}
      </Button>
    </>
  );
}
