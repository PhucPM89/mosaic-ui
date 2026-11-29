'use client';
import { forwardRef, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useControllableState } from './core/useControllableState';
import { useFormReset } from './core/useFormReset';
import { isRtlElement } from './core/rtl';

export interface SliderProps {
  label: string;
  name?: string;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
}

export const Slider = forwardRef<HTMLDivElement, SliderProps>(function Slider(
  {
    label,
    name,
    value,
    defaultValue = 50,
    onChange,
    min = 0,
    max = 100,
    step = 1,
    unit = '',
    disabled = false,
  },
  ref
) {
  const initialRef = useRef(defaultValue);
  const [current, setCurrent] = useControllableState({
    value,
    defaultValue,
    onChange,
  });
  const [interacting, setInteracting] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const labelId = useId();

  useFormReset(trackRef, () => setCurrent(initialRef.current));

  const clampAndSnap = (raw: number) => {
    const snapped = Math.round((raw - min) / step) * step + min;
    return Math.min(max, Math.max(min, Number(snapped.toFixed(4))));
  };

  const updateFromClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track || disabled) return;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return;
    const rtl = isRtlElement(track);
    const rawRatio = rtl
      ? (rect.right - clientX) / rect.width
      : (clientX - rect.left) / rect.width;
    const ratio = Math.min(1, Math.max(0, rawRatio));
    setCurrent(clampAndSnap(min + ratio * (max - min)));
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    setInteracting(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    updateFromClientX(event.clientX);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    updateFromClientX(event.clientX);
  };

  const handlePointerUp = () => setInteracting(false);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const rtl = isRtlElement(trackRef.current);
    const jump = step * 10;
    let next: number | undefined;
    if (event.key === 'ArrowUp') next = current + step;
    else if (event.key === 'ArrowDown') next = current - step;
    else if (event.key === 'ArrowRight') next = rtl ? current - step : current + step;
    else if (event.key === 'ArrowLeft') next = rtl ? current + step : current - step;
    else if (event.key === 'PageUp') next = current + jump;
    else if (event.key === 'PageDown') next = current - jump;
    else if (event.key === 'Home') next = min;
    else if (event.key === 'End') next = max;

    if (next !== undefined) {
      event.preventDefault();
      setCurrent(clampAndSnap(next));
    }
  };

  const pct = max === min ? 0 : ((current - min) / (max - min)) * 100;

  return (
    <div className="ui-slider">
      {name && <input type="hidden" name={name} value={String(current)} />}
      <div className="ui-slider__header">
        <span id={labelId} className="ui-field__label">
          {label}
        </span>
        <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
          {current}
          {unit}
        </span>
      </div>
      <div
        ref={trackRef}
        className={`ui-slider__track ${disabled ? 'ui-slider__track--disabled' : ''}`.trim()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div className="ui-slider__rail">
          <div className="ui-slider__fill" style={{ width: `${pct}%` }} />
          <div
            ref={ref}
            role="slider"
            tabIndex={disabled ? -1 : 0}
            aria-labelledby={labelId}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={current}
            aria-disabled={disabled || undefined}
            className="ui-slider__thumb"
            style={{ insetInlineStart: `${pct}%` }}
            onFocus={() => setInteracting(true)}
            onBlur={() => setInteracting(false)}
            onKeyDown={handleKeyDown}
          >
            {interacting && (
              <span className="ui-slider__bubble tabular-nums" aria-hidden="true">
                {current}
                {unit}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
