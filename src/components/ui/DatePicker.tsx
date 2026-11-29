import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Portal } from './core/Portal';
import { useOverlayEscape } from './core/overlayStack';
import { useControllableState } from './core/useControllableState';
import { useFloatingPosition } from './core/useFloatingPosition';

export interface DateRange {
  start: Date | null;
  end: Date | null;
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] as const;

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(d: Date, delta: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + delta);
}

function isSameDay(a: Date | null, b: Date | null): boolean {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatDate(d: Date): string {
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export interface CalendarProps {
  mode?: 'single' | 'range';
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: (date: Date | null) => void;
  rangeValue?: DateRange;
  defaultRangeValue?: DateRange;
  onRangeChange?: (range: DateRange) => void;
  minDate?: Date;
  maxDate?: Date;
}

export function Calendar({
  mode = 'single',
  value,
  defaultValue = null,
  onChange,
  rangeValue,
  defaultRangeValue = { start: null, end: null },
  onRangeChange,
  minDate,
  maxDate,
}: CalendarProps) {
  const [selected, setSelected] = useControllableState<Date | null>({
    value,
    defaultValue,
    onChange,
  });
  const [range, setRange] = useControllableState<DateRange>({
    value: rangeValue,
    defaultValue: defaultRangeValue,
    onChange: onRangeChange,
  });
  const [hoverDate, setHoverDate] = useState<Date | null>(null);

  const initialAnchor = (mode === 'single' ? selected : range.start) ?? new Date();
  const [viewMonth, setViewMonth] = useState(
    () => new Date(initialAnchor.getFullYear(), initialAnchor.getMonth(), 1)
  );

  const days = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const offset = (firstDay.getDay() + 6) % 7;
    const gridStart = new Date(year, month, 1 - offset);

    return Array.from({ length: 42 }, (_, idx) => {
      const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + idx);
      const inMonth = date.getMonth() === month;
      const normalized = startOfDay(date);
      const disabled =
        (minDate ? normalized < startOfDay(minDate) : false) ||
        (maxDate ? normalized > startOfDay(maxDate) : false);
      return { date: normalized, inMonth, disabled };
    });
  }, [maxDate, minDate, viewMonth]);

  const handleDayClick = (day: Date) => {
    if (mode === 'single') {
      setSelected(day);
      return;
    }

    if (!range.start || (range.start && range.end)) {
      setRange({ start: day, end: null });
    } else if (day < range.start) {
      setRange({ start: day, end: range.start });
    } else {
      setRange({ start: range.start, end: day });
    }
  };

  const monthLabel = viewMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const today = startOfDay(new Date());

  return (
    <div className="ui-calendar-wrap">
      <div className="ui-calendar" role="application" aria-label={monthLabel}>
        <div className="ui-calendar__header">
          <button
            type="button"
            className="ui-calendar__nav"
            aria-label="Previous month"
            onClick={() =>
              setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))
            }
          >
            <ChevronLeft size={15} />
          </button>
          <span className="ui-calendar__title">{monthLabel}</span>
          <button
            type="button"
            className="ui-calendar__nav"
            aria-label="Next month"
            onClick={() =>
              setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))
            }
          >
            <ChevronRight size={15} />
          </button>
        </div>

        <div className="ui-calendar__weekdays">
          {WEEKDAYS.map((d) => (
            <span key={d} className="ui-calendar__weekday">
              {d}
            </span>
          ))}
        </div>

        <div className="ui-calendar__grid">
          {days.map(({ date, inMonth, disabled }) => {
            const isSingleSelected = mode === 'single' && isSameDay(date, selected);
            const isRangeEdge =
              mode === 'range' &&
              (isSameDay(date, range.start) || isSameDay(date, range.end));

            const effectiveEnd =
              range.end ??
              (range.start && hoverDate && hoverDate >= range.start ? hoverDate : null);
            const inRange =
              mode === 'range' &&
              range.start !== null &&
              effectiveEnd !== null &&
              date > range.start &&
              date < effectiveEnd;

            const isToday = isSameDay(date, today);

            return (
              <button
                key={date.toISOString()}
                type="button"
                disabled={disabled}
                aria-label={formatDate(date)}
                aria-pressed={isSingleSelected || isRangeEdge}
                className={`ui-calendar__day tabular-nums ${
                  !inMonth ? 'ui-calendar__day--outside' : ''
                } ${isSingleSelected || isRangeEdge ? 'ui-calendar__day--selected' : ''} ${
                  inRange ? 'ui-calendar__day--in-range' : ''
                } ${isToday ? 'ui-calendar__day--today' : ''}`.trim()}
                onMouseEnter={() => mode === 'range' && setHoverDate(date)}
                onClick={() => handleDayClick(date)}
              >
                {date.getDate()}
              </button>
            );
          })}
        </div>
      </div>

      <div className="ui-calendar__presets">
        {mode === 'single' ? (
          <>
            <button
              type="button"
              className="ui-calendar__preset-btn"
              onClick={() => setSelected(today)}
            >
              Today
            </button>
            <button
              type="button"
              className="ui-calendar__preset-btn"
              onClick={() => setSelected(addDays(today, 7))}
            >
              Next week
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="ui-calendar__preset-btn"
              onClick={() => setRange({ start: today, end: addDays(today, 6) })}
            >
              Next 7 days
            </button>
            <button
              type="button"
              className="ui-calendar__preset-btn"
              onClick={() => setRange({ start: today, end: addDays(today, 29) })}
            >
              Next 30 days
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export interface DatePickerProps {
  label: string;
  mode?: 'single' | 'range';
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: (date: Date | null) => void;
  rangeValue?: DateRange;
  defaultRangeValue?: DateRange;
  onRangeChange?: (range: DateRange) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function DatePicker({
  label,
  mode = 'single',
  value,
  defaultValue = null,
  onChange,
  rangeValue,
  defaultRangeValue = { start: null, end: null },
  onRangeChange,
  placeholder = 'Select date',
  disabled = false,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const [single, setSingle] = useControllableState<Date | null>({
    value,
    defaultValue,
    onChange,
  });
  const [range, setRange] = useControllableState<DateRange>({
    value: rangeValue,
    defaultValue: defaultRangeValue,
    onChange: onRangeChange,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const triggerId = useId();
  const coords = useFloatingPosition(triggerRef, popRef, open, 'bottom-start', 6);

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
    return () => {
      document.removeEventListener('mousedown', onOutside);
    };
  }, [open]);

  const displayValue =
    mode === 'single'
      ? single
        ? formatDate(single)
        : ''
      : range.start && range.end
      ? `${formatDate(range.start)} to ${formatDate(range.end)}`
      : range.start
      ? `${formatDate(range.start)} to ...`
      : '';

  const hasValue = mode === 'single' ? single !== null : range.start !== null;

  return (
    <div className="ui-field">
      <label htmlFor={triggerId} className="ui-field__label">
        {label}
      </label>
      <div className="ui-datepicker-wrap">
        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="dialog"
          className="ui-select__trigger"
          onClick={() => setOpen((p) => !p)}
        >
          <span
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
            className={displayValue ? 'tabular-nums' : 'ui-select__placeholder'}
          >
            <CalendarIcon size={15} aria-hidden="true" />
            {displayValue || placeholder}
          </span>
          {hasValue && !disabled && (
            <span
              role="button"
              tabIndex={0}
              aria-label={`Clear ${label}`}
              className="ui-field__clear"
              onClick={(e) => {
                e.stopPropagation();
                if (mode === 'single') setSingle(null);
                else setRange({ start: null, end: null });
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  if (mode === 'single') setSingle(null);
                  else setRange({ start: null, end: null });
                }
              }}
            >
              <X size={13} />
            </span>
          )}
        </button>

        {open && (
          <Portal>
            <div
              ref={popRef}
              role="dialog"
              aria-label={label}
              className="ui-floating-menu ui-datepicker-pop"
              style={{ top: coords.top, left: coords.left }}
            >
              <Calendar
                mode={mode}
                value={single}
                onChange={(d) => {
                  setSingle(d);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                rangeValue={range}
                onRangeChange={(next) => {
                  setRange(next);
                  if (next.start && next.end) {
                    setOpen(false);
                    triggerRef.current?.focus();
                  }
                }}
              />
            </div>
          </Portal>
        )}
      </div>
    </div>
  );
}
