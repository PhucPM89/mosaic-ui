'use client';
import {
  forwardRef,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react';
import { Check, Copy } from 'lucide-react';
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

export function ButtonGroup({
  children,
  ariaLabel,
  className = '',
  style,
}: {
  children: ReactNode;
  ariaLabel?: string;
  className?: string;
  style?: import('react').CSSProperties;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className={`ui-btn-group ${className}`.trim()} style={style}>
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
  className?: string;
  style?: import('react').CSSProperties;
}

export function CopyButton({
  value,
  label,
  copiedLabel,
  variant = 'secondary',
  size = 'sm',
  className,
  style,
}: CopyButtonProps) {
  const { messages } = useMosaicLocale();
  const { copy, copied } = useClipboard();

  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      style={style}
      leftIcon={copied ? <Check size={14} /> : <Copy size={14} />}
      onClick={() => copy(value)}
    >
      {copied ? (copiedLabel ?? messages.copied) : (label ?? messages.copy)}
    </Button>
  );
}
