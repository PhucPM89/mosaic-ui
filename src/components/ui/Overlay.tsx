'use client';
import {
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { FloatingPortal } from './core/Portal';
import { useOverlayEscape } from './core/overlayStack';
import { useMosaicLocale } from './core/i18n';

interface TooltipGroupContextValue {
  delayMs: number;
  isWarmed: () => boolean;
  markOpened: () => void;
  markClosed: () => void;
}

const TooltipGroupContext = createContext<TooltipGroupContextValue | null>(null);

export function TooltipProvider({
  delayMs = 200,
  cooldownMs = 450,
  children,
}: {
  delayMs?: number;
  cooldownMs?: number;
  children: ReactNode;
}) {
  const lastClosedAtRef = useRef<number>(0);

  const value = useMemo<TooltipGroupContextValue>(
    () => ({
      delayMs,
      isWarmed: () => Date.now() - lastClosedAtRef.current < cooldownMs,
      markOpened: () => {
        lastClosedAtRef.current = Date.now() + 60000;
      },
      markClosed: () => {
        lastClosedAtRef.current = Date.now();
      },
    }),
    [cooldownMs, delayMs]
  );

  return (
    <TooltipGroupContext.Provider value={value}>
      {children}
    </TooltipGroupContext.Provider>
  );
}

export interface TooltipProps {
  content: string;
  children: ReactNode;
  delayMs?: number;
  className?: string;
  style?: import('react').CSSProperties;
}

export function Tooltip({ content, children, delayMs, className = '', style }: TooltipProps) {
  const group = useContext(TooltipGroupContext);
  const [visible, setVisible] = useState(false);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<number | null>(null);
  const id = useId();

  const effectiveDelay = group?.isWarmed() ? 0 : delayMs ?? group?.delayMs ?? 180;

  const cancelTimer = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const show = (e?: PointerEvent<HTMLSpanElement>) => {
    if (e && e.pointerType === 'touch') return;
    cancelTimer();
    if (effectiveDelay <= 0) {
      setVisible(true);
      group?.markOpened();
      return;
    }
    timerRef.current = window.setTimeout(() => {
      setVisible(true);
      group?.markOpened();
    }, effectiveDelay);
  };

  const hide = () => {
    cancelTimer();
    if (visible) group?.markClosed();
    setVisible(false);
  };

  // WCAG 1.4.13 Hoverable grace bridge so pointer can move from trigger onto tooltip content
  const scheduleHide = (e?: PointerEvent<HTMLSpanElement>) => {
    if (e && e.pointerType === 'touch') return;
    cancelTimer();
    timerRef.current = window.setTimeout(() => {
      if (visible) group?.markClosed();
      setVisible(false);
    }, 100);
  };

  useOverlayEscape(visible, hide);

  useEffect(() => () => {
    cancelTimer();
  }, []);

  const childWithDescribedBy = isValidElement(children)
    ? cloneElement(children as ReactElement<{ 'aria-describedby'?: string }>, {
        'aria-describedby': visible
          ? [
              (children.props as { 'aria-describedby'?: string })['aria-describedby'],
              id,
            ]
              .filter(Boolean)
              .join(' ')
          : (children.props as { 'aria-describedby'?: string })['aria-describedby'],
      })
    : children;

  return (
    <>
      <span
        ref={triggerRef}
        style={{ display: 'inline-flex' }}
        aria-describedby={!isValidElement(children) && visible ? id : undefined}
        onPointerEnter={show}
        onPointerLeave={scheduleHide}
        onFocus={() => {
          cancelTimer();
          setVisible(true);
          group?.markOpened();
        }}
        onBlur={hide}
      >
        {childWithDescribedBy}
      </span>
      {visible && (
        <FloatingPortal anchorRef={triggerRef} floatingRef={tipRef} placement="top-center" offset={8}>
          {(coords) => (
            <span
              ref={tipRef}
              id={id}
              role="tooltip"
              className={`ui-tooltip ${className}`.trim()}
              style={{ top: coords.top, left: coords.left, maxWidth: coords.maxWidth, ...style }}
              onPointerEnter={cancelTimer}
              onPointerLeave={scheduleHide}
            >
              {content}
            </span>
          )}
        </FloatingPortal>
      )}
    </>
  );
}

export interface PopoverProps {
  ariaLabel?: string;
  trigger: (props: {
    onClick: () => void;
    'aria-expanded': boolean;
    'aria-haspopup': 'dialog';
  }) => ReactNode;
  children: (close: () => void) => ReactNode;
  className?: string;
  style?: import('react').CSSProperties;
}

export function Popover({ ariaLabel, trigger, children, className = '', style }: PopoverProps) {
  const { messages } = useMosaicLocale();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  const restoreTriggerFocus = () => {
    const focusTarget = wrapRef.current?.querySelector<HTMLElement>(
      'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"]), input:not([disabled])',
    );
    focusTarget?.focus();
  };

  const closeAndRestoreFocus = () => {
    setOpen(false);
    restoreTriggerFocus();
  };

  useOverlayEscape(open, closeAndRestoreFocus);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        wrapRef.current &&
        !wrapRef.current.contains(target) &&
        popRef.current &&
        !popRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [open]);

  return (
    <>
      <span ref={wrapRef} style={{ display: 'inline-flex' }}>
        {trigger({
          onClick: () => setOpen((prev) => !prev),
          'aria-expanded': open,
          'aria-haspopup': 'dialog',
        })}
      </span>
      {open && (
        <FloatingPortal anchorRef={wrapRef} floatingRef={popRef} placement="bottom-start" offset={8}>
          {(coords) => (
            <div
              ref={popRef}
              role="dialog"
              aria-label={ariaLabel ?? messages.popover}
              className={`ui-popover ${className}`.trim()}
              style={{ top: coords.top, left: coords.left, maxWidth: coords.maxWidth, ...style }}
            >
              {children(closeAndRestoreFocus)}
            </div>
          )}
        </FloatingPortal>
      )}
    </>
  );
}

export interface HoverCardProps {
  trigger: ReactNode;
  children: ReactNode;
  delayMs?: number;
  className?: string;
  style?: import('react').CSSProperties;
}

export function HoverCard({ trigger, children, delayMs = 200, className = '', style }: HoverCardProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  useOverlayEscape(open, () => {
    setOpen(false);
    const focusTarget = triggerRef.current?.querySelector<HTMLElement>(
      'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"]), input:not([disabled])',
    );
    focusTarget?.focus();
  });

  const scheduleOpen = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setOpen(true), delayMs);
  };

  const scheduleClose = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setOpen(false), 160);
  };

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  return (
    <>
      <span
        ref={triggerRef}
        style={{ display: 'inline-flex' }}
        onMouseEnter={scheduleOpen}
        onMouseLeave={scheduleClose}
        onFocus={() => setOpen(true)}
        onBlur={scheduleClose}
      >
        {trigger}
      </span>
      {open && (
        <FloatingPortal anchorRef={triggerRef} floatingRef={cardRef} placement="bottom-start" offset={8}>
          {(coords) => (
            <div
              ref={cardRef}
              className={`ui-hovercard ${className}`.trim()}
              style={{ top: coords.top, left: coords.left, maxWidth: coords.maxWidth, ...style }}
              onMouseEnter={() => {
                if (timerRef.current) window.clearTimeout(timerRef.current);
              }}
              onMouseLeave={scheduleClose}
              onFocus={() => {
                if (timerRef.current) window.clearTimeout(timerRef.current);
              }}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  scheduleClose();
                }
              }}
            >
              {children}
            </div>
          )}
        </FloatingPortal>
      )}
    </>
  );
}
