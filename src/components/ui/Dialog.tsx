'use client';
import { useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';
import { Portal } from './core/Portal';
import { useFocusTrap, useScrollLock } from './core/useFocusTrap';
import { usePresence } from './core/usePresence';
import { useMosaicLocale } from './core/i18n';

export interface DialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  variant?: 'modal' | 'drawer';
}

export function Dialog({
  open,
  title,
  onClose,
  children,
  footer,
  variant = 'modal',
}: DialogProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const { mounted, state } = usePresence(open, 170);
  const { messages } = useMosaicLocale();

  useFocusTrap(panelRef, mounted && open, onClose);
  useScrollLock(mounted);

  if (!mounted) return null;

  return (
    <Portal>
      <div
        data-state={state}
        className={`ui-backdrop ${variant === 'drawer' ? 'ui-backdrop--drawer' : ''}`.trim()}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          data-state={state}
          className={variant === 'drawer' ? 'ui-drawer' : 'ui-dialog'}
        >
          <div>
            <div className="ui-dialog__header">
              <h3 id={titleId} className="ui-dialog__title">
                {title}
              </h3>
              <Button
                variant="ghost"
                size="sm"
                aria-label={messages.closeDialog}
                onClick={onClose}
                leftIcon={<X size={16} />}
              >
                {messages.dismiss}
              </Button>
            </div>
            <div className="ui-dialog__body">{children}</div>
          </div>
          {footer && <div className="ui-dialog__footer">{footer}</div>}
        </div>
      </div>
    </Portal>
  );
}
