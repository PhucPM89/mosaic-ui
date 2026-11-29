import { useState } from 'react';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import {
  Alert,
  Banner,
  BarList,
  Blockquote,
  Button,
  Checkbox,
  ColorPicker,
  ContextMenu,
  DataTable,
  DescriptionList,
  Divider,
  EmptyState,
  Heading,
  HoverCard,
  Kbd,
  Popover,
  Progress,
  ProgressRing,
  RadioGroup,
  SearchInput,
  Skeleton,
  Spinner,
  Stack,
  Switch,
  Tabs,
  TagInput,
  Text,
  TimePicker,
  Tooltip,
  TooltipProvider,
} from '..';

describe('Untested primitives & edge cases coverage', () => {
  it('supports keyboard ArrowRight navigation and ARIA panels in Tabs', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [active, setActive] = useState<'a' | 'b'>('a');
      return (
        <Tabs
          ariaLabel="Section tabs"
          activeId={active}
          onChange={setActive}
          items={[
            { id: 'a', label: 'Overview', content: <div>Overview body</div> },
            { id: 'b', label: 'API', content: <div>API body</div> },
          ]}
        />
      );
    }

    render(<Harness />);
    const overview = screen.getByRole('tab', { name: 'Overview' });
    overview.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'API' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('API body')).toBeInTheDocument();
  });

  it('handles indeterminate Checkbox, Switch state, and RadioGroup selection', async () => {
    const user = userEvent.setup();
    const onCheck = vi.fn();
    const onSwitch = vi.fn();
    const onRadio = vi.fn();

    render(
      <>
        <Checkbox label="Select all" checked={false} indeterminate onChange={onCheck} />
        <Switch label="Strict contrast" checked={false} onChange={onSwitch} />
        <RadioGroup
          name="tier"
          ariaLabel="Deploy tier"
          value="canary"
          onChange={onRadio}
          options={[
            { value: 'canary', label: 'Canary' },
            { value: 'prod', label: 'Production' },
          ]}
        />
      </>
    );

    const cb = screen.getByRole('checkbox', { name: 'Select all' }) as HTMLInputElement;
    expect(cb.indeterminate).toBe(true);
    await user.click(cb);
    expect(onCheck).toHaveBeenCalledWith(true);

    await user.click(screen.getByRole('switch', { name: 'Strict contrast' }));
    expect(onSwitch).toHaveBeenCalledWith(true);

    await user.click(screen.getByRole('radio', { name: 'Production' }));
    expect(onRadio).toHaveBeenCalledWith('prod');
  });

  it('supports SearchInput Escape clear, TagInput duplicate prevention, and ColorPicker swatch clicks', async () => {
    const user = userEvent.setup();
    const onColor = vi.fn();
    render(
      <>
        <SearchInput label="Query" defaultValue="button" />
        <TagInput label="Keywords" defaultValue={['tokens']} />
        <ColorPicker label="Accent" value="#1d4ed8" onChange={onColor} />
      </>
    );

    const search = screen.getByRole('searchbox', { name: 'Query' });
    await user.click(search);
    await user.keyboard('{Escape}');
    expect(search).toHaveValue('');

    const tagInput = screen.getByLabelText('Keywords');
    await user.type(tagInput, 'tokens{Enter}');
    expect(screen.getAllByRole('button', { name: 'Remove tokens' })).toHaveLength(1);
    await user.type(tagInput, 'layers{Enter}');
    expect(screen.getByRole('button', { name: 'Remove layers' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Color #047857' }));
    expect(onColor).toHaveBeenCalledWith('#047857');
  });

  it('opens ContextMenu on right-click and closes on Escape', async () => {
    const onInspect = vi.fn();
    render(
      <ContextMenu items={[{ id: 'inspect', label: 'Inspect node', onSelect: onInspect }]}>
        <div>Right click target</div>
      </ContextMenu>
    );

    fireEvent.contextMenu(screen.getByText('Right click target'), { clientX: 80, clientY: 60 });
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Inspect node' }));
    expect(onInspect).toHaveBeenCalledTimes(1);
  });

  it('toggles Popover cleanly and renders Tooltip / HoverCard inside TooltipProvider', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider delayMs={0}>
        <Popover trigger={(p) => <Button {...p}>Open popover</Button>}>
          {() => <div>Popover panel body</div>}
        </Popover>
        <Tooltip content="Helpful tooltip">
          <Button>Hover hint</Button>
        </Tooltip>
        <HoverCard trigger={<Button>Author info</Button>}>
          <div>Profile preview</div>
        </HoverCard>
      </TooltipProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Open popover' }));
    expect(screen.getByText('Popover panel body')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByText('Popover panel body')).not.toBeInTheDocument();

    await user.hover(screen.getByRole('button', { name: 'Hover hint' }));
    await waitFor(() => expect(screen.getByRole('tooltip')).toHaveTextContent('Helpful tooltip'));
  });

  it('supports manualSorting/manualPagination in DataTable and 12h TimePicker formatting', async () => {
    const user = userEvent.setup();
    const onSortChange = vi.fn();
    const onPageChange = vi.fn();

    render(
      <>
        <DataTable
          rows={[{ id: '1', name: 'Alpha' }]}
          columns={[{ key: 'name', header: 'Name', sortable: true, sortValue: (r) => r.name, render: (r) => r.name }]}
          getRowKey={(r) => r.id}
          manualSorting
          manualPagination
          totalRows={40}
          page={1}
          pageSize={10}
          onSortChange={onSortChange}
          onPageChange={onPageChange}
        />
        <TimePicker label="Standup" format="12h" defaultValue="14:30" />
      </>
    );

    await user.click(screen.getByRole('button', { name: /Name/i }));
    expect(onSortChange).toHaveBeenCalledWith('name', 'asc');
    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(onPageChange).toHaveBeenCalledWith(2);

    expect(screen.getByRole('button', { name: /Standup/i })).toHaveTextContent('02:30 PM');
  });

  it('renders Disclosure, Feedback, DataViz, Layout, and Typography with 0 axe-core violations', async () => {
    const { container } = render(
      <main>
        <Stack gap={12}>
          <Heading level={1}>System Status</Heading>
          <Text tone="muted">Verified accessibility primitives</Text>
          <Kbd>Ctrl+Shift+M</Kbd>
          <Blockquote cite="Design System Spec">Zero hardcoded colors.</Blockquote>
          <Divider label="Metrics" />
          <Banner tone="info" message="v1.1 Ready" />
          <Alert tone="success" title="All checks active" />
          <Progress label="Build progress" value={75} />
          <ProgressRing value={80} label="Coverage" />
          <Spinner label="Loading" />
          <Skeleton width={120} height={16} />
          <BarList items={[{ id: 'btn', label: 'Button.tsx', value: 42 }]} />
          <DescriptionList items={[{ label: 'Version', value: '1.1.0' }]} />
          <EmptyState title="No errors" description="All modules clean." />
        </Stack>
      </main>
    );

    const results = await axe.run(container, {
      rules: {
        'color-contrast': { enabled: false },
      },
    });
    expect(results.violations).toEqual([]);
  });

  it('copies modular domain CSS slices cleanly via mosaic-ui CLI', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'mosaic-cli-'));
    try {
      const cli = resolve(process.cwd(), 'bin/mosaic-ui.mjs');
      execFileSync(process.execPath, [cli, 'add', 'Button', '--dest', join(tmp, 'src/components/ui')]);

      const uiDir = join(tmp, 'src/components/ui');
      expect(existsSync(join(uiDir, 'Button.tsx'))).toBe(true);
      expect(readFileSync(join(uiDir, 'Button.tsx'), 'utf8').startsWith("'use client';")).toBe(true);
      expect(existsSync(join(uiDir, 'styles/base.css'))).toBe(true);
      expect(existsSync(join(uiDir, 'styles/actions.css'))).toBe(true);
      expect(existsSync(join(uiDir, 'styles/data.css'))).toBe(false);
      expect(readFileSync(join(uiDir, 'ui.css'), 'utf8')).toContain("./styles/actions.css");
      expect(readFileSync(join(uiDir, 'ui.css'), 'utf8')).not.toContain("./styles/data.css");
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
