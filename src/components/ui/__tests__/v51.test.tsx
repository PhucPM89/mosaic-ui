import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CommandPalette, Dialog, Select } from '../index';

function makeGroupedOptions(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    value: `opt-${i}`,
    label: `Region ${i}`,
    group: `Cluster ${Math.floor(i / 50)}`,
  }));
}

describe('v5.1.0 — DOM, virtualization, ARIA & CSS hardening', () => {
  it('keeps Select search input outside scrollable listbox and virtualizes 5,000 grouped options accurately', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const options = makeGroupedOptions(5000);

    render(<Select label="Cluster Region" searchable options={options} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: /Cluster Region/i }));
    const listbox = screen.getByRole('listbox', { name: 'Cluster Region' });
    const searchInput = screen.getByLabelText('Filter Cluster Region');

    // Search input must sit outside [role="listbox"] so it stays pinned while scrolling 5,000 items
    expect(listbox.contains(searchInput)).toBe(false);
    expect(listbox).toHaveAttribute('data-virtualized', 'true');
    expect(listbox).toHaveClass('ui-select__listbox--scroll');

    const mounted = screen.getAllByRole('option');
    expect(mounted.length).toBeGreaterThan(0);
    expect(mounted.length).toBeLessThan(30);

    // Scroll deep into grouped list (Cluster 20 starts at index 1000)
    Object.defineProperty(listbox, 'scrollTop', { value: 39000, writable: true });
    fireEvent.scroll(listbox);
    expect(screen.getByRole('option', { name: 'Region 1010' })).toBeInTheDocument();

    await user.click(screen.getByRole('option', { name: 'Region 1010' }));
    expect(onChange).toHaveBeenCalledWith('opt-1010');
  });

  it('uses role="none" wrappers and role="presentation" group titles inside CommandPalette listbox', () => {
    render(
      <CommandPalette
        open
        onClose={() => {}}
        commands={[
          { id: 'c1', label: 'New file', group: 'Workspace', onSelect: () => {} },
          { id: 'c2', label: 'Run tests', group: 'CI', onSelect: () => {} },
        ]}
      />
    );

    const listbox = screen.getByRole('listbox');
    const noneWrappers = listbox.querySelectorAll('[role="none"]');
    const groupHeaders = listbox.querySelectorAll('[role="presentation"].ui-cmd-group-title');
    expect(noneWrappers.length).toBe(2);
    expect(groupHeaders.length).toBe(2);
  });

  it('ships @media (prefers-reduced-motion: reduce) and RTL-safe centering directly inside UI CSS slices', () => {
    const root = process.cwd();
    const baseCss = readFileSync(resolve(root, 'src/components/ui/styles/base.css'), 'utf8');
    const feedbackCss = readFileSync(resolve(root, 'src/components/ui/styles/feedback.css'), 'utf8');
    const overlaysCss = readFileSync(resolve(root, 'src/components/ui/styles/overlays.css'), 'utf8');
    const inputsCss = readFileSync(resolve(root, 'src/components/ui/styles/inputs.css'), 'utf8');

    expect(baseCss).toContain('@media (prefers-reduced-motion: reduce)');
    expect(feedbackCss).toContain('inset-inline: 0;');
    expect(feedbackCss).toContain('margin-inline: auto;');
    expect(feedbackCss).toContain("[dir='rtl'] .ui-toast__progress");
    expect(overlaysCss).toContain("[dir='rtl'] .ui-drawer");
    expect(inputsCss).toContain("[dir='rtl'] .ui-switch--checked .ui-switch__thumb");
  });

  it('supports Dialog sheet and modal without crashing on RTL host', () => {
    render(
      <div dir="rtl" data-surface="dark">
        <Dialog open variant="drawer" title="Drawer RTL" onClose={() => {}}>
          <span>RTL drawer body</span>
        </Dialog>
      </div>
    );
    const dialog = screen.getByRole('dialog', { name: 'Drawer RTL' });
    expect(dialog.closest('.ui-portal-root')).toHaveAttribute('dir', 'rtl');
    expect(dialog.closest('.ui-portal-root')).toHaveAttribute('data-surface', 'dark');
  });
});
