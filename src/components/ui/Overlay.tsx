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
}

export function Tooltip({ content, children, delayMs }: TooltipProps) {
  const group = useContext(TooltipGroupContext);
  const [visible, setVisible] = useState(false);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<number | null>(null);
  const id = useId();

  const effectiveDelay = group?.isWarmed() ? 0 : delayMs ?? group?.delayMs ?? 180;

  const show = (e?: PointerEvent<HTMLSpanElement>) => {
    if (e && e.pointerType === 'touch') return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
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
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (visible) group?.markClosed();
    setVisible(false);
  };

  useOverlayEscape(visible, hide);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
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
        onPointerLeave={hide}
        onFocus={() => {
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
              className="ui-tooltip"
              style={{ top: coords.top, left: coords.left, maxWidth: coords.maxWidth }}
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
}

export function Popover({ ariaLabel, trigger, children }: PopoverProps) {
  const { messages } = useMosaicLocale();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  useOverlayEscape(open, () => setOpen(false));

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
              className="ui-popover"
              style={{ top: coords.top, left: coords.left, maxWidth: coords.maxWidth }}
            >
              {children(() => setOpen(false))}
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
}

export function HoverCard({ trigger, children, delayMs = 200 }: HoverCardProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  useOverlayEscape(open, () => setOpen(false));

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
              className="ui-hovercard"
              style={{ top: coords.top, left: coords.left, maxWidth: coords.maxWidth }}
              onMouseEnter={() => {
                if (timerRef.current) window.clearTimeout(timerRef.current);
              }}
              onMouseLeave={scheduleClose}
            >
              {children}
            </div>
          )}
        </FloatingPortal>
      )}
    </>
  );
}
