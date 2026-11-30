'use client';
import { forwardRef, type CSSProperties } from 'react';
import { useSlider } from './primitives/useSlider';
import { useFieldContext } from './core/fieldContext';

export interface SliderProps {
  label?: string;
  name?: string;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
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
    className = '',
    style,
  },
  ref
) {
  const fieldCtx = useFieldContext();
  const effectiveDisabled = disabled || Boolean(fieldCtx?.disabled);
  const {
    value: current,
    percentage,
    interacting,
    labelId,
    getTrackProps,
    getThumbProps,
    getHiddenInputProps,
  } = useSlider({
    value,
    defaultValue,
    onChange,
    min,
    max,
    step,
    disabled: effectiveDisabled,
    name,
  });

  const hiddenInput = getHiddenInputProps();

  return (
    <div className={`ui-slider ${className}`.trim()} style={style}>
      {hiddenInput && <input {...hiddenInput} />}
      <div className="ui-slider__header">
        {label ? (
          <span id={labelId} className="ui-field__label">
            {label}
          </span>
        ) : (
          <span />
        )}
        <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
          {current}
          {unit}
        </span>
      </div>
      <div
        {...getTrackProps()}
        className={`ui-slider__track ${effectiveDisabled ? 'ui-slider__track--disabled' : ''}`.trim()}
      >
        <div className="ui-slider__rail">
          <div className="ui-slider__fill" style={{ width: `${percentage}%` }} />
          <div
            ref={ref}
            {...getThumbProps()}
            id={fieldCtx?.controlId}
            aria-describedby={fieldCtx?.describedBy}
            className="ui-slider__thumb"
            style={{ insetInlineStart: `${percentage}%` }}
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
