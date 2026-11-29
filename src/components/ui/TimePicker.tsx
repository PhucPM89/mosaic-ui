import { useEffect, useId, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { Portal } from './core/Portal';
import { useOverlayEscape } from './core/overlayStack';
import { useControllableState } from './core/useControllableState';
import { useFloatingPosition } from './core/useFloatingPosition';

export interface TimePickerProps {
  label: string;
  value?: string;
  defaultValue?: string;
  onChange?: (time: string) => void;
  minuteStep?: number;
  disabled?: boolean;
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));

export function TimePicker({
  label,
  value,
  defaultValue = '09:30',
  onChange,
  minuteStep = 15,
  disabled = false,
}: TimePickerProps) {
  const [current, setCurrent] = useControllableState({
    value,
    defaultValue,
    onChange,
  });
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const coords = useFloatingPosition(triggerRef, popRef, open, 'bottom-start', 6);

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
    <div className="ui-field">
      <label htmlFor={id} className="ui-field__label">
        {label}
      </label>
      <div className="ui-datepicker-wrap">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="dialog"
          className="ui-select__trigger"
          onClick={() => setOpen((p) => !p)}
        >
          <span className="tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Clock size={15} aria-hidden="true" />
            {current}
          </span>
        </button>

        {open && (
          <Portal>
            <div
              ref={popRef}
              role="dialog"
              aria-label={label}
              className="ui-floating-menu ui-timepicker"
              style={{ top: coords.top, left: coords.left }}
            >
              <div className="ui-timepicker__cols">
                <div className="ui-timepicker__col" role="listbox" aria-label="Hour">
                  {HOURS.map((h) => (
                    <button
                      key={h}
                      type="button"
                      role="option"
                      aria-selected={h === selHour}
                      className={`ui-select__option tabular-nums ${
                        h === selHour ? 'ui-select__option--active' : ''
                      }`.trim()}
                      onClick={() => setCurrent(`${h}:${selMin ?? '00'}`)}
                    >
                      {h}
                    </button>
                  ))}
                </div>
                <div className="ui-timepicker__col" role="listbox" aria-label="Minute">
                  {minutes.map((m) => (
                    <button
                      key={m}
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
          </Portal>
        )}
      </div>
    </div>
  );
}
