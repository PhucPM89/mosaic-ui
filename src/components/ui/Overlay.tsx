import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Portal } from './core/Portal';
import { useOverlayEscape } from './core/overlayStack';
import { useFloatingPosition } from './core/useFloatingPosition';

export interface TooltipProps {
  content: string;
  children: ReactNode;
  delayMs?: number;
}

export function Tooltip({ content, children, delayMs = 180 }: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<number | null>(null);
  const id = useId();

  const coords = useFloatingPosition(triggerRef, tipRef, visible, 'top-center', 8);

  const show = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setVisible(true), delayMs);
  };

  const hide = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setVisible(false);
  };

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  return (
    <>
      <span
        ref={triggerRef}
        style={{ display: 'inline-flex' }}
        aria-describedby={visible ? id : undefined}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={() => setVisible(true)}
        onBlur={hide}
      >
        {children}
      </span>
      {visible && (
        <Portal>
          <span
            ref={tipRef}
            id={id}
            role="tooltip"
            className="ui-tooltip"
            style={{ top: coords.top, left: coords.left }}
          >
            {content}
          </span>
        </Portal>
      )}
    </>
  );
}

export interface PopoverProps {
  trigger: (props: {
    onClick: () => void;
    'aria-expanded': boolean;
    'aria-haspopup': 'dialog';
  }) => ReactNode;
  children: (close: () => void) => ReactNode;
}

export function Popover({ trigger, children }: PopoverProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const coords = useFloatingPosition(wrapRef, popRef, open, 'bottom-start', 8);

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
        <Portal>
          <div
            ref={popRef}
            role="dialog"
            className="ui-popover"
            style={{ top: coords.top, left: coords.left }}
          >
            {children(() => setOpen(false))}
          </div>
        </Portal>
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
  const coords = useFloatingPosition(triggerRef, cardRef, open, 'bottom-start', 8);

  const scheduleOpen = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setOpen(true), delayMs);
  };

  const scheduleClose = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setOpen(false), 120);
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
        <Portal>
          <div
            ref={cardRef}
            className="ui-hovercard"
            style={{ top: coords.top, left: coords.left }}
            onMouseEnter={() => {
              if (timerRef.current) window.clearTimeout(timerRef.current);
            }}
            onMouseLeave={scheduleClose}
          >
            {children}
          </div>
        </Portal>
      )}
    </>
  );
}
