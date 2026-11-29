import { memo, useDeferredValue, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Columns3, Download, Search } from 'lucide-react';
import { Checkbox } from './SelectionControls';
import { Skeleton } from './Disclosure';
import { Button } from './Button';
import { Popover } from './Overlay';
import { Pagination } from './Pagination';

export interface TableColumn<T> {
  key: string;
  header: string;
  numeric?: boolean;
  sortable?: boolean;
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
  selectable?: boolean;
  selectedKeys?: ReadonlySet<string>;
  onToggleRow?: (key: string) => void;
  onToggleAll?: (checked: boolean) => void;
  onSelectionChange?: (keys: Set<string>) => void;
  bulkActions?: (selectedKeys: ReadonlySet<string>) => ReactNode;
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
          style={col.numeric ? { textAlign: 'right' } : undefined}
        >
          {col.render(row)}
        </td>
      ))}
    </tr>
  );
}) as <T>(props: TableRowItemProps<T>) => ReactNode;

export function DataTable<T>({
  rows,
  columns,
  getRowKey,
  compact = false,
  loading = false,
  emptyText = 'No records match the current filter.',
  searchable = false,
  searchPlaceholder = 'Filter rows...',
  searchFilter,
  exportCsvFilename,
  columnToggle = false,
  pageSize,
  selectable = false,
  selectedKeys,
  onToggleRow,
  onToggleAll,
  onSelectionChange,
  bulkActions,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [page, setPage] = useState(1);
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(() => new Set());
  const lastAnchorIndexRef = useRef<number | null>(null);

  const handleSort = (col: TableColumn<T>) => {
    if (!col.sortable) return;
    if (sortKey !== col.key) {
      setSortKey(col.key);
      setSortDir('asc');
    } else if (sortDir === 'asc') {
      setSortDir('desc');
    } else {
      // 3-state sort cycle: asc -> desc -> unsorted
      setSortKey(null);
    }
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
        const val = col.sortValue?.(r) ?? col.csvValue?.(r);
        return val !== undefined && String(val).toLowerCase().includes(q);
      })
    );
  }, [columns, deferredQuery, rows, searchFilter, searchable]);

  const activeCol = visibleColumns.find((c) => c.key === sortKey);
  const sortedRows = useMemo(() => {
    if (!activeCol || !activeCol.sortValue) return filteredRows;
    return [...filteredRows].sort((a, b) => {
      const av = activeCol.sortValue!(a);
      const bv = activeCol.sortValue!(b);
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [activeCol, filteredRows, sortDir]);

  const totalPages = pageSize ? Math.max(1, Math.ceil(sortedRows.length / pageSize)) : 1;
  const safePage = Math.min(page, totalPages);
  const displayedRows = useMemo(() => {
    if (!pageSize) return sortedRows;
    const start = (safePage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [pageSize, safePage, sortedRows]);

  const selectedCount = selectedKeys?.size ?? 0;
  const allSelected = sortedRows.length > 0 && selectedCount === sortedRows.length;
  const someSelected = selectedCount > 0 && selectedCount < sortedRows.length;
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
    const headers = visibleColumns.map((c) => `"${c.header.replace(/"/g, '""')}"`).join(',');
    const body = sortedRows
      .map((row) =>
        visibleColumns
          .map((c) => {
            const raw = c.csvValue?.(row) ?? c.sortValue?.(row) ?? '';
            return `"${String(raw).replace(/"/g, '""')}"`;
          })
          .join(',')
      )
      .join('\n');
    const blob = new Blob([`${headers}\n${body}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = exportCsvFilename ?? 'export.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const showToolbar = searchable || columnToggle || Boolean(exportCsvFilename);

  return (
    <div>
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
                  setPage(1);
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
                    Columns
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
                Export CSV
              </Button>
            )}
          </div>
        </div>
      )}

      {selectable && selectedKeys && selectedCount > 0 && bulkActions && (
        <div className="ui-table-bulk">
          <span className="tabular-nums">{selectedCount} selected</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {bulkActions(selectedKeys)}
          </div>
        </div>
      )}

      <div className="ui-table-wrap">
        <table className={`ui-table ${compact ? 'ui-table--compact' : ''}`.trim()}>
          <thead>
            <tr>
              {selectable && (onToggleAll || onSelectionChange) && (
                <th style={{ width: 44 }}>
                  <Checkbox
                    label=""
                    ariaLabel="Select all rows"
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
              {visibleColumns.map((col) => (
                <th key={col.key} style={col.numeric ? { textAlign: 'right' } : undefined}>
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
                </th>
              ))}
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
              displayedRows.map((row, idx) => {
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
              })
            )}
          </tbody>
        </table>
      </div>

      {pageSize && totalPages > 1 && (
        <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
          <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
