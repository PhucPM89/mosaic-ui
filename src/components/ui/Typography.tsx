'use client';
import { forwardRef, type CSSProperties, type ReactNode } from 'react';

export const Heading = forwardRef<
  HTMLHeadingElement,
  { level?: 1 | 2 | 3; children: ReactNode; className?: string; style?: CSSProperties }
>(function Heading({ level = 2, children, className = '', style }, ref) {
  const TagName = (`h${level}` as 'h1' | 'h2' | 'h3');
  return (
    <TagName ref={ref} className={`ui-heading ui-heading--${level} ${className}`.trim()} style={style}>
      {children}
    </TagName>
  );
});

export const Text = forwardRef<
  HTMLSpanElement,
  {
    tone?: 'primary' | 'muted' | 'accent' | 'danger';
    size?: 'sm' | 'body' | 'heading';
    tabular?: boolean;
    children: ReactNode;
    className?: string;
    style?: CSSProperties;
  }
>(function Text({ tone = 'primary', size = 'body', tabular = false, children, className = '', style }, ref) {
  return (
    <span
      ref={ref}
      className={`ui-text ui-text--${tone} ui-text--${size} ${
        tabular ? 'tabular-nums' : ''
      } ${className}`.trim()}
      style={style}
    >
      {children}
    </span>
  );
});

export function Kbd({
  children,
  className = '',
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return <kbd className={`ui-kbd ${className}`.trim()} style={style}>{children}</kbd>;
}

export function Blockquote({
  children,
  cite,
  className = '',
  style,
}: {
  children: ReactNode;
  cite?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <blockquote className={`ui-blockquote ${className}`.trim()} style={style}>
      <p style={{ margin: 0 }}>{children}</p>
      {cite && <footer className="ui-blockquote__cite">{cite}</footer>}
    </blockquote>
  );
}
