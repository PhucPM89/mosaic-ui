import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button, Dialog, Tabs, useListbox } from '../index';

function HeadlessListboxHarness({ onCreate }: { onCreate: () => void }) {
  const options = Array.from({ length: 1000 }, (_, i) => ({
    value: `v-${i}`,
    label: i === 2 ? 'Delta Model' : `Model ${i}`,
    disabled: i === 1,
  }));

  const lb = useListbox({
    options,
    extraItemCount: 1,
    onSelectExtra: onCreate,
    onSelect: vi.fn(),
    typeahead: true,
    virtualized: true,
    itemHeight: 38,
  });

  return (
    <div {...lb.getListboxProps('Models')} data-virtualized={String(lb.isVirtualized)}>
      {lb.renderedOptions.map((opt, offset) => {
        const idx = lb.startIdx + offset;
        return (
          <button key={opt.value} type="button" {...lb.getOptionProps(opt, idx)}>
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

describe('v5.5.0 — Unified Headless useListbox, Compound APIs & Modular CSS Subpaths', () => {
  it('verifies useListbox headless virtualization, disabled skip, IME safety & extraItemCount', () => {
    const onCreate = vi.fn();
    render(<HeadlessListboxHarness onCreate={onCreate} />);

    const listbox = screen.getByRole('listbox', { name: 'Models' });
    expect(listbox).toHaveAttribute('data-virtualized', 'true');
    const rendered = screen.getAllByRole('option');
    expect(rendered.length).toBeLessThan(30);

    // ArrowDown skips disabled index 1 -> moves from 0 to 2
    fireEvent.keyDown(listbox, { key: 'ArrowDown' });
    expect(listbox.getAttribute('aria-activedescendant')).toContain('-opt-2');

    // End moves to extraItemCount index 1000 and Enter triggers onSelectExtra
    fireEvent.keyDown(listbox, { key: 'End' });
    expect(listbox.getAttribute('aria-activedescendant')).toContain('-opt-1000');
    fireEvent.keyDown(listbox, { key: 'Enter' });
    expect(onCreate).toHaveBeenCalledTimes(1);

    // IME composing ignores Enter / ArrowDown
    fireEvent.keyDown(listbox, { key: 'ArrowDown', isComposing: true, keyCode: 229 });
    expect(listbox.getAttribute('aria-activedescendant')).toContain('-opt-1000');
  });

  it('renders Dialog Compound API (Root, Trigger asChild, Content variant="sheet", Title, Description, Close)', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Dialog.Root>
        <Dialog.Trigger asChild>
          <Button variant="primary">Open Sheet</Button>
        </Dialog.Trigger>
        <Dialog.Content variant="sheet">
          <Dialog.Header>
            <Dialog.Title>Filter deployments</Dialog.Title>
            <Dialog.Close />
          </Dialog.Header>
          <Dialog.Description>Narrow results by region and status.</Dialog.Description>
          <Dialog.Body>
            <p>Sheet filters ready</p>
          </Dialog.Body>
          <Dialog.Footer>
            <Dialog.Close asChild>
              <Button variant="secondary">Apply</Button>
            </Dialog.Close>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open Sheet' }));

    const dlg = screen.getByRole('dialog', { name: 'Filter deployments' });
    expect(dlg).toHaveClass('ui-sheet');
    expect(dlg.querySelector('.ui-sheet__handle')).toBeInTheDocument();
    const desc = screen.getByText('Narrow results by region and status.');
    expect(dlg).toHaveAttribute('aria-describedby', desc.id);
    expect(container).toHaveAttribute('inert', '');

    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(container).not.toHaveAttribute('inert');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('supports Tabs Compound API (Root, List, Trigger, Content) with roving keyboard navigation', async () => {
    const user = userEvent.setup();
    render(
      <Tabs.Root defaultValue="code">
        <Tabs.List ariaLabel="Workbench Views">
          <Tabs.Trigger value="code">Code</Tabs.Trigger>
          <Tabs.Trigger value="preview">Preview</Tabs.Trigger>
          <Tabs.Trigger value="locked" disabled>
            Locked
          </Tabs.Trigger>
          <Tabs.Trigger value="tokens">Tokens</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="code">Source AST view</Tabs.Content>
        <Tabs.Content value="preview">Live stage view</Tabs.Content>
        <Tabs.Content value="tokens">W3C DTCG table</Tabs.Content>
      </Tabs.Root>
    );

    expect(screen.getByText('Source AST view')).toBeInTheDocument();
    expect(screen.queryByText('Live stage view')).not.toBeInTheDocument();

    const codeTab = screen.getByRole('tab', { name: 'Code' });
    codeTab.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Preview' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Live stage view')).toBeInTheDocument();

    // Skips disabled "Locked" tab and lands on "Tokens"
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Tokens' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('W3C DTCG table')).toBeInTheDocument();
  });

  it('enforces single-source useListbox across Select, Combobox & CommandPalette', () => {
    const root = process.cwd();
    for (const file of ['Select.tsx', 'Combobox.tsx', 'CommandPalette.tsx']) {
      const code = readFileSync(resolve(root, 'src/components/ui', file), 'utf8');
      expect(code).toContain("from './primitives/useListbox'");
    }
  });
});
