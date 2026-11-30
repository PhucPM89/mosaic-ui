'use client';
import {
  memo,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Columns3, Download, Search } from 'lucide-react';
import { Checkbox } from './SelectionControls';
import { Skeleton } from './Progress';
import { Button } from './Button';
import { Popover } from './Overlay';
import { Pagination } from './Pagination';
import { useMosaicLocale } from './core/i18n';
import { isRtlElement } from './core/rtl';

export interface TableColumn<T> {
  key: string;
  header: string;
  numeric?: boolean;
  sortable?: boolean;
  width?: number;
  minWidth?: number;
  sortValue?: (row: T) => string | number;
  csvValue?: (row: T) => string | number;
  render: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  rows: readonly T[];
  columns: readonly TableColumn<T>[];
  getRowKey: (row: T) => string;
  compact?: boolean;
  loading?: boolean;
  emptyText?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  searchFilter?: (row: T, query: string) => boolean;
  exportCsvFilename?: string;
  columnToggle?: boolean;
  pageSize?: number;
  manualSorting?: boolean;
  onSortChange?: (sortKey: string | null, dir: 'asc' | 'desc') => void;
  manualPagination?: boolean;
  totalRows?: number;
  page?: number;
  onPageChange?: (page: number) => void;
  selectable?: boolean;
  selectedKeys?: ReadonlySet<string>;
  onToggleRow?: (key: string) => void;
  onToggleAll?: (checked: boolean) => void;
  onSelectionChange?: (keys: Set<string>) => void;
  bulkActions?: (selectedKeys: ReadonlySet<string>) => ReactNode;
  /** Enable window virtualization to keep DOM size bounded for 1,000–100,000+ rows. */
  virtualized?: boolean;
  /** Fixed row height in px used for virtualization math (default: 44). */
  rowHeight?: number;
  /** Scroll container max height in px when virtualized (default: 420). */
  viewportHeight?: number;
  /** Enable pointer-drag column width resizing. */
  resizableColumns?: boolean;
  /** Pin the first column to the inline-start edge during horizontal scroll. */
  stickyFirstColumn?: boolean;
  className?: string;
  style?: import('react').CSSProperties;
}

export function sanitizeCsvCell(raw: unknown): string {
  const str = raw === null || raw === undefined ? '' : String(raw);
  // Neutralize CSV formula injection in spreadsheet tools
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

interface TableRowItemProps<T> {
  row: T;
  rowKey: string;
  index: number;
  columns: readonly TableColumn<T>[];
  selectable: boolean;
  checked: boolean;
  onRowCheckboxClick: (index: number, key: string, shiftKey: boolean) => void;
}

const MemoTableRow = memo(function TableRowItem<T>({
  row,
  rowKey,
  index,
  columns,
  selectable,
  checked,
  onRowCheckboxClick,
}: TableRowItemProps<T>) {
  return (
    <tr className={checked ? 'ui-table__row--selected' : undefined}>
      {selectable && (
        <td
          onClick={(e: MouseEvent<HTMLTableCellElement>) => {
            if (e.shiftKey) {
              e.preventDefault();
              onRowCheckboxClick(index, rowKey, true);
            }
          }}
        >
          <Checkbox
            label=""
            ariaLabel={`Select row ${rowKey}`}
            checked={checked}
            onChange={() => onRowCheckboxClick(index, rowKey, false)}
          />
        </td>
      )}
      {columns.map((col) => (
        <td
          key={col.key}
          className={col.numeric ? 'tabular-nums' : undefined}
          style={col.numeric ? { textAlign: 'end' } : undefined}
        >
          {col.render(row)}
        </td>
      ))}
    </tr>
  );
}) as <T>(props: TableRowItemProps<T>) => ReactNode;

export function DataTable<T>({
  rows = [],
  columns = [],
  getRowKey,
  compact = false,
  loading = false,
  emptyText: emptyTextProp,
  searchable = false,
  searchPlaceholder: searchPlaceholderProp,
  searchFilter,
  exportCsvFilename,
  columnToggle = false,
  pageSize,
  manualSorting = false,
  onSortChange,
  manualPagination = false,
  totalRows,
  page: controlledPage,
  onPageChange,
  selectable = false,
  selectedKeys,
  onToggleRow,
  onToggleAll,
  onSelectionChange,
  bulkActions,
  virtualized = false,
  rowHeight = 44,
  viewportHeight = 420,
  resizableColumns = false,
  stickyFirstColumn = false,
  className,
  style,
}: DataTableProps<T>) {
  const { messages } = useMosaicLocale();
  const emptyText = emptyTextProp ?? messages.emptyTable;
  const searchPlaceholder = searchPlaceholderProp ?? messages.searchTable;
  const [scrollTop, setScrollTop] = useState(0);
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [internalPage, setInternalPage] = useState(1);
  const [colWidths, setColWidths] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const col of columns) {
      if (col.width !== undefined) initial[col.key] = col.width;
    }
    return initial;
  });

  const startResize = (
    e: ReactPointerEvent<HTMLDivElement>,
    col: TableColumn<T>
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const th = e.currentTarget.parentElement;
    const startX = e.clientX;
    const startWidth = colWidths[col.key] ?? col.width ?? th?.getBoundingClientRect().width ?? 140;
    const minW = col.minWidth ?? 80;
    const rtlFactor = isRtlElement(th) ? -1 : 1;

    const onMove = (moveEvent: PointerEvent) => {
      if (!Number.isFinite(moveEvent.clientX) || !Number.isFinite(startX)) return;
      const dx = (moveEvent.clientX - startX) * rtlFactor;
      const nextWidth = Math.max(minW, Math.round(startWidth + dx));
      setColWidths((prev) => ({ ...prev, [col.key]: nextWidth }));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  useEffect(() => {
    if (!virtualized) return;
    setScrollTop(0);
    if (scrollWrapRef.current) {
      scrollWrapRef.current.scrollTop = 0;
    }
  }, [virtualized, deferredQuery, sortKey, sortDir, controlledPage, internalPage]);
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(() => new Set());
  const lastAnchorIndexRef = useRef<number | null>(null);

  const activePage = controlledPage ?? internalPage;
  const setActivePage = (next: number) => {
    if (controlledPage === undefined) setInternalPage(next);
    onPageChange?.(next);
  };

  const handleSort = (col: TableColumn<T>) => {
    if (!col.sortable) return;
    let nextKey: string | null = sortKey;
    let nextDir: 'asc' | 'desc' = sortDir;

    if (sortKey !== col.key) {
      nextKey = col.key;
      nextDir = 'asc';
    } else if (sortDir === 'asc') {
      nextDir = 'desc';
    } else {
      nextKey = null;
      nextDir = 'asc';
    }

    setSortKey(nextKey);
    setSortDir(nextDir);
    onSortChange?.(nextKey, nextDir);
  };

  const visibleColumns = useMemo(
    () => columns.filter((col) => !hiddenCols.has(col.key)),
    [columns, hiddenCols]
  );

  const filteredRows = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!searchable || !q) return rows;
    if (searchFilter) return rows.filter((r) => searchFilter(r, q));
    return rows.filter((r) =>
      columns.some((col) => {
        const raw =
          col.sortValue?.(r) ??
          col.csvValue?.(r) ??
          (r && typeof r === 'object' ? (r as Record<string, unknown>)[col.key] : undefined);
        return raw !== undefined && raw !== null && String(raw).toLowerCase().includes(q);
      })
    );
  }, [columns, deferredQuery, rows, searchFilter, searchable]);

  const activeCol = visibleColumns.find((c) => c.key === sortKey);
  const sortedRows = useMemo(() => {
    if (manualSorting || !activeCol || !activeCol.sortValue) return filteredRows;
    return [...filteredRows].sort((a, b) => {
      const av = activeCol.sortValue!(a);
      const bv = activeCol.sortValue!(b);
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [activeCol, filteredRows, manualSorting, sortDir]);

  const effectiveTotal = manualPagination ? totalRows ?? sortedRows.length : sortedRows.length;
  const totalPages = pageSize ? Math.max(1, Math.ceil(effectiveTotal / pageSize)) : 1;
  const safePage = Math.min(activePage, totalPages);
  const displayedRows = useMemo(() => {
    if (manualPagination || !pageSize) return sortedRows;
    const start = (safePage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [manualPagination, pageSize, safePage, sortedRows]);

  // Compute selection strictly against visible sortedRows
  const visibleSelectedCount = useMemo(() => {
    if (!selectedKeys || selectedKeys.size === 0) return 0;
    let count = 0;
    for (const r of sortedRows) {
      if (selectedKeys.has(getRowKey(r))) count += 1;
    }
    return count;
  }, [getRowKey, selectedKeys, sortedRows]);

  const allSelected = sortedRows.length > 0 && visibleSelectedCount === sortedRows.length;
  const someSelected = visibleSelectedCount > 0 && visibleSelectedCount < sortedRows.length;
  const totalCols = visibleColumns.length + (selectable ? 1 : 0);

  const handleRowCheckboxClick = (index: number, key: string, shiftKey: boolean) => {
    if (shiftKey && lastAnchorIndexRef.current !== null && selectedKeys) {
      const start = Math.min(lastAnchorIndexRef.current, index);
      const end = Math.max(lastAnchorIndexRef.current, index);
      const next = new Set(selectedKeys);
      for (let i = start; i <= end; i++) {
        const r = displayedRows[i];
        if (r) next.add(getRowKey(r));
      }
      if (onSelectionChange) {
        onSelectionChange(next);
      } else if (onToggleRow) {
        for (let i = start; i <= end; i++) {
          const r = displayedRows[i];
          if (r) {
            const rk = getRowKey(r);
            if (!selectedKeys.has(rk)) onToggleRow(rk);
          }
        }
      }
      return;
    }

    lastAnchorIndexRef.current = index;
    if (onSelectionChange && selectedKeys) {
      const next = new Set(selectedKeys);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      onSelectionChange(next);
    } else {
      onToggleRow?.(key);
    }
  };

  const handleExportCsv = () => {
    const headers = visibleColumns.map((c) => sanitizeCsvCell(c.header)).join(',');
    const body = sortedRows
      .map((row) =>
        visibleColumns
          .map((c) => {
            const raw = c.csvValue?.(row) ?? c.sortValue?.(row) ?? (row as Record<string, unknown>)[c.key] ?? '';
            return sanitizeCsvCell(raw);
          })
          .join(',')
      )
      .join('\n');
    // Prepend UTF-8 BOM for clean Excel Vietnamese diacritic support
    const blob = new Blob([`\uFEFF${headers}\n${body}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = exportCsvFilename ?? 'export.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const showToolbar = searchable || columnToggle || Boolean(exportCsvFilename);
  const totalSelectedCount = selectedKeys?.size ?? 0;

  return (
    <div className={className} style={style}>
      {showToolbar && (
        <div className="ui-table-toolbar">
          {searchable ? (
            <div className="ui-field__control" style={{ maxWidth: 280, minHeight: 34, flex: '1 1 200px' }}>
              <Search size={14} className="ui-field__affix" aria-hidden="true" />
              <input
                type="text"
                value={query}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="ui-field__input"
                style={{ fontSize: 'var(--text-sm)' }}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActivePage(1);
                }}
              />
            </div>
          ) : (
            <div />
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {columnToggle && (
              <Popover
                trigger={(props) => (
                  <Button variant="secondary" size="sm" leftIcon={<Columns3 size={14} />} {...props}>
                    {messages.columns}
                  </Button>
                )}
              >
                {() => (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <span className="ui-field__label">Visible columns</span>
                    {columns.map((col) => (
                      <Checkbox
                        key={col.key}
                        label={col.header}
                        checked={!hiddenCols.has(col.key)}
                        onChange={(checked) => {
                          setHiddenCols((prev) => {
                            const next = new Set(prev);
                            if (checked) next.delete(col.key);
                            else if (visibleColumns.length > 1) next.add(col.key);
                            return next;
                          });
                        }}
                      />
                    ))}
                  </div>
                )}
              </Popover>
            )}
            {exportCsvFilename && (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Download size={14} />}
                onClick={handleExportCsv}
              >
                {messages.exportCsv}
              </Button>
            )}
          </div>
        </div>
      )}

      {selectable && selectedKeys && totalSelectedCount > 0 && bulkActions && (
        <div className="ui-table-bulk">
          <span className="tabular-nums">{messages.selectedRows(totalSelectedCount)}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {bulkActions(selectedKeys)}
          </div>
        </div>
      )}

      <div
        ref={scrollWrapRef}
        className={`ui-table-wrap ${virtualized ? 'ui-table-wrap--virtual' : ''}`.trim()}
        style={virtualized ? { maxHeight: viewportHeight } : undefined}
        onScroll={virtualized ? (e) => setScrollTop(e.currentTarget.scrollTop) : undefined}
      >
        <table
          className={[
            'ui-table',
            compact ? 'ui-table--compact' : '',
            resizableColumns ? 'ui-table--resizable' : '',
            stickyFirstColumn ? 'ui-table--sticky-first' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <thead>
            <tr>
              {selectable && (onToggleAll || onSelectionChange) && (
                <th style={{ width: 44 }}>
                  <Checkbox
                    label=""
                    ariaLabel={messages.selectAllRows}
                    checked={allSelected}
                    indeterminate={someSelected}
                    onChange={(checked) => {
                      if (onSelectionChange) {
                        onSelectionChange(
                          checked ? new Set(sortedRows.map(getRowKey)) : new Set()
                        );
                      } else {
                        onToggleAll?.(checked);
                      }
                    }}
                  />
                </th>
              )}
              {visibleColumns.map((col) => {
                const width = colWidths[col.key] ?? col.width;
                const thStyle = {
                  ...(col.numeric ? { textAlign: 'end' as const } : undefined),
                  ...(width !== undefined ? { width, minWidth: col.minWidth ?? 80 } : undefined),
                };
                return (
                  <th key={col.key} style={Object.keys(thStyle).length ? thStyle : undefined}>
                    {col.sortable ? (
                      <button
                        type="button"
                        className="ui-table__sort-btn"
                        onClick={() => handleSort(col)}
                      >
                        <span>{col.header}</span>
                        {sortKey === col.key ? (
                          sortDir === 'asc' ? (
                            <ArrowUp size={13} aria-hidden="true" />
                          ) : (
                            <ArrowDown size={13} aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown size={13} aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                    {resizableColumns && (
                      <div
                        role="separator"
                        aria-orientation="vertical"
                        aria-label={`Resize ${col.header}`}
                        data-resize-handle={col.key}
                        className="ui-table__resize-handle"
                        onPointerDown={(e) => startResize(e, col)}
                      />
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [0, 1, 2].map((idx) => (
                <tr key={`skeleton-${idx}`}>
                  <td colSpan={totalCols}>
                    <Skeleton height={18} />
                  </td>
                </tr>
              ))
            ) : displayedRows.length === 0 ? (
              <tr>
                <td colSpan={totalCols} className="ui-table__empty">
                  {emptyText}
                </td>
              </tr>
            ) : (
              (() => {
                const overscan = 6;
                const startIdx = virtualized
                  ? Math.max(0, Math.floor(scrollTop / rowHeight) - overscan)
                  : 0;
                const visibleCount = virtualized
                  ? Math.ceil(viewportHeight / rowHeight) + overscan * 2
                  : displayedRows.length;
                const endIdx = virtualized
                  ? Math.min(displayedRows.length, startIdx + visibleCount)
                  : displayedRows.length;
                const topSpacer = virtualized ? startIdx * rowHeight : 0;
                const bottomSpacer = virtualized
                  ? Math.max(0, (displayedRows.length - endIdx) * rowHeight)
                  : 0;
                const slice = virtualized ? displayedRows.slice(startIdx, endIdx) : displayedRows;

                return (
                  <>
                    {topSpacer > 0 && (
                      <tr aria-hidden="true">
                        <td colSpan={totalCols} style={{ height: topSpacer, padding: 0, border: 'none' }} />
                      </tr>
                    )}
                    {slice.map((row, localIdx) => {
                      const idx = startIdx + localIdx;
                      const key = getRowKey(row);
                      const checked = selectedKeys?.has(key) ?? false;
                      return (
                        <MemoTableRow
                          key={key}
                          row={row}
                          rowKey={key}
                          index={idx}
                          columns={visibleColumns}
                          selectable={selectable && Boolean(onToggleRow || onSelectionChange)}
                          checked={checked}
                          onRowCheckboxClick={handleRowCheckboxClick}
                        />
                      );
                    })}
                    {bottomSpacer > 0 && (
                      <tr aria-hidden="true">
                        <td colSpan={totalCols} style={{ height: bottomSpacer, padding: 0, border: 'none' }} />
                      </tr>
                    )}
                  </>
                );
              })()
            )}
          </tbody>
        </table>
      </div>

      {pageSize && totalPages > 1 && (
        <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
          <Pagination page={safePage} totalPages={totalPages} onPageChange={setActivePage} />
        </div>
      )}
    </div>
  );
}
