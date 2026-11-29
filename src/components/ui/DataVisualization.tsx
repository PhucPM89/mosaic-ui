'use client';
import { useId, useMemo, useState, type ReactNode } from 'react';
import { Check, Copy, TrendingDown, TrendingUp } from 'lucide-react';
import { useClipboard } from './core/hooks';
import { isRtlElement } from './core/rtl';
import { Button } from './Button';

export interface StatCardProps {
  label: string;
  value: string;
  delta?: string;
  trend?: 'up' | 'down' | 'neutral';
  sparkline?: readonly number[];
}

export function StatCard({
  label,
  value,
  delta,
  trend = 'neutral',
  sparkline,
}: StatCardProps) {
  const gradId = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const chart = useMemo(() => {
    if (!sparkline || sparkline.length < 2) return null;
    const w = 120;
    const h = 36;
    const min = Math.min(...sparkline);
    const max = Math.max(...sparkline);
    const span = max - min || 1;
    const points = sparkline.map((v, idx) => {
      const x = (idx / (sparkline.length - 1)) * w;
      const y = h - 5 - ((v - min) / span) * (h - 10);
      return { x, y, v };
    });
    const pathD = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(' ');
    const areaD = `${pathD} L${w},${h} L0,${h} Z`;
    return { points, pathD, areaD, w, h };
  }, [sparkline]);

  const activePoint = chart && hoverIdx !== null ? chart.points[hoverIdx] : null;

  return (
    <div className="ui-stat-card">
      <div className="ui-stat-card__top">
        <span className="ui-stat-card__label">{label}</span>
        {activePoint ? (
          <span className="ui-stat-card__delta ui-stat-card__delta--neutral tabular-nums">
            Point: {activePoint.v}
          </span>
        ) : (
          delta && (
            <span className={`ui-stat-card__delta ui-stat-card__delta--${trend} tabular-nums`}>
              {trend === 'up' && <TrendingUp size={13} aria-hidden="true" />}
              {trend === 'down' && <TrendingDown size={13} aria-hidden="true" />}
              {delta}
            </span>
          )
        )}
      </div>
      <div className="ui-stat-card__bottom">
        <span className="ui-stat-card__value tabular-nums">{value}</span>
        {chart && (
          <svg
            viewBox={`0 0 ${chart.w} ${chart.h}`}
            width="112"
            height="34"
            aria-hidden="true"
            className="ui-stat-card__spark"
            onMouseLeave={() => setHoverIdx(null)}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              if (rect.width <= 0) return;
              const rtl = isRtlElement(e.currentTarget);
              const rawRatio = rtl
                ? (rect.right - e.clientX) / rect.width
                : (e.clientX - rect.left) / rect.width;
              const ratio = Math.min(1, Math.max(0, rawRatio));
              setHoverIdx(Math.round(ratio * (chart.points.length - 1)));
            }}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.22" />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={chart.areaD} fill={`url(#${gradId})`} />
            <path d={chart.pathD} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" />
            {activePoint && (
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="3.2"
                fill="var(--bg-surface)"
                stroke="var(--accent)"
                strokeWidth="2"
              />
            )}
          </svg>
        )}
      </div>
    </div>
  );
}

export interface TimelineEntry {
  id: string;
  title: string;
  timestamp: string;
  description?: string;
  tone?: 'default' | 'accent' | 'success';
  icon?: ReactNode;
}

export function Timeline({ entries }: { entries: readonly TimelineEntry[] }) {
  return (
    <ol className="ui-timeline">
      {entries.map((entry) => (
        <li key={entry.id} className="ui-timeline__item">
          <span
            className={`ui-timeline__dot ${
              entry.tone && entry.tone !== 'default' ? `ui-timeline__dot--${entry.tone}` : ''
            }`.trim()}
            aria-hidden="true"
          >
            {entry.icon}
          </span>
          <div className="ui-timeline__body">
            <div className="ui-timeline__header">
              <span className="ui-timeline__title">{entry.title}</span>
              <span className="ui-timeline__time tabular-nums">{entry.timestamp}</span>
            </div>
            {entry.description && <div className="ui-timeline__desc">{entry.description}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function CodeBlock({
  code,
  filename,
}: {
  code: string;
  filename?: string;
}) {
  const { copy, copied } = useClipboard();

  return (
    <div className="ui-codeblock">
      <div className="ui-codeblock__bar">
        <span className="ui-codeblock__title">{filename ?? 'TSX'}</span>
        <Button
          size="sm"
          variant="ghost"
          leftIcon={copied ? <Check size={14} /> : <Copy size={14} />}
          onClick={() => copy(code)}
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <pre className="ui-codeblock__pre">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export interface DescriptionItem {
  label: string;
  value: ReactNode;
}

export function DescriptionList({ items }: { items: readonly DescriptionItem[] }) {
  return (
    <dl className="ui-desc-list">
      {items.map((item) => (
        <div key={item.label} className="ui-desc-list__row">
          <dt className="ui-desc-list__term">{item.label}</dt>
          <dd className="ui-desc-list__val">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export interface BarListItem {
  id: string;
  label: string;
  value: number;
  formattedValue?: string;
}

export function BarList({ items }: { items: readonly BarListItem[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    <div className="ui-barlist">
      {items.map((item) => (
        <div key={item.id} className="ui-barlist__row">
          <div className="ui-barlist__track">
            <div
              className="ui-barlist__fill"
              style={{ width: `${(item.value / max) * 100}%` }}
            />
            <span className="ui-barlist__label">{item.label}</span>
          </div>
          <span className="ui-barlist__value tabular-nums">
            {item.formattedValue ?? item.value}
          </span>
        </div>
      ))}
    </div>
  );
}
