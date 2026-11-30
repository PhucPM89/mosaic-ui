'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { Portal } from './core/Portal';
import { isComposingEvent } from './core/overlayStack';
import { useBackgroundInert, useFocusTrap, useScrollLock } from './core/useFocusTrap';
import { usePresence } from './core/usePresence';
import { useMosaicLocale } from './core/i18n';
import { useListbox } from './primitives/useListbox';

export interface CommandEntry {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
  onSelect: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  commands: readonly CommandEntry[];
  placeholder?: string;
  className?: string;
  style?: import('react').CSSProperties;
}

export function CommandPalette({
  open,
  onClose,
  commands = [],
  placeholder = 'Jump to a component or action...',
  className = '',
  style,
}: CommandPaletteProps) {
  const { messages } = useMosaicLocale();
  const [query, setQuery] = useState('');
  const inputId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const { mounted, state } = usePresence(open, 160);

  useFocusTrap(dialogRef, mounted && open, onClose);
  useBackgroundInert(dialogRef, mounted && open);
  useScrollLock(mounted);

  const filtered = useMemo(
    () =>
      commands
        .filter(
          (cmd) =>
            cmd.label.toLowerCase().includes(query.trim().toLowerCase()) ||
            cmd.group.toLowerCase().includes(query.trim().toLowerCase())
        )
        .map((cmd) => ({ ...cmd, value: cmd.id })),
    [commands, query]
  );

  const { listboxId, activeIndex, setActiveIndex, handleKeyDown, getListboxProps } = useListbox({
    options: filtered,
    onSelect: (cmd) => {
      cmd.onSelect();
      onClose();
    },
    initialActiveIndex: 0,
  });

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const rafId = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(rafId);
  }, [open, setActiveIndex]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, setActiveIndex]);

  useEffect(() => {
    itemRefs.current[activeIndex]?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex]);

  if (!mounted) return null;

  return (
    <Portal>
      <div
        data-state={state}
        className="ui-backdrop ui-backdrop--top"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={messages.commandPalette}
          tabIndex={-1}
          data-state={state}
          className={`ui-cmd-dialog ${className}`.trim()}
          style={style}
          onKeyDown={(e) => {
            if (isComposingEvent(e)) return;
            handleKeyDown(e);
          }}
        >
          <div className="ui-cmd-input-row">
            <Search size={17} style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
            <input
              ref={inputRef}
              id={inputId}
              name="mosaic-command-input"
              type="text"
              role="combobox"
              aria-expanded={open}
              aria-controls={listboxId}
              aria-autocomplete="list"
              aria-activedescendant={
                filtered.length > 0 && activeIndex >= 0 && activeIndex < filtered.length
                  ? `${listboxId}-opt-${activeIndex}`
                  : undefined
              }
              className="ui-cmd-input"
              value={query}
              placeholder={placeholder}
              aria-label={messages.filterCommands}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div
            {...getListboxProps(messages.matchingCommands)}
            onKeyDown={undefined}
            className="ui-cmd-list"
          >
            {filtered.length === 0 ? (
              <div className="ui-select__empty">{messages.noMatchingCommands}</div>
            ) : (
              filtered.map((cmd, idx) => {
                const prevGroup = idx > 0 ? filtered[idx - 1].group : undefined;
                const showGroup = cmd.group !== prevGroup;
                return (
                  <div key={cmd.id} role="none">
                    {showGroup && (
                      <div role="presentation" className="ui-cmd-group-title">
                        {cmd.group}
                      </div>
                    )}
                    <button
                      id={`${listboxId}-opt-${idx}`}
                      ref={(el) => {
                        itemRefs.current[idx] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={idx === activeIndex}
                      className={`ui-cmd-item ${idx === activeIndex ? 'ui-cmd-item--active' : ''}`.trim()}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        cmd.onSelect();
                        onClose();
                      }}
                    >
                      <span>{cmd.label}</span>
                      {cmd.shortcut && <span className="ui-menu__shortcut">{cmd.shortcut}</span>}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
}
