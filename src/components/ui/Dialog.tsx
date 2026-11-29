'use client';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';
import { Portal } from './core/Portal';
import { useMosaicLocale } from './core/i18n';
import { useDialog } from './primitives/useDialog';

export interface DialogProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  variant?: 'modal' | 'drawer' | 'sheet';
}

export function Dialog({
  open,
  title,
  description,
  onClose,
  children,
  footer,
  variant = 'modal',
}: DialogProps) {
  const { messages } = useMosaicLocale();
  const {
    mounted,
    getBackdropProps,
    getDialogProps,
    getTitleProps,
    getDescriptionProps,
    getCloseButtonProps,
  } = useDialog({
    open,
    onClose,
    hasDescription: Boolean(description),
  });

  if (!mounted) return null;

  const backdropClass =
    variant === 'drawer'
      ? 'ui-backdrop ui-backdrop--drawer'
      : variant === 'sheet'
        ? 'ui-backdrop ui-backdrop--sheet'
        : 'ui-backdrop';
  const surfaceClass =
    variant === 'drawer' ? 'ui-drawer' : variant === 'sheet' ? 'ui-sheet' : 'ui-dialog';

  return (
    <Portal>
      <div {...getBackdropProps()} className={backdropClass}>
        <div {...getDialogProps()} className={surfaceClass}>
          {variant === 'sheet' && <div className="ui-sheet__handle" aria-hidden="true" />}
          <div>
            <div className="ui-dialog__header">
              <h3 {...getTitleProps()} className="ui-dialog__title">
                {title}
              </h3>
              <Button
                {...getCloseButtonProps()}
                variant="ghost"
                size="sm"
                aria-label={messages.closeDialog}
                leftIcon={<X size={16} />}
              >
                {messages.dismiss}
              </Button>
            </div>
            {description && (
              <p {...getDescriptionProps()} className="ui-dialog__desc">
                {description}
              </p>
            )}
            <div className="ui-dialog__body">{children}</div>
          </div>
          {footer && <div className="ui-dialog__footer">{footer}</div>}
        </div>
      </div>
    </Portal>
  );
}
