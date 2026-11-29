import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Combobox,
  DataTable,
  Dialog,
  Select,
  ToastProvider,
  useToast,
} from '../index';

function makeOptions(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    value: `item-${i}`,
    label: `Option #${i}`,
  }));
}

function ToastTrigger() {
  const { pushToast } = useToast();
  return (
    <button
      type="button"
      onClick={() => pushToast({ tone: 'success', title: 'Deployed v5.0' })}
    >
      Trigger toast
    </button>
  );
}

function pointerEvent(type: string, clientX: number) {
  return new MouseEvent(type, { bubbles: true, cancelable: true, clientX });
}

describe('v5.0.0 — Enterprise scale, mobile UX & visual hygiene', () => {
  it('auto-virtualizes Select with 5,000 options and keeps mounted DOM options bounded', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const bigOptions = makeOptions(5000);

    render(
      <Select
        label="Region"
        searchable
        options={bigOptions}
        onChange={onChange}
      />
    );

    await user.click(screen.getByRole('button', { name: /Region/i }));
    const listbox = screen.getByRole('listbox', { name: 'Region' });
    expect(listbox).toHaveAttribute('data-virtualized', 'true');

    const mountedOptions = screen.getAllByRole('option');
    expect(mountedOptions.length).toBeGreaterThan(0);
    expect(mountedOptions.length).toBeLessThan(30);

    // Filter down to a deep item and select it
    const filterInput = screen.getByLabelText('Filter Region');
    await user.type(filterInput, 'Option #4999');
    await user.click(screen.getByRole('option', { name: 'Option #4999' }));
    expect(onChange).toHaveBeenCalledWith('item-4999');
  });

  it('auto-virtualizes Combobox with 5,000 options and supports scrolling & selection', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const bigOptions = makeOptions(5000);

    render(
      <Combobox
        label="Labels"
        options={bigOptions}
        onChange={onChange}
      />
    );

    const input = screen.getByRole('combobox', { name: 'Labels' });
    await user.click(input);

    const listbox = screen.getByRole('listbox', { name: 'Labels' });
    expect(listbox).toHaveAttribute('data-virtualized', 'true');

    const initialMounted = screen.getAllByRole('option');
    expect(initialMounted.length).toBeGreaterThan(0);
    expect(initialMounted.length).toBeLessThan(30);

    // Simulate scrolling down ~200 items (200 * 38 = 7600px)
    Object.defineProperty(listbox, 'scrollTop', { value: 7600, writable: true });
    fireEvent.scroll(listbox);
    expect(screen.getByRole('option', { name: 'Option #200' })).toBeInTheDocument();

    await user.click(screen.getByRole('option', { name: 'Option #200' }));
    expect(onChange).toHaveBeenCalledWith(['item-200']);
  });

  it('supports DataTable resizableColumns pointer drag and stickyFirstColumn class', () => {
    const rows = [
      { id: '1', name: 'Mosaic Core', latency: 42 },
      { id: '2', name: 'Agent MCP', latency: 128 },
    ];

    const { container } = render(
      <DataTable
        rows={rows}
        getRowKey={(r) => r.id}
        resizableColumns
        stickyFirstColumn
        columns={[
          { key: 'name', header: 'Package', width: 160, minWidth: 90, render: (r) => r.name },
          { key: 'latency', header: 'Latency', numeric: true, render: (r) => `${r.latency}ms` },
        ]}
      />
    );

    const table = container.querySelector('table.ui-table')!;
    expect(table).toHaveClass('ui-table--resizable');
    expect(table).toHaveClass('ui-table--sticky-first');

    const handle = container.querySelector('[data-resize-handle="name"]') as HTMLElement;
    expect(handle).toBeInTheDocument();
    const th = handle.parentElement as HTMLTableCellElement;
    expect(th.style.width).toBe('160px');

    fireEvent(handle, pointerEvent('pointerdown', 200));
    fireEvent(window, pointerEvent('pointermove', 280));
    fireEvent(window, pointerEvent('pointerup', 280));
    expect(th.style.width).toBe('240px');

    // Respect minWidth floor (90px)
    fireEvent(handle, pointerEvent('pointerdown', 280));
    fireEvent(window, pointerEvent('pointermove', 0));
    fireEvent(window, pointerEvent('pointerup', 0));
    expect(th.style.width).toBe('90px');
  });

  it('renders Dialog variant="sheet" as bottom-anchored accessible sheet with handle', () => {
    const onClose = vi.fn();
    render(
      <Dialog
        open
        variant="sheet"
        title="Filter results"
        description="Adjust mobile search filters"
        onClose={onClose}
      >
        <p>Sheet content</p>
      </Dialog>
    );

    const dialog = screen.getByRole('dialog', { name: 'Filter results' });
    expect(dialog).toHaveClass('ui-sheet');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.parentElement).toHaveClass('ui-backdrop--sheet');
    expect(dialog.querySelector('.ui-sheet__handle')).toBeInTheDocument();
  });

  it('applies ToastProvider position class and dismisses Toast on horizontal swipe >= 80px', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ToastProvider position="top-center">
        <ToastTrigger />
      </ToastProvider>
    );

    const viewport = container.querySelector('.ui-toast-viewport');
    expect(viewport).toHaveClass('ui-toast-viewport--top-center');
    expect(viewport).toHaveAttribute('data-position', 'top-center');

    await user.click(screen.getByRole('button', { name: 'Trigger toast' }));
    const toastTitle = screen.getByText('Deployed v5.0');
    const toastCard = toastTitle.closest('.ui-toast') as HTMLElement;
    expect(toastCard).toBeInTheDocument();

    // Small drag (< 80px) snaps back and does not dismiss
    fireEvent(toastCard, pointerEvent('pointerdown', 100));
    fireEvent(toastCard, pointerEvent('pointermove', 140));
    fireEvent(toastCard, pointerEvent('pointerup', 140));
    expect(screen.getByText('Deployed v5.0')).toBeInTheDocument();

    // Swipe >= 80px dismisses toast
    fireEvent(toastCard, pointerEvent('pointerdown', 100));
    fireEvent(toastCard, pointerEvent('pointermove', 210));
    fireEvent(toastCard, pointerEvent('pointerup', 210));
    expect(screen.queryByText('Deployed v5.0')).not.toBeInTheDocument();
  });
});
