'use client';
import { forwardRef, type CSSProperties, type ReactNode } from 'react';

export interface StackProps {
  direction?: 'vertical' | 'horizontal';
  gap?: number;
  align?: CSSProperties['alignItems'];
  justify?: CSSProperties['justifyContent'];
  wrap?: boolean;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/**
 * Vertical or horizontal flex stack with consistent gap spacing.
 * EN: Replaces ad-hoc flex wrapper divs with a predictable alignment primitive.
 * VI: Khối xếp dọc hoặc ngang chuẩn hóa khoảng cách gap và căn chỉnh.
 */
export const Stack = forwardRef<HTMLDivElement, StackProps>(function Stack(
  {
    direction = 'vertical',
    gap = 12,
    align = direction === 'horizontal' ? 'center' : 'stretch',
    justify = 'flex-start',
    wrap = false,
    children,
    className = '',
    style,
  },
  ref,
) {
  return (
    <div
      ref={ref}
      className={className}
      style={{
        display: 'flex',
        flexDirection: direction === 'horizontal' ? 'row' : 'column',
        gap,
        alignItems: align,
        justifyContent: justify,
        flexWrap: wrap ? 'wrap' : 'nowrap',
        ...style,
      }}
    >
      {children}
    </div>
  );
});

export interface GridProps {
  columns?: number | string;
  minItemWidth?: number;
  gap?: number;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export const Grid = forwardRef<HTMLDivElement, GridProps>(function Grid(
  { columns, minItemWidth = 220, gap = 16, children, className = '', style },
  ref,
) {
  const gridTemplateColumns =
    typeof columns === 'number'
      ? `repeat(${columns}, minmax(0, 1fr))`
      : columns ?? `repeat(auto-fit, minmax(${minItemWidth}px, 1fr))`;

  return (
    <div ref={ref} className={className || undefined} style={{ display: 'grid', gridTemplateColumns, gap, ...style }}>
      {children}
    </div>
  );
});

export function Divider({
  orientation = 'horizontal',
  label,
  className = '',
  style,
}: {
  orientation?: 'horizontal' | 'vertical';
  label?: string;
  className?: string;
  style?: CSSProperties;
}) {
  if (orientation === 'vertical') {
    return <span role="separator" aria-orientation="vertical" className={`ui-divider-vertical ${className}`.trim()} style={style} />;
  }
  if (label) {
    return (
      <div role="separator" className={`ui-divider-labeled ${className}`.trim()} style={style}>
        <span className="ui-divider-labeled__line" />
        <span className="ui-divider-labeled__text">{label}</span>
        <span className="ui-divider-labeled__line" />
      </div>
    );
  }
  return <hr className={`ui-divider ${className}`.trim()} style={style} />;
}

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function EmptyState({ icon, title, description, action, className = '', style }: EmptyStateProps) {
  return (
    <div className={`ui-empty-state ${className}`.trim()} style={style}>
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
  className = '',
  style,
}: {
  maxHeight?: number | string;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={`ui-scroll-area ${className}`.trim()} style={{ maxHeight, ...style }}>
      {children}
    </div>
  );
}
