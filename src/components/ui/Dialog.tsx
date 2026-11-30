'use client';
import {
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { X } from 'lucide-react';
import { Button, type ButtonProps } from './Button';
import { Portal } from './core/Portal';
import { useIsomorphicLayoutEffect } from './core/hooks';
import { Slot } from './core/Slot';
import { useControllableState } from './core/useControllableState';
import { useMosaicLocale } from './core/i18n';
import { useDialog, type UseDialogReturn } from './primitives/useDialog';

export interface DialogProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  variant?: 'modal' | 'drawer' | 'sheet';
  className?: string;
  style?: import('react').CSSProperties;
}

interface DialogCompoundContextValue {
  open: boolean;
  setOpen: (next: boolean) => void;
  dialog: UseDialogReturn;
  registerDescription: () => () => void;
}

const DialogCompoundContext = createContext<DialogCompoundContextValue | null>(null);

function useDialogCompoundContext(component: string) {
  const ctx = useContext(DialogCompoundContext);
  if (!ctx) {
    throw new Error(`<${component}> must be rendered inside <Dialog.Root>.`);
  }
  return ctx;
}

export interface DialogRootProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  closeOnBackdropClick?: boolean;
  children: ReactNode;
}

function DialogRoot({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  closeOnBackdropClick = true,
  children,
}: DialogRootProps) {
  const [open, setOpen] = useControllableState({
    value: controlledOpen,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [descCount, setDescCount] = useState(0);

  const registerDescription = useCallback(() => {
    setDescCount((c) => c + 1);
    return () => setDescCount((c) => Math.max(0, c - 1));
  }, []);

  const dialog = useDialog({
    open,
    onClose: () => setOpen(false),
    closeOnBackdropClick,
    hasDescription: descCount > 0,
  });

  return (
    <DialogCompoundContext.Provider value={{ open, setOpen, dialog, registerDescription }}>
      {children}
    </DialogCompoundContext.Provider>
  );
}

export interface DialogTriggerProps {
  asChild?: boolean;
  children: ReactNode;
}

function DialogTrigger({ asChild = false, children }: DialogTriggerProps) {
  const { open, setOpen } = useDialogCompoundContext('Dialog.Trigger');
  if (asChild && isValidElement(children)) {
    return (
      <Slot
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(e: MouseEvent<HTMLElement>) => {
          if (!e.defaultPrevented) setOpen(true);
        }}
      >
        {children}
      </Slot>
    );
  }
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={() => setOpen(true)}
    >
      {children}
    </button>
  );
}

export interface DialogContentProps {
  variant?: 'modal' | 'drawer' | 'sheet';
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

function DialogContent({ variant = 'modal', className = '', style, children }: DialogContentProps) {
  const { dialog } = useDialogCompoundContext('Dialog.Content');
  if (!dialog.mounted) return null;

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
      <div {...dialog.getBackdropProps()} className={backdropClass}>
        <div
          {...dialog.getDialogProps()}
          className={`${surfaceClass} ${className}`.trim()}
          style={style}
        >
          {variant === 'sheet' && <div className="ui-sheet__handle" aria-hidden="true" />}
          {children}
        </div>
      </div>
    </Portal>
  );
}

function DialogHeader({ className = '', children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={`ui-dialog__header ${className}`.trim()}>
      {children}
    </div>
  );
}

function DialogTitle({ className = '', children, ...rest }: HTMLAttributes<HTMLHeadingElement>) {
  const { dialog } = useDialogCompoundContext('Dialog.Title');
  return (
    <h3 {...rest} {...dialog.getTitleProps()} className={`ui-dialog__title ${className}`.trim()}>
      {children}
    </h3>
  );
}

function DialogDescription({
  className = '',
  children,
  ...rest
}: HTMLAttributes<HTMLParagraphElement>) {
  const { dialog, registerDescription } = useDialogCompoundContext('Dialog.Description');
  useIsomorphicLayoutEffect(() => registerDescription(), [registerDescription]);
  return (
    <p {...rest} {...dialog.getDescriptionProps()} className={`ui-dialog__desc ${className}`.trim()}>
      {children}
    </p>
  );
}

function DialogBody({ className = '', children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={`ui-dialog__body ${className}`.trim()}>
      {children}
    </div>
  );
}

function DialogFooter({ className = '', children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={`ui-dialog__footer ${className}`.trim()}>
      {children}
    </div>
  );
}

export interface DialogCloseProps extends Partial<ButtonProps> {
  asChild?: boolean;
  children?: ReactNode;
}

function DialogClose({ asChild = false, children, onClick, ...rest }: DialogCloseProps) {
  const { dialog } = useDialogCompoundContext('Dialog.Close');
  const { messages } = useMosaicLocale();
  const closeProps = dialog.getCloseButtonProps();

  if (asChild && isValidElement(children)) {
    return (
      <Slot
        onClick={(e: MouseEvent<HTMLElement>) => {
          onClick?.(e as unknown as MouseEvent<HTMLButtonElement>);
          closeProps.onClick();
        }}
      >
        {children}
      </Slot>
    );
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label={messages.closeDialog}
      leftIcon={!children ? <X size={16} /> : undefined}
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        closeProps.onClick();
      }}
    >
      {children ?? messages.dismiss}
    </Button>
  );
}

function DialogBase({
  open,
  title,
  description,
  onClose,
  children,
  footer,
  variant = 'modal',
  className = '',
  style,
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
        <div {...getDialogProps()} className={`${surfaceClass} ${className}`.trim()} style={style}>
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

export const Dialog = Object.assign(DialogBase, {
  Root: DialogRoot,
  Trigger: DialogTrigger,
  Content: DialogContent,
  Header: DialogHeader,
  Title: DialogTitle,
  Description: DialogDescription,
  Body: DialogBody,
  Footer: DialogFooter,
  Close: DialogClose,
});
