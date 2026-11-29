'use client';
import type { ReactNode } from 'react';

export function Heading({
  level = 2,
  children,
}: {
  level?: 1 | 2 | 3;
  children: ReactNode;
}) {
  const TagName = (`h${level}` as 'h1' | 'h2' | 'h3');
  return <TagName className={`ui-heading ui-heading--${level}`}>{children}</TagName>;
}

export function Text({
  tone = 'primary',
  size = 'body',
  tabular = false,
  children,
}: {
  tone?: 'primary' | 'muted' | 'accent' | 'danger';
  size?: 'sm' | 'body' | 'heading';
  tabular?: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className={`ui-text ui-text--${tone} ui-text--${size} ${
        tabular ? 'tabular-nums' : ''
      }`.trim()}
    >
      {children}
    </span>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="ui-kbd">{children}</kbd>;
}

export function Blockquote({
  children,
  cite,
}: {
  children: ReactNode;
  cite?: string;
}) {
  return (
    <blockquote className="ui-blockquote">
      <p style={{ margin: 0 }}>{children}</p>
      {cite && <footer className="ui-blockquote__cite">{cite}</footer>}
    </blockquote>
  );
}
