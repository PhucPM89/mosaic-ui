'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMosaicLocale } from './core/i18n';

export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  siblingCount?: number;
  className?: string;
  style?: import('react').CSSProperties;
}

function buildRange(page: number, total: number, siblings: number): (number | 'ellipsis')[] {
  const totalNumbers = siblings * 2 + 5;
  if (total <= totalNumbers) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const leftSibling = Math.max(page - siblings, 1);
  const rightSibling = Math.min(page + siblings, total);
  const showLeftDots = leftSibling > 2;
  const showRightDots = rightSibling < total - 1;

  if (!showLeftDots && showRightDots) {
    const leftCount = 3 + 2 * siblings;
    return [...Array.from({ length: leftCount }, (_, i) => i + 1), 'ellipsis', total];
  }

  if (showLeftDots && !showRightDots) {
    const rightCount = 3 + 2 * siblings;
    const start = total - rightCount + 1;
    return [1, 'ellipsis', ...Array.from({ length: rightCount }, (_, i) => start + i)];
  }

  const middle = Array.from(
    { length: rightSibling - leftSibling + 1 },
    (_, i) => leftSibling + i
  );
  return [1, 'ellipsis', ...middle, 'ellipsis', total];
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  siblingCount = 1,
  className = '',
  style,
}: PaginationProps) {
  const { messages } = useMosaicLocale();
  const items = buildRange(page, totalPages, siblingCount);

  return (
    <nav aria-label={messages.pagination} className={`ui-pagination ${className}`.trim()} style={style}>
      <button
        type="button"
        className="ui-pagination__btn"
        aria-label={messages.previousPage}
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft size={15} />
      </button>

      {items.map((item, idx) =>
        item === 'ellipsis' ? (
          <span key={`ellipsis-${idx}`} className="ui-pagination__ellipsis" aria-hidden="true">
            ...
          </span>
        ) : (
          <button
            key={item}
            type="button"
            className="ui-pagination__btn"
            aria-label={`Page ${item}`}
            aria-current={item === page ? 'page' : undefined}
            onClick={() => onPageChange(item)}
          >
            {item}
          </button>
        )
      )}

      <button
        type="button"
        className="ui-pagination__btn"
        aria-label={messages.nextPage}
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRight size={15} />
      </button>
    </nav>
  );
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
}

export function Breadcrumbs({
  items = [],
  className = '',
  style,
}: {
  items: readonly BreadcrumbItem[];
  className?: string;
  style?: import('react').CSSProperties;
}) {
  const { messages } = useMosaicLocale();
  return (
    <nav aria-label={messages.breadcrumb} className={className || undefined} style={style}>
      <ol className="ui-breadcrumbs">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="ui-breadcrumbs__item">
              {idx > 0 && (
                <ChevronRight
                  size={14}
                  aria-hidden="true"
                  style={{ color: 'var(--text-muted)' }}
                />
              )}
              {isLast ? (
                <span aria-current="page" className="ui-breadcrumbs__current">
                  {item.label}
                </span>
              ) : (
                <a
                  href={item.href ?? '#'}
                  className="ui-breadcrumbs__link"
                  onClick={(e) => {
                    if (item.onClick) {
                      e.preventDefault();
                      item.onClick();
                    }
                  }}
                >
                  {item.label}
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
