'use client';
import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Portal } from './core/Portal';
import { useOverlayEscape } from './core/overlayStack';
import { useControllableState } from './core/useControllableState';
import { useFloatingPosition } from './core/useFloatingPosition';
import { useMosaicLocale } from './core/i18n';
import { useFormReset } from './core/useFormReset';
import { mergeRefs } from './core/mergeRefs';
import { useFieldContext } from './core/fieldContext';

export interface DateRange {
  start: Date | null;
  end: Date | null;
}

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

function formatDate(d: Date, locale = 'en-US'): string {
  return d.toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getWeekdayLabels(locale: string): string[] {
  // Monday-first labels localized via Intl
  const baseMonday = new Date(2024, 0, 1); // Jan 1, 2024 is Monday
  return Array.from({ length: 7 }, (_, i) =>
    addDays(baseMonday, i).toLocaleDateString(locale, { weekday: 'short' }).slice(0, 2)
  );
}

export interface CalendarProps {
  mode?: 'single' | 'range';
  locale?: string;
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: (date: Date | null) => void;
  rangeValue?: DateRange;
  defaultRangeValue?: DateRange;
  onRangeChange?: (range: DateRange) => void;
  minDate?: Date;
  maxDate?: Date;
  /** Optional deterministic reference date for SSR hydration parity across timezones. */
  referenceDate?: Date;
}

const SSR_FALLBACK_DATE = new Date(2026, 0, 1);

export function Calendar({
  mode = 'single',
  locale: localeProp,
  value,
  defaultValue = null,
  onChange,
  rangeValue,
  defaultRangeValue = { start: null, end: null },
  onRangeChange,
  minDate,
  maxDate,
  referenceDate,
}: CalendarProps) {
  const { locale: ctxLocale, messages } = useMosaicLocale();
  const locale = localeProp ?? (ctxLocale === 'vi' ? 'vi-VN' : 'en-US');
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

  const hasExplicitAnchor = Boolean((mode === 'single' ? selected : range.start) ?? referenceDate);
  const initialAnchor = (mode === 'single' ? selected : range.start) ?? referenceDate ?? SSR_FALLBACK_DATE;
  const [viewMonth, setViewMonth] = useState(
    () => new Date(initialAnchor.getFullYear(), initialAnchor.getMonth(), 1)
  );
  const [focusedDate, setFocusedDate] = useState<Date>(() => startOfDay(initialAnchor));
  const [today, setToday] = useState<Date | null>(() =>
    referenceDate ? startOfDay(referenceDate) : null
  );
  const dayRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (referenceDate) return;
    const clientToday = startOfDay(new Date());
    setToday(clientToday);
    if (!hasExplicitAnchor) {
      setViewMonth(new Date(clientToday.getFullYear(), clientToday.getMonth(), 1));
      setFocusedDate(clientToday);
    }
  }, [hasExplicitAnchor, referenceDate]);

  const weekdays = useMemo(() => getWeekdayLabels(locale), [locale]);
  const monthNames = useMemo(
    () =>
      Array.from({ length: 12 }, (_, m) =>
        new Date(2024, m, 1).toLocaleDateString(locale, { month: 'short' })
      ),
    [locale]
  );
  const baseYear = initialAnchor.getFullYear();
  const yearOptions = useMemo(() => {
    return Array.from({ length: 81 }, (_, i) => baseYear - 50 + i);
  }, [baseYear]);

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

  const moveFocusToDate = (next: Date) => {
    setFocusedDate(next);
    const key = next.toISOString();
    if (next.getMonth() !== viewMonth.getMonth() || next.getFullYear() !== viewMonth.getFullYear()) {
      setViewMonth(new Date(next.getFullYear(), next.getMonth(), 1));
      requestAnimationFrame(() => {
        dayRefs.current[key]?.focus();
      });
      return;
    }
    const existing = dayRefs.current[key];
    if (existing) {
      existing.focus();
    } else {
      requestAnimationFrame(() => {
        dayRefs.current[key]?.focus();
      });
    }
  };

  const handleDayKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, date: Date) => {
    let deltaDays: number | null = null;
    if (event.key === 'ArrowLeft') deltaDays = -1;
    else if (event.key === 'ArrowRight') deltaDays = 1;
    else if (event.key === 'ArrowUp') deltaDays = -7;
    else if (event.key === 'ArrowDown') deltaDays = 7;
    else if (event.key === 'Home') deltaDays = -((date.getDay() + 6) % 7);
    else if (event.key === 'End') deltaDays = 6 - ((date.getDay() + 6) % 7);

    if (deltaDays !== null) {
      event.preventDefault();
      moveFocusToDate(addDays(date, deltaDays));
      return;
    }

    if (event.key === 'PageUp') {
      event.preventDefault();
      moveFocusToDate(new Date(date.getFullYear(), date.getMonth() - 1, Math.min(28, date.getDate())));
    } else if (event.key === 'PageDown') {
      event.preventDefault();
      moveFocusToDate(new Date(date.getFullYear(), date.getMonth() + 1, Math.min(28, date.getDate())));
    }
  };

  const handleDayClick = (day: Date) => {
    setFocusedDate(day);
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

  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, w) =>
    days.slice(w * 7, w * 7 + 7)
  );

  return (
    <div className="ui-calendar-wrap">
      <div className="ui-calendar">
        <div className="ui-calendar__header">
          <button
            type="button"
            className="ui-calendar__nav"
            aria-label={messages.prevMonth}
            onClick={() =>
              setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))
            }
          >
            <ChevronLeft size={15} />
          </button>

          <div className="ui-calendar__selects">
            <select
              aria-label={messages.month}
              className="ui-calendar__select"
              value={viewMonth.getMonth()}
              onChange={(e) =>
                setViewMonth(new Date(viewMonth.getFullYear(), Number(e.target.value), 1))
              }
            >
              {monthNames.map((mName, idx) => (
                <option key={mName} value={idx}>
                  {mName}
                </option>
              ))}
            </select>
            <select
              aria-label={messages.year}
              className="ui-calendar__select tabular-nums"
              value={viewMonth.getFullYear()}
              onChange={(e) =>
                setViewMonth(new Date(Number(e.target.value), viewMonth.getMonth(), 1))
              }
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="ui-calendar__nav"
            aria-label={messages.nextMonth}
            onClick={() =>
              setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))
            }
          >
            <ChevronRight size={15} />
          </button>
        </div>

        <div className="ui-calendar__grid-region" role="grid" aria-label={messages.calendar}>
          <div className="ui-calendar__weekdays" role="row">
            {weekdays.map((d, i) => (
              <span key={`${d}-${i}`} role="columnheader" className="ui-calendar__weekday">
                {d}
              </span>
            ))}
          </div>

          <div className="ui-calendar__grid" role="rowgroup">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="ui-calendar__week" role="row">
                {week.map(({ date, inMonth, disabled }) => {
                  const iso = date.toISOString();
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
                  const isFocused = isSameDay(date, focusedDate);

                  return (
                    <div key={iso} role="gridcell" className="ui-calendar__cell">
                      <button
                        ref={(el) => {
                          dayRefs.current[iso] = el;
                        }}
                        type="button"
                        disabled={disabled}
                        tabIndex={isFocused ? 0 : -1}
                        aria-label={formatDate(date, locale)}
                        aria-pressed={isSingleSelected || isRangeEdge}
                        className={`ui-calendar__day tabular-nums ${
                          !inMonth ? 'ui-calendar__day--outside' : ''
                        } ${isSingleSelected || isRangeEdge ? 'ui-calendar__day--selected' : ''} ${
                          inRange ? 'ui-calendar__day--in-range' : ''
                        } ${isToday ? 'ui-calendar__day--today' : ''}`.trim()}
                        onMouseEnter={() => mode === 'range' && setHoverDate(date)}
                        onClick={() => handleDayClick(date)}
                        onKeyDown={(e) => handleDayKeyDown(e, date)}
                      >
                        {date.getDate()}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="ui-calendar__presets">
        {mode === 'single' ? (
          <>
            <button
              type="button"
              className="ui-calendar__preset-btn"
              onClick={() => setSelected(today ?? startOfDay(new Date()))}
            >
              Today
            </button>
            <button
              type="button"
              className="ui-calendar__preset-btn"
              onClick={() => setSelected(addDays(today ?? startOfDay(new Date()), 7))}
            >
              Next week
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="ui-calendar__preset-btn"
              onClick={() => {
                const base = today ?? startOfDay(new Date());
                setRange({ start: base, end: addDays(base, 6) });
              }}
            >
              Next 7 days
            </button>
            <button
              type="button"
              className="ui-calendar__preset-btn"
              onClick={() => {
                const base = today ?? startOfDay(new Date());
                setRange({ start: base, end: addDays(base, 29) });
              }}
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
  label?: string;
  name?: string;
  mode?: 'single' | 'range';
  locale?: string;
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: (date: Date | null) => void;
  rangeValue?: DateRange;
  defaultRangeValue?: DateRange;
  onRangeChange?: (range: DateRange) => void;
  placeholder?: string;
  disabled?: boolean;
  referenceDate?: Date;
}

interface DatePickerPopoverProps {
  wrapRef: RefObject<HTMLDivElement | null>;
  popRef: RefObject<HTMLDivElement | null>;
  ariaLabel: string;
  mode: 'single' | 'range';
  locale: string;
  referenceDate?: Date;
  single: Date | null;
  range: DateRange;
  onSelectSingle: (date: Date | null) => void;
  onSelectRange: (next: DateRange) => void;
}

function DatePickerPopover({
  wrapRef,
  popRef,
  ariaLabel,
  mode,
  locale,
  referenceDate,
  single,
  range,
  onSelectSingle,
  onSelectRange,
}: DatePickerPopoverProps) {
  const coords = useFloatingPosition(wrapRef, popRef, true, 'bottom-start', 6);
  return (
    <Portal>
      <div
        ref={popRef}
        role="dialog"
        aria-label={ariaLabel}
        className="ui-floating-menu ui-datepicker-pop"
        style={{ top: coords.top, left: coords.left }}
      >
        <Calendar
          mode={mode}
          locale={locale}
          referenceDate={referenceDate}
          value={single}
          onChange={onSelectSingle}
          rangeValue={range}
          onRangeChange={onSelectRange}
        />
      </div>
    </Portal>
  );
}

export const DatePicker = forwardRef<HTMLButtonElement, DatePickerProps>(function DatePicker(
  {
    label,
    name,
    mode = 'single',
    locale: localeProp,
    value,
    defaultValue = null,
    onChange,
    rangeValue,
    defaultRangeValue = { start: null, end: null },
    onRangeChange,
    placeholder,
    disabled = false,
    referenceDate,
  },
  ref
) {
  const fieldCtx = useFieldContext();
  const { locale: ctxLocale, messages } = useMosaicLocale();
  const resolvedPlaceholder = placeholder ?? messages.selectDate;
  const locale = localeProp ?? (ctxLocale === 'vi' ? 'vi-VN' : 'en-US');
  const effectiveDisabled = disabled || Boolean(fieldCtx?.disabled);
  const initialSingleRef = useRef<Date | null>(defaultValue);
  const initialRangeRef = useRef<DateRange>(defaultRangeValue);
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

  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const autoTriggerId = useId();
  const triggerId = fieldCtx?.controlId ?? autoTriggerId;

  useFormReset(wrapRef, () => {
    setSingle(initialSingleRef.current);
    setRange(initialRangeRef.current);
  });

  useOverlayEscape(open, () => {
    setOpen(false);
    triggerRef.current?.focus();
  });

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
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
    document.addEventListener('mousedown', onOutside);
    return () => {
      document.removeEventListener('mousedown', onOutside);
    };
  }, [open]);

  const displayValue =
    mode === 'single'
      ? single
        ? formatDate(single, locale)
        : ''
      : range.start && range.end
      ? `${formatDate(range.start, locale)} - ${formatDate(range.end, locale)}`
      : range.start
      ? `${formatDate(range.start, locale)} - ...`
      : '';

  const hasValue = mode === 'single' ? single !== null : range.start !== null;
  const serializedValue =
    mode === 'single'
      ? single
        ? single.toISOString()
        : ''
      : range.start && range.end
      ? `${range.start.toISOString()}..${range.end.toISOString()}`
      : '';

  return (
    <div className="ui-field">
      {label && (
        <label htmlFor={triggerId} className="ui-field__label">
          {label}
        </label>
      )}
      {name && <input type="hidden" name={name} value={serializedValue} />}
      <div
        ref={wrapRef}
        className={`ui-datepicker-field ${effectiveDisabled ? 'ui-field__control--disabled' : ''}`.trim()}
      >
        <button
          ref={mergeRefs(triggerRef, ref)}
          id={triggerId}
          type="button"
          disabled={effectiveDisabled}
          aria-invalid={fieldCtx?.invalid || undefined}
          aria-describedby={fieldCtx?.describedBy}
          aria-expanded={open}
          aria-haspopup="dialog"
          className="ui-datepicker-trigger"
          onClick={() => setOpen((p) => !p)}
        >
          <span
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
            className={displayValue ? 'tabular-nums' : 'ui-select__placeholder'}
          >
            <CalendarIcon size={15} aria-hidden="true" />
            {displayValue || resolvedPlaceholder}
          </span>
        </button>

        {hasValue && !effectiveDisabled && (
          <button
            type="button"
            aria-label={messages.clearLabel(label ?? 'date')}
            className="ui-field__clear"
            onClick={() => {
              if (mode === 'single') setSingle(null);
              else setRange({ start: null, end: null });
              triggerRef.current?.focus();
            }}
          >
            <X size={13} />
          </button>
        )}
      </div>

      {open && (
        <DatePickerPopover
          wrapRef={wrapRef}
          popRef={popRef}
          ariaLabel={label ?? messages.calendar}
          mode={mode}
          locale={locale}
          referenceDate={referenceDate}
          single={single}
          range={range}
          onSelectSingle={(d) => {
            setSingle(d);
            setOpen(false);
            triggerRef.current?.focus();
          }}
          onSelectRange={(next) => {
            setRange(next);
            if (next.start && next.end) {
              setOpen(false);
              triggerRef.current?.focus();
            }
          }}
        />
      )}
    </div>
  );
});
