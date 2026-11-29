'use client';
import {
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import { useControllableState } from '../core/useControllableState';
import { useFormReset } from '../core/useFormReset';
import { isRtlElement } from '../core/rtl';

export interface UseSliderOptions {
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  name?: string;
}

export interface UseSliderReturn {
  value: number;
  setValue: (next: number) => void;
  percentage: number;
  interacting: boolean;
  labelId: string;
  trackRef: RefObject<HTMLDivElement | null>;
  getTrackProps: () => HTMLAttributes<HTMLDivElement> & { ref: RefObject<HTMLDivElement | null> };
  getThumbProps: () => HTMLAttributes<HTMLDivElement>;
  getHiddenInputProps: () => InputHTMLAttributes<HTMLInputElement> | null;
}

/**
 * Headless slider behavior hook with RTL pointer geometry, keyboard inversion,
 * native form reset, and WAI-ARIA slider semantics.
 */
export function useSlider({
  value,
  defaultValue = 50,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  name,
}: UseSliderOptions = {}): UseSliderReturn {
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
    event.currentTarget.setPointerCapture?.(event.pointerId);
    updateFromClientX(event.clientX);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || !event.currentTarget.hasPointerCapture?.(event.pointerId)) return;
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

  const percentage = max === min ? 0 : ((current - min) / (max - min)) * 100;

  return {
    value: current,
    setValue: (next: number) => setCurrent(clampAndSnap(next)),
    percentage,
    interacting,
    labelId,
    trackRef,
    getTrackProps: () => ({
      ref: trackRef,
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerUp,
    }),
    getThumbProps: () => ({
      role: 'slider',
      tabIndex: disabled ? -1 : 0,
      'aria-labelledby': labelId,
      'aria-valuemin': min,
      'aria-valuemax': max,
      'aria-valuenow': current,
      'aria-disabled': disabled || undefined,
      onFocus: () => setInteracting(true),
      onBlur: () => setInteracting(false),
      onKeyDown: handleKeyDown,
    }),
    getHiddenInputProps: () =>
      name ? { type: 'hidden', name, value: String(current) } : null,
  };
}
