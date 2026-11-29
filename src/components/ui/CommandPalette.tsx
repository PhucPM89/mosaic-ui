'use client';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Search } from 'lucide-react';
import { Portal } from './core/Portal';
import { isComposingEvent } from './core/overlayStack';
import { useFocusTrap, useScrollLock } from './core/useFocusTrap';
import { usePresence } from './core/usePresence';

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
}

export function CommandPalette({
  open,
  onClose,
  commands,
  placeholder = 'Jump to a component or action...',
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const { mounted, state } = usePresence(open, 160);

  useFocusTrap(dialogRef, mounted && open, onClose);
  useScrollLock(mounted);

  const filtered = commands.filter(
    (cmd) =>
      cmd.label.toLowerCase().includes(query.trim().toLowerCase()) ||
      cmd.group.toLowerCase().includes(query.trim().toLowerCase())
  );

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    itemRefs.current[activeIndex]?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex]);

  if (!mounted) return null;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (isComposingEvent(event)) return;
    if (filtered.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (event.key === 'Enter' && filtered[activeIndex]) {
      event.preventDefault();
      filtered[activeIndex].onSelect();
      onClose();
    }
  };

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
          aria-label="Command palette"
          tabIndex={-1}
          data-state={state}
          className="ui-cmd-dialog"
          onKeyDown={handleKeyDown}
        >
          <div className="ui-cmd-input-row">
            <Search size={17} style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
            <input
              ref={inputRef}
              id="mosaic-command-input"
              name="mosaic-command-input"
              type="text"
              className="ui-cmd-input"
              value={query}
              placeholder={placeholder}
              aria-label="Filter commands"
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="ui-cmd-list" role="listbox" aria-label="Matching commands">
            {filtered.length === 0 ? (
              <div className="ui-select__empty">No matching commands</div>
            ) : (
              filtered.map((cmd, idx) => {
                const prevGroup = idx > 0 ? filtered[idx - 1].group : undefined;
                const showGroup = cmd.group !== prevGroup;
                return (
                  <div key={cmd.id}>
                    {showGroup && <div className="ui-cmd-group-title">{cmd.group}</div>}
                    <button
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
