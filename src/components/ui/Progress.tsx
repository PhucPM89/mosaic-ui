'use client';
import { useMosaicLocale } from './core/i18n';

export interface ProgressProps {
  label: string;
  value: number;
  max?: number;
  className?: string;
  style?: import('react').CSSProperties;
}

export function Progress({ label, value, max = 100, className = '', style }: ProgressProps) {
  const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));

  return (
    <div className={`ui-progress ${className}`.trim()} style={style}>
      <div className="ui-progress__header">
        <span>{label}</span>
        <span className="tabular-nums">{pct}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="ui-progress__track"
      >
        <div className="ui-progress__fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Spinner({
  size = 'md',
  label,
  className = '',
  style,
}: {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
  style?: import('react').CSSProperties;
}) {
  const { messages } = useMosaicLocale();
  return (
    <span
      role="status"
      aria-label={label ?? messages.loading}
      className={`ui-spinner ${size !== 'sm' ? `ui-spinner--${size}` : ''} ${className}`.trim()}
      style={style}
    />
  );
}

export function Skeleton({
  width = '100%',
  height = 16,
  className = '',
  style,
}: {
  width?: string | number;
  height?: number;
  className?: string;
  style?: import('react').CSSProperties;
}) {
  return <div aria-hidden="true" className={`ui-skeleton ${className}`.trim()} style={{ width, height, ...style }} />;
}

export function ProgressRing({
  value,
  size = 54,
  strokeWidth = 5,
  label,
  className = '',
  style,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  className?: string;
  style?: import('react').CSSProperties;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;

  return (
    <div
      role="progressbar"
      aria-label={label ?? 'Progress'}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`ui-progress-ring ${className}`.trim()}
      style={{ width: size, height: size, ...style }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--bg-subtle)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={strokeWidth}
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset var(--dur-base) var(--ease-out)' }}
        />
      </svg>
      <span className="ui-progress-ring__text tabular-nums">{pct}%</span>
    </div>
  );
}
