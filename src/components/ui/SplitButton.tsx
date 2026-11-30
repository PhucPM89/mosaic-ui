'use client';
import { forwardRef, type CSSProperties } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button, type ButtonSize } from './Button';
import { DropdownMenu, type MenuItem } from './DropdownMenu';

export interface SplitButtonProps {
  label: string;
  onPrimaryClick: () => void;
  menuItems: readonly MenuItem[];
  variant?: 'primary' | 'secondary';
  size?: ButtonSize;
  disabled?: boolean;
  menuAriaLabel?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Primary action button paired with an attached `DropdownMenu` trigger for secondary commands.
 */
export const SplitButton = forwardRef<HTMLDivElement, SplitButtonProps>(function SplitButton(
  {
    label,
    onPrimaryClick,
    menuItems,
    variant = 'primary',
    size = 'md',
    disabled = false,
    menuAriaLabel = 'More options',
    className = '',
    style,
  },
  ref,
) {
  return (
    <div ref={ref} role="group" aria-label={label} className={`ui-btn-group ${className}`.trim()} style={style}>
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
});
