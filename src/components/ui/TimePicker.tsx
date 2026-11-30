'use client';
import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { FloatingPortal } from './core/Portal';
import { useOverlayEscape } from './core/overlayStack';
import { useControllableState } from './core/useControllableState';
import { useMosaicLocale } from './core/i18n';
import { useFormReset } from './core/useFormReset';
import { mergeRefs } from './core/mergeRefs';
import { useFieldContext } from './core/fieldContext';

export interface TimePickerProps {
  label?: string;
  name?: string;
  format?: '24h' | '12h';
  value?: string;
  defaultValue?: string;
  onChange?: (time: string) => void;
  minuteStep?: number;
  disabled?: boolean;
  className?: string;
  style?: import('react').CSSProperties;
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));

function formatTimeDisplay(hhmm: string, format: '24h' | '12h'): string {
  if (format === '24h') return hhmm;
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  if (Number.isNaN(h)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${mStr ?? '00'} ${period}`;
}

export const TimePicker = forwardRef<HTMLButtonElement, TimePickerProps>(function TimePicker(
  {
    label,
    name,
    format = '24h',
    value,
    defaultValue = '09:30',
    onChange,
    minuteStep = 15,
    disabled = false,
    className = '',
    style,
  },
  ref
) {
  const fieldCtx = useFieldContext();
  const { messages } = useMosaicLocale();
  const effectiveDisabled = disabled || Boolean(fieldCtx?.disabled);
  const initialRef = useRef(defaultValue);
  const [current, setCurrent] = useControllableState({
    value,
    defaultValue,
    onChange,
  });
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const activeHourRef = useRef<HTMLButtonElement | null>(null);
  const activeMinRef = useRef<HTMLButtonElement | null>(null);
  const autoId = useId();
  const id = fieldCtx?.controlId ?? autoId;

  useFormReset(triggerRef, () => setCurrent(initialRef.current));

  const [selHour, selMin] = current.split(':');
  const minutes = Array.from(
    { length: Math.floor(60 / minuteStep) },
    (_, i) => String(i * minuteStep).padStart(2, '0')
  );

  useOverlayEscape(open, () => {
    setOpen(false);
    triggerRef.current?.focus();
  });

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => {
      activeHourRef.current?.scrollIntoView?.({ block: 'nearest' });
      activeMinRef.current?.scrollIntoView?.({ block: 'nearest' });
    });

    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        popRef.current &&
        !popRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  return (
    <div className={`ui-field ${className}`.trim()} style={style}>
      {label && (
        <label htmlFor={id} className="ui-field__label">
          {label}
        </label>
      )}
      {name && <input type="hidden" name={name} value={current} />}
      <div className="ui-datepicker-wrap">
        <button
          ref={mergeRefs(triggerRef, ref)}
          id={id}
          type="button"
          disabled={effectiveDisabled}
          aria-invalid={fieldCtx?.invalid || undefined}
          aria-describedby={fieldCtx?.describedBy}
          aria-expanded={open}
          aria-haspopup="dialog"
          className="ui-select__trigger"
          onClick={() => setOpen((p) => !p)}
        >
          <span className="tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Clock size={15} aria-hidden="true" />
            {formatTimeDisplay(current, format)}
          </span>
        </button>

        {open && (
          <FloatingPortal anchorRef={triggerRef} floatingRef={popRef} placement="bottom-start" offset={6}>
            {(coords) => (
              <div
                ref={popRef}
                role="dialog"
                aria-label={label}
                className="ui-floating-menu ui-timepicker"
                style={{ top: coords.top, left: coords.left }}
              >
                <div className="ui-timepicker__cols">
                  <div className="ui-timepicker__col" role="listbox" aria-label={messages.hour}>
                    {HOURS.map((h) => (
                      <button
                        key={h}
                        ref={h === selHour ? activeHourRef : undefined}
                        type="button"
                        role="option"
                        aria-selected={h === selHour}
                        className={`ui-select__option tabular-nums ${
                          h === selHour ? 'ui-select__option--active' : ''
                        }`.trim()}
                        onClick={() => setCurrent(`${h}:${selMin ?? '00'}`)}
                      >
                        {format === '12h'
                          ? `${String(Number(h) % 12 === 0 ? 12 : Number(h) % 12).padStart(2, '0')} ${Number(h) >= 12 ? 'PM' : 'AM'}`
                          : h}
                      </button>
                    ))}
                  </div>
                  <div className="ui-timepicker__col" role="listbox" aria-label={messages.minute}>
                    {minutes.map((m) => (
                      <button
                        key={m}
                        ref={m === selMin ? activeMinRef : undefined}
                        type="button"
                        role="option"
                        aria-selected={m === selMin}
                        className={`ui-select__option tabular-nums ${
                          m === selMin ? 'ui-select__option--active' : ''
                        }`.trim()}
                        onClick={() => {
                          setCurrent(`${selHour ?? '09'}:${m}`);
                          setOpen(false);
                          triggerRef.current?.focus();
                        }}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </FloatingPortal>
        )}
      </div>
    </div>
  );
});
