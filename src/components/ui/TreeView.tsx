'use client';
import { useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronRight, File, Folder, FolderOpen } from 'lucide-react';
import { useControllableState } from './core/useControllableState';
import { useMosaicLocale } from './core/i18n';

export interface TreeNode {
  id: string;
  label: string;
  meta?: string;
  icon?: ReactNode;
  children?: readonly TreeNode[];
}

export interface TreeViewProps {
  nodes: readonly TreeNode[];
  selectedId?: string | null;
  defaultSelectedId?: string | null;
  onSelect?: (id: string) => void;
  defaultExpandedIds?: readonly string[];
  searchQuery?: string;
}

interface FlatItem {
  node: TreeNode;
  depth: number;
  hasChildren: boolean;
  parentId: string | null;
}

function filterTree(
  nodes: readonly TreeNode[],
  query: string,
  expandedOut: Set<string>
): TreeNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...nodes];

  const out: TreeNode[] = [];
  for (const node of nodes) {
    const filteredChildren = node.children ? filterTree(node.children, q, expandedOut) : [];
    const selfMatches = node.label.toLowerCase().includes(q);
    if (selfMatches || filteredChildren.length > 0) {
      if (filteredChildren.length > 0) expandedOut.add(node.id);
      out.push({
        ...node,
        children: filteredChildren.length > 0 ? filteredChildren : undefined,
      });
    }
  }
  return out;
}

function flattenVisible(
  nodes: readonly TreeNode[],
  expanded: ReadonlySet<string>,
  depth = 0,
  parentId: string | null = null
): FlatItem[] {
  const out: FlatItem[] = [];
  for (const node of nodes) {
    const hasChildren = Boolean(node.children && node.children.length > 0);
    out.push({ node, depth, hasChildren, parentId });
    if (hasChildren && expanded.has(node.id)) {
      out.push(...flattenVisible(node.children!, expanded, depth + 1, node.id));
    }
  }
  return out;
}

export function TreeView({
  nodes,
  selectedId,
  defaultSelectedId = null,
  onSelect,
  defaultExpandedIds = [],
  searchQuery = '',
}: TreeViewProps) {
  const [currentSelected, setCurrentSelected] = useControllableState<string | null>({
    value: selectedId,
    defaultValue: defaultSelectedId,
    onChange: (next) => {
      if (next !== null) onSelect?.(next);
    },
  });
  const { messages } = useMosaicLocale();
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(defaultExpandedIds));
  const rowRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const visible = useMemo(() => {
    if (!searchQuery.trim()) {
      return flattenVisible(nodes, expanded);
    }
    const autoExpanded = new Set(expanded);
    const filtered = filterTree(nodes, searchQuery, autoExpanded);
    return flattenVisible(filtered, autoExpanded);
  }, [expanded, nodes, searchQuery]);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const item = visible[index];
    if (!item) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = visible[Math.min(visible.length - 1, index + 1)];
      if (next) rowRefs.current[next.node.id]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = visible[Math.max(0, index - 1)];
      if (prev) rowRefs.current[prev.node.id]?.focus();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      if (item.hasChildren && !expanded.has(item.node.id)) {
        toggleExpand(item.node.id);
      } else if (item.hasChildren && visible[index + 1]) {
        rowRefs.current[visible[index + 1].node.id]?.focus();
      }
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      if (item.hasChildren && expanded.has(item.node.id)) {
        toggleExpand(item.node.id);
      } else if (item.parentId) {
        rowRefs.current[item.parentId]?.focus();
      }
    } else if (event.key === 'Home') {
      event.preventDefault();
      if (visible[0]) rowRefs.current[visible[0].node.id]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      const last = visible[visible.length - 1];
      if (last) rowRefs.current[last.node.id]?.focus();
    }
  };

  return (
    <div role="tree" aria-label={messages.hierarchy} className="ui-tree">
      {visible.map((item, idx) => {
        const isExpanded =
          item.hasChildren &&
          (expanded.has(item.node.id) || Boolean(searchQuery.trim()));
        const isSelected = currentSelected === item.node.id;
        return (
          <button
            key={item.node.id}
            ref={(el) => {
              rowRefs.current[item.node.id] = el;
            }}
            type="button"
            role="treeitem"
            aria-level={item.depth + 1}
            aria-expanded={item.hasChildren ? isExpanded : undefined}
            aria-selected={isSelected}
            className={`ui-tree__row ${isSelected ? 'ui-tree__row--selected' : ''}`.trim()}
            style={{ paddingLeft: 10 + item.depth * 18 }}
            onClick={() => {
              setCurrentSelected(item.node.id);
              if (item.hasChildren) toggleExpand(item.node.id);
            }}
            onKeyDown={(e) => handleKeyDown(e, idx)}
          >
            <span
              className={`ui-tree__chevron ${isExpanded ? 'ui-tree__chevron--open' : ''}`.trim()}
              aria-hidden="true"
            >
              {item.hasChildren ? <ChevronRight size={14} /> : <span style={{ width: 14 }} />}
            </span>
            <span className="ui-tree__icon" aria-hidden="true">
              {item.node.icon ??
                (item.hasChildren ? (
                  isExpanded ? (
                    <FolderOpen size={15} />
                  ) : (
                    <Folder size={15} />
                  )
                ) : (
                  <File size={15} />
                ))}
            </span>
            <span className="ui-tree__label">{item.node.label}</span>
            {item.node.meta && <span className="ui-tree__meta tabular-nums">{item.node.meta}</span>}
          </button>
        );
      })}
    </div>
  );
}
