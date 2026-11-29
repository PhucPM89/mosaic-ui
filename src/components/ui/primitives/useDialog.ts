'use client';
import { useId, useRef, type HTMLAttributes, type MouseEvent, type RefObject } from 'react';
import { useFocusTrap, useScrollLock } from '../core/useFocusTrap';
import { usePresence, type PresenceState } from '../core/usePresence';

export interface UseDialogOptions {
  open: boolean;
  onClose: () => void;
  exitDurationMs?: number;
  closeOnBackdropClick?: boolean;
  dialogRef?: RefObject<HTMLDivElement | null>;
}

export interface UseDialogReturn {
  mounted: boolean;
  state: PresenceState;
  titleId: string;
  descriptionId: string;
  panelRef: RefObject<HTMLDivElement | null>;
  getBackdropProps: () => HTMLAttributes<HTMLDivElement> & { 'data-state': PresenceState };
  getDialogProps: () => HTMLAttributes<HTMLDivElement> & {
    ref: RefObject<HTMLDivElement | null>;
    role: 'dialog';
    'aria-modal': true;
    'aria-labelledby': string;
    tabIndex: number;
    'data-state': PresenceState;
  };
  getTitleProps: () => { id: string };
  getDescriptionProps: () => { id: string };
  getCloseButtonProps: () => { type: 'button'; onClick: () => void };
}

/**
 * Headless dialog/modal behavior hook (zero styling).
 * Manages presence lifecycle, LIFO Escape dismissal, Tab focus trap, body scroll lock,
 * and WCAG ARIA attributes so consumers can style with Tailwind v4 or any CSS system.
 */
export function useDialog({
  open,
  onClose,
  exitDurationMs = 170,
  closeOnBackdropClick = true,
  dialogRef,
}: UseDialogOptions): UseDialogReturn {
  const internalRef = useRef<HTMLDivElement>(null);
  const panelRef = dialogRef ?? internalRef;
  const titleId = useId();
  const descriptionId = useId();
  const { mounted, state } = usePresence(open, exitDurationMs);

  useFocusTrap(panelRef, mounted && open, onClose);
  useScrollLock(mounted);

  return {
    mounted,
    state,
    titleId,
    descriptionId,
    panelRef,
    getBackdropProps: () => ({
      'data-state': state,
      onMouseDown: (e: MouseEvent<HTMLDivElement>) => {
        if (closeOnBackdropClick && e.target === e.currentTarget) {
          onClose();
        }
      },
    }),
    getDialogProps: () => ({
      ref: panelRef,
      role: 'dialog',
      'aria-modal': true,
      'aria-labelledby': titleId,
      tabIndex: -1,
      'data-state': state,
    }),
    getTitleProps: () => ({ id: titleId }),
    getDescriptionProps: () => ({ id: descriptionId }),
    getCloseButtonProps: () => ({
      type: 'button',
      onClick: onClose,
    }),
  };
}
