'use client';
import { forwardRef, useId, useMemo, useState, type CSSProperties } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { isRtlElement } from './core/rtl';

export interface StatCardProps {
  label: string;
  value: string;
  delta?: string;
  trend?: 'up' | 'down' | 'neutral';
  sparkline?: readonly number[];
  className?: string;
  style?: CSSProperties;
}

export const StatCard = forwardRef<HTMLDivElement, StatCardProps>(function StatCard(
  { label, value, delta, trend = 'neutral', sparkline, className = '', style },
  ref,
) {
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
    <div ref={ref} className={`ui-stat-card ${className}`.trim()} style={style}>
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
});
