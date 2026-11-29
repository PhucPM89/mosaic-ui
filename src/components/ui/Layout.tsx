'use client';
import type { CSSProperties, ReactNode } from 'react';

export interface StackProps {
  direction?: 'vertical' | 'horizontal';
  gap?: number;
  align?: CSSProperties['alignItems'];
  justify?: CSSProperties['justifyContent'];
  wrap?: boolean;
  children: ReactNode;
  className?: string;
}

/**
 * Vertical or horizontal flex stack with consistent gap spacing.
 * EN: Replaces ad-hoc flex wrapper divs with a predictable alignment primitive.
 * VI: Khối xếp dọc hoặc ngang chuẩn hóa khoảng cách gap và căn chỉnh.
 */
export function Stack({
  direction = 'vertical',
  gap = 12,
  align = direction === 'horizontal' ? 'center' : 'stretch',
  justify = 'flex-start',
  wrap = false,
  children,
  className = '',
}: StackProps) {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexDirection: direction === 'horizontal' ? 'row' : 'column',
        gap,
        alignItems: align,
        justifyContent: justify,
        flexWrap: wrap ? 'wrap' : 'nowrap',
      }}
    >
      {children}
    </div>
  );
}

export interface GridProps {
  columns?: number | string;
  minItemWidth?: number;
  gap?: number;
  children: ReactNode;
}

export function Grid({ columns, minItemWidth = 220, gap = 16, children }: GridProps) {
  const gridTemplateColumns =
    typeof columns === 'number'
      ? `repeat(${columns}, minmax(0, 1fr))`
      : columns ?? `repeat(auto-fit, minmax(${minItemWidth}px, 1fr))`;

  return (
    <div style={{ display: 'grid', gridTemplateColumns, gap }}>
      {children}
    </div>
  );
}

export function Divider({
  orientation = 'horizontal',
  label,
}: {
  orientation?: 'horizontal' | 'vertical';
  label?: string;
}) {
  if (orientation === 'vertical') {
    return <span role="separator" aria-orientation="vertical" className="ui-divider-vertical" />;
  }
  if (label) {
    return (
      <div role="separator" className="ui-divider-labeled">
        <span className="ui-divider-labeled__line" />
        <span className="ui-divider-labeled__text">{label}</span>
        <span className="ui-divider-labeled__line" />
      </div>
    );
  }
  return <hr className="ui-divider" />;
}

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="ui-empty-state">
      {icon && <div className="ui-empty-state__icon">{icon}</div>}
      <div className="ui-empty-state__title">{title}</div>
      {description && <p className="ui-empty-state__desc">{description}</p>}
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
}

export function ScrollArea({
  maxHeight = 240,
  children,
}: {
  maxHeight?: number | string;
  children: ReactNode;
}) {
  return (
    <div className="ui-scroll-area" style={{ maxHeight }}>
      {children}
    </div>
  );
}
