'use client';
import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { useControllableState } from './core/useControllableState';
import { useMosaicLocale } from './core/i18n';
import { isRtlElement } from './core/rtl';

export interface ResizableSplitProps {
  left: ReactNode;
  right: ReactNode;
  ratio?: number;
  defaultRatio?: number;
  onRatioChange?: (ratio: number) => void;
  minRatio?: number;
  maxRatio?: number;
  height?: number | string;
  className?: string;
  style?: import('react').CSSProperties;
}

export function ResizableSplit({
  left,
  right,
  ratio,
  defaultRatio = 34,
  onRatioChange,
  minRatio = 20,
  maxRatio = 75,
  height = 320,
  className = '',
  style,
}: ResizableSplitProps) {
  const { messages } = useMosaicLocale();
  const [currentRatio, setCurrentRatio] = useControllableState({
    value: ratio,
    defaultValue: defaultRatio,
    onChange: onRatioChange,
  });
  const containerRef = useRef<HTMLDivElement>(null);

  const clamp = (val: number) => Math.min(maxRatio, Math.max(minRatio, Math.round(val)));

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const rtl = isRtlElement(el);
    const pct = ((rtl ? rect.right - clientX : clientX - rect.left) / rect.width) * 100;
    setCurrentRatio(clamp(pct));
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    updateFromClientX(e.clientX);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const rtl = isRtlElement(containerRef.current);
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setCurrentRatio(clamp(currentRatio + (rtl ? 3 : -3)));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setCurrentRatio(clamp(currentRatio + (rtl ? -3 : 3)));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setCurrentRatio(minRatio);
    } else if (e.key === 'End') {
      e.preventDefault();
      setCurrentRatio(maxRatio);
    }
  };

  return (
    <div ref={containerRef} className={`ui-split ${className}`.trim()} style={{ height, ...style }}>
      <div className="ui-split__pane" style={{ width: `${currentRatio}%` }}>
        {left}
      </div>
      <div
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label={messages.resizePanels}
        aria-valuemin={minRatio}
        aria-valuemax={maxRatio}
        aria-valuenow={currentRatio}
        className="ui-split__handle"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onKeyDown={handleKeyDown}
      >
        <span className="ui-split__grip" aria-hidden="true" />
      </div>
      <div className="ui-split__pane ui-split__pane--right">{right}</div>
    </div>
  );
}
