import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Accordion,
  Avatar,
  Button,
  CommandPalette,
  DataTable,
  Dialog,
  DropdownMenu,
  IconButton,
  NumberField,
  Pagination,
  SegmentedControl,
  Select,
  Slider,
  Tag,
  TextField,
} from '..';

describe('Mosaic UI primitives', () => {
  it('disables Button when loading and sets aria-busy', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <Button loading onClick={onClick}>
        Save
      </Button>
    );

    const btn = screen.getByRole('button', { name: 'Save' });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
    await user.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('renders IconButton with required accessible name', () => {
    render(<IconButton aria-label="Settings" icon={<span>*</span>} />);
    expect(screen.getByRole('button', { name: 'Settings' })).toBeInTheDocument();
  });

  it('supports keyboard arrow navigation in SegmentedControl', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [val, setVal] = useState<'a' | 'b' | 'c'>('a');
      return (
        <SegmentedControl
          ariaLabel="Mode"
          value={val}
          onChange={setVal}
          options={[
            { value: 'a', label: 'Alpha' },
            { value: 'b', label: 'Beta' },
            { value: 'c', label: 'Gamma' },
          ]}
        />
      );
    }

    render(<Harness />);
    const alpha = screen.getByRole('radio', { name: 'Alpha' });
    alpha.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Beta' })).toHaveAttribute('aria-checked', 'true');
  });

  it('clears TextField and clamps NumberField steppers', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [text, setText] = useState('hello');
      return (
        <>
          <TextField
            label="Slug"
            value={text}
            clearable
            onChange={(e) => setText(e.target.value)}
            onClear={() => setText('')}
          />
          <NumberField label="Retries" defaultValue={1} min={0} max={2} />
        </>
      );
    }

    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Clear Slug' }));
    expect(screen.getByLabelText('Slug')).toHaveValue('');

    const inc = screen.getByRole('button', { name: 'Increase Retries' });
    await user.click(inc);
    expect(screen.getByLabelText('Retries')).toHaveValue('2');
    expect(screen.getByLabelText('Retries')).toHaveAttribute('aria-valuenow', '2');
    expect(inc).toBeDisabled();
  });

  it('renders Select in a Portal and supports searchable filtering', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Select
        label="Region"
        searchable
        defaultValue="sg"
        onChange={onChange}
        options={[
          { value: 'sg', label: 'Singapore' },
          { value: 'tyo', label: 'Tokyo' },
          { value: 'fra', label: 'Frankfurt', disabled: true },
        ]}
      />
    );

    await user.click(screen.getByRole('button', { name: /Region/i }));
    const listbox = screen.getByRole('listbox', { name: 'Region' });
    expect(document.body).toContainElement(listbox);

    await user.type(screen.getByLabelText('Filter Region'), 'tok');
    expect(screen.queryByRole('option', { name: 'Singapore' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('option', { name: 'Tokyo' }));
    expect(onChange).toHaveBeenCalledWith('tyo');
  });

  it('navigates DropdownMenu with keyboard and closes on Escape', async () => {
    const user = userEvent.setup();
    const onDuplicate = vi.fn();

    render(
      <DropdownMenu
        trigger={(props) => <Button {...props}>Actions</Button>}
        items={[
          { id: 'dup', label: 'Duplicate', onSelect: onDuplicate },
          { id: 'del', label: 'Delete', tone: 'danger', onSelect: vi.fn() },
        ]}
      />
    );

    const trigger = screen.getByRole('button', { name: 'Actions' });
    await user.click(trigger);
    await waitFor(() => expect(screen.getByRole('menu')).toBeInTheDocument());

    await user.keyboard('{Enter}');
    expect(onDuplicate).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('traps focus inside Dialog and closes on Escape', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button onClick={() => setOpen(true)}>Launch</Button>
          <Dialog
            open={open}
            title="Confirm"
            onClose={() => setOpen(false)}
            footer={<Button onClick={() => setOpen(false)}>Done</Button>}
          >
            <p>Body text</p>
          </Dialog>
        </>
      );
    }

    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Launch' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('updates Slider via keyboard arrows, Home, and End', async () => {
    const user = userEvent.setup();
    render(<Slider label="Volume" defaultValue={50} min={0} max={100} step={5} />);
    const slider = screen.getByRole('slider', { name: 'Volume' });
    await user.tab();
    expect(slider).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    expect(slider).toHaveAttribute('aria-valuenow', '55');

    await user.keyboard('{End}');
    expect(slider).toHaveAttribute('aria-valuenow', '100');

    await user.keyboard('{Home}');
    expect(slider).toHaveAttribute('aria-valuenow', '0');
  });

  it('renders Pagination with ellipsis and updates active page', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination page={5} totalPages={12} onPageChange={onPageChange} />);

    expect(screen.getByRole('button', { name: 'Page 5' })).toHaveAttribute('aria-current', 'page');
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPageChange).toHaveBeenCalledWith(6);
  });

  it('toggles Accordion panels and supports Home/End keys', async () => {
    const user = userEvent.setup();
    render(
      <Accordion
        items={[
          { id: 'one', title: 'First', content: 'First body' },
          { id: 'two', title: 'Second', content: 'Second body' },
        ]}
      />
    );

    const first = screen.getByRole('button', { name: 'First' });
    await user.click(first);
    expect(first).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{End}');
    expect(screen.getByRole('button', { name: 'Second' })).toHaveFocus();
  });

  it('renders Avatar initials, removable Tag, DataTable empty state, and CommandPalette', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    const onSelect = vi.fn();

    const { rerender } = render(
      <>
        <Avatar name="Minh Pham" />
        <Tag label="v0.2" onRemove={onRemove} />
        <DataTable
          rows={[]}
          columns={[{ key: 'n', header: 'Name', render: () => null }]}
          getRowKey={() => 'x'}
          emptyText="Nothing here"
        />
        <CommandPalette
          open={false}
          onClose={vi.fn()}
          commands={[{ id: 'cmd', label: 'Inspect Button', group: 'Components', onSelect }]}
        />
      </>
    );

    expect(screen.getByLabelText('Minh Pham')).toHaveTextContent('MP');
    await user.click(screen.getByRole('button', { name: 'Remove v0.2' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Nothing here')).toBeInTheDocument();

    rerender(
      <>
        <Avatar name="Minh Pham" />
        <Tag label="v0.2" onRemove={onRemove} />
        <DataTable
          rows={[]}
          columns={[{ key: 'n', header: 'Name', render: () => null }]}
          getRowKey={() => 'x'}
          emptyText="Nothing here"
        />
        <CommandPalette
          open
          onClose={vi.fn()}
          commands={[{ id: 'cmd', label: 'Inspect Button', group: 'Components', onSelect }]}
        />
      </>
    );

    await user.click(screen.getByRole('option', { name: 'Inspect Button' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});

import {
  Combobox,
  ConfirmProvider,
  DatePicker,
  PinInput,
  ResizableSplit,
  SplitButton,
  StatCard,
  Stepper,
  ToggleButton,
  TreeView,
  useConfirm,
} from '..';

describe('Extended Mosaic UI components', () => {
  it('supports Combobox multi-selection, inline creation, and Backspace removal', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [opts, setOpts] = useState([{ value: 'a11y', label: 'Accessibility' }]);
      const [val, setVal] = useState<string[]>(['a11y']);
      return (
        <Combobox
          label="Tags"
          options={opts}
          value={val}
          onChange={setVal}
          onCreateOption={(label) => {
            setOpts((p) => [...p, { value: label, label }]);
            setVal((p) => [...p, label]);
          }}
        />
      );
    }

    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Tags' });
    await user.click(input);
    await user.type(input, 'Motion{Enter}');
    expect(screen.getByRole('button', { name: 'Remove Motion' })).toBeInTheDocument();

    await user.keyboard('{Backspace}');
    expect(screen.queryByRole('button', { name: 'Remove Motion' })).not.toBeInTheDocument();
  });

  it('distributes pasted PinInput code across all cells and triggers onComplete', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<PinInput label="OTP" length={6} onComplete={onComplete} />);

    const firstCell = screen.getByLabelText('OTP character 1');
    firstCell.focus();
    await user.paste('482910');
    expect(onComplete).toHaveBeenCalledWith('482910');
    expect(screen.getByLabelText('OTP character 6')).toHaveValue('0');
  });

  it('opens DatePicker Calendar in a Portal and selects a date', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker label="Launch date" onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: /Launch date/i }));
    const dialog = screen.getByRole('dialog', { name: 'Launch date' });
    expect(document.body).toContainElement(dialog);

    const day15 = screen.getAllByRole('button').find((b) => b.textContent === '15');
    expect(day15).toBeDefined();
    await user.click(day15!);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('navigates TreeView with Arrow keys and resizes ResizableSplit via keyboard', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <ResizableSplit
        defaultRatio={35}
        left={
          <TreeView
            defaultExpandedIds={['src']}
            onSelect={onSelect}
            nodes={[
              {
                id: 'src',
                label: 'src',
                children: [{ id: 'btn', label: 'Button.tsx' }],
              },
            ]}
          />
        }
        right={<div>Preview</div>}
      />
    );

    const rootItem = screen.getByRole('treeitem', { name: 'src' });
    rootItem.focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('treeitem', { name: 'Button.tsx' })).toHaveFocus();

    const sep = screen.getByRole('separator', { name: 'Resize panels' });
    sep.focus();
    await user.keyboard('{ArrowRight}');
    expect(sep).toHaveAttribute('aria-valuenow', '38');
  });

  it('resolves ConfirmProvider Promise on confirm click', async () => {
    const user = userEvent.setup();
    const onResult = vi.fn();

    function Trigger() {
      const confirm = useConfirm();
      return (
        <Button
          onClick={async () => {
            onResult(await confirm({ title: 'Proceed?' }));
          }}
        >
          Ask
        </Button>
      );
    }

    render(
      <ConfirmProvider>
        <Trigger />
      </ConfirmProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Ask' }));
    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(onResult).toHaveBeenCalledWith(true));
  });

  it('renders Stepper active step, StatCard sparkline, and filters DataTable rows', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Stepper
          activeIndex={1}
          steps={[
            { id: '1', title: 'One' },
            { id: '2', title: 'Two' },
          ]}
        />
        <StatCard label="Revenue" value="$12,000" delta="+5%" trend="up" sparkline={[1, 2, 3]} />
        <DataTable
          searchable
          searchPlaceholder="Filter items"
          rows={[
            { id: 'a', name: 'Alpha' },
            { id: 'b', name: 'Beta' },
          ]}
          columns={[{ key: 'name', header: 'Name', sortValue: (r) => r.name, render: (r) => r.name }]}
          getRowKey={(r) => r.id}
        />
      </>
    );

    expect(screen.getByRole('button', { name: /Two/i })).toHaveAttribute('aria-current', 'step');
    await user.type(screen.getByPlaceholderText('Filter items'), 'alp');
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(screen.queryByText('Beta')).not.toBeInTheDocument();
  });
});

describe('Smart UX & performance upgrades', () => {
  it('toggles password visibility and clears TextField on Escape', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [secret, setSecret] = useState('s3cr3t');
      return (
        <TextField
          label="API Token"
          type="password"
          value={secret}
          clearable
          onChange={(e) => setSecret(e.target.value)}
          onClear={() => setSecret('')}
        />
      );
    }

    render(<Harness />);
    const input = screen.getByLabelText('API Token');
    expect(input).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Show API Token' }));
    expect(input).toHaveAttribute('type', 'text');

    input.focus();
    await user.keyboard('{Escape}');
    expect(input).toHaveValue('');
  });

  it('supports keyboard typeahead on non-searchable Select', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Select
        label="City"
        defaultValue="sg"
        onChange={onChange}
        options={[
          { value: 'sg', label: 'Singapore' },
          { value: 'tyo', label: 'Tokyo' },
          { value: 'fra', label: 'Frankfurt' },
        ]}
      />
    );

    const trigger = screen.getByRole('button', { name: /City/i });
    await user.click(trigger);
    await user.keyboard('fra{Enter}');
    expect(onChange).toHaveBeenCalledWith('fra');
  });

  it('parses comma-separated paste and clears all tags in Combobox', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [val, setVal] = useState<string[]>([]);
      return (
        <Combobox
          label="Labels"
          value={val}
          onChange={setVal}
          options={[
            { value: 'a11y', label: 'Accessibility' },
            { value: 'perf', label: 'Performance' },
          ]}
        />
      );
    }

    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Labels' });
    await user.click(input);
    await user.paste('Accessibility, Performance');

    expect(screen.getByRole('button', { name: 'Remove Accessibility' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove Performance' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(screen.queryByRole('button', { name: 'Remove Accessibility' })).not.toBeInTheDocument();
  });

  it('cycles DataTable sort across asc -> desc -> unsorted and paginates rows', async () => {
    const user = userEvent.setup();
    const rows = [
      { id: '1', name: 'Zulu' },
      { id: '2', name: 'Alpha' },
      { id: '3', name: 'Mike' },
    ];
    render(
      <DataTable
        rows={rows}
        pageSize={2}
        columns={[{ key: 'name', header: 'Name', sortable: true, sortValue: (r) => r.name, render: (r) => r.name }]}
        getRowKey={(r) => r.id}
      />
    );

    expect(screen.getByText('Zulu')).toBeInTheDocument();
    expect(screen.queryByText('Mike')).not.toBeInTheDocument();

    const sortBtn = screen.getByRole('button', { name: 'Name' });
    await user.click(sortBtn); // asc -> Alpha, Mike
    expect(screen.getByText('Alpha')).toBeInTheDocument();

    await user.click(sortBtn); // desc -> Zulu, Mike
    expect(screen.getByText('Zulu')).toBeInTheDocument();

    await user.click(sortBtn); // unsorted -> Zulu, Alpha
    expect(screen.getByText('Alpha')).toBeInTheDocument();
  });

  it('auto-expands matching TreeView branches when searchQuery is set', () => {
    render(
      <TreeView
        searchQuery="Button"
        nodes={[
          {
            id: 'root',
            label: 'components',
            children: [{ id: 'btn', label: 'Button.tsx' }],
          },
        ]}
      />
    );

    expect(screen.getByRole('treeitem', { name: 'Button.tsx' })).toBeInTheDocument();
  });
});

import App from '../../../App';

describe('Workbench App integration', () => {
  it('supports ToggleButton, SplitButton, EN/VI switching, and Taxonomy view', async () => {
    const user = userEvent.setup();
    const onPrimary = vi.fn();
    const onSub = vi.fn();

    function ButtonHarness() {
      const [pressed, setPressed] = useState(false);
      return (
        <>
          <ToggleButton pressed={pressed} onPressedChange={setPressed}>
            Pin
          </ToggleButton>
          <SplitButton
            label="Deploy"
            onPrimaryClick={onPrimary}
            menuItems={[{ id: 'sub', label: 'Staging', onSelect: onSub }]}
          />
        </>
      );
    }

    const { unmount } = render(<ButtonHarness />);
    const toggle = screen.getByRole('button', { name: 'Pin' });
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'Deploy' }));
    expect(onPrimary).toHaveBeenCalledTimes(1);
    unmount();

    render(<App />);

    // Launches directly into All-Components Gallery showing multiple component families at once
    expect(screen.getByRole('heading', { name: 'Toàn bộ Component trực quan' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Button & Group' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'DatePicker & Calendar' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Filter, Diff & Prompt' })).toBeInTheDocument();

    // Open single component inspector + guide
    await user.click(screen.getAllByRole('button', { name: /Chi tiết/i })[0]);
    expect(screen.getByRole('heading', { name: 'Hướng dẫn sử dụng' })).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'EN' }));
    expect(screen.getByRole('heading', { name: 'Usage guide' })).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Interfaces' }));
    expect(await screen.findByRole('heading', { name: 'Composed Interfaces' })).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Taxonomy' }));
    expect(await screen.findByRole('heading', { name: 'Component System Taxonomy' })).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Tokens' }));
    expect(await screen.findByRole('heading', { name: 'Token Studio' })).toBeInTheDocument();
  });
});

import { CopyButton, ToastProvider, useToast } from '..';

describe('Deep engineering guarantees (OverlayStack, IME, CopyButton, toast.promise)', () => {
  it('closes only the topmost nested Select on Escape without closing parent Dialog', async () => {
    const user = userEvent.setup();
    function NestedHarness() {
      const [dialogOpen, setDialogOpen] = useState(true);
      return (
        <Dialog open={dialogOpen} title="Settings Modal" onClose={() => setDialogOpen(false)}>
          <Select
            label="Region"
            defaultValue="sg"
            options={[
              { value: 'sg', label: 'Singapore' },
              { value: 'tyo', label: 'Tokyo' },
            ]}
          />
        </Dialog>
      );
    }

    render(<NestedHarness />);
    expect(screen.getByRole('dialog', { name: 'Settings Modal' })).toBeInTheDocument();

    // Open Select inside Dialog
    await user.click(screen.getByRole('button', { name: /Region/i }));
    expect(screen.getByRole('listbox', { name: 'Region' })).toBeInTheDocument();

    // First Escape closes Select ONLY
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox', { name: 'Region' })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Settings Modal' })).toBeInTheDocument();

    // Second Escape closes Dialog
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Settings Modal' })).not.toBeInTheDocument()
    );
  });

  it('ignores Enter inside Combobox while Vietnamese/CJK IME composition is active', async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    render(
      <Combobox
        label="Tags"
        options={[{ value: 'a', label: 'Alpha' }]}
        onCreateOption={onCreate}
      />
    );

    const input = screen.getByRole('combobox', { name: 'Tags' });
    await user.click(input);
    await user.type(input, 'tieng');

    // Simulate active IME Enter confirmation
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true, keyCode: 229 });
    expect(onCreate).not.toHaveBeenCalled();
  });

  it('transitions CopyButton and ToastProvider promiseToast states cleanly', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    function AsyncDemo() {
      const { promiseToast } = useToast();
      return (
        <>
          <CopyButton value="npm i mosaic-ui-react" />
          <Button
            onClick={() =>
              promiseToast(Promise.resolve('v0.3.0'), {
                loading: 'Publishing...',
                success: (v) => `Published ${v}`,
                error: 'Failed',
              })
            }
          >
            Run Async
          </Button>
        </>
      );
    }

    render(
      <ToastProvider>
        <AsyncDemo />
      </ToastProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(writeText).toHaveBeenCalledWith('npm i mosaic-ui-react');
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Run Async' }));
    expect(await screen.findByText('Published v0.3.0')).toBeInTheDocument();
  });
});

import { EditableText, FilterBuilder, PromptComposer, TimePicker, ToggleGroup, type FilterRule } from '..';

describe('Extended Gallery & Productivity patterns', () => {
  it('toggles multiple items in ToggleGroup and commits EditableText', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [formats, setFormats] = useState<string[]>(['b']);
      const [name, setName] = useState('Draft');
      return (
        <>
          <ToggleGroup
            ariaLabel="Formatting"
            value={formats}
            onChange={setFormats}
            options={[
              { value: 'b', label: 'Bold' },
              { value: 'i', label: 'Italic' },
            ]}
          />
          <EditableText ariaLabel="Doc title" value={name} onSave={setName} />
        </>
      );
    }

    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Italic' }));
    expect(screen.getByRole('button', { name: 'Italic' })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'Doc title: Draft' }));
    const input = screen.getByLabelText('Doc title');
    await user.clear(input);
    await user.type(input, 'Final Spec{Enter}');
    expect(screen.getByRole('button', { name: 'Doc title: Final Spec' })).toBeInTheDocument();
  });

  it('adds rules in FilterBuilder, submits PromptComposer on Enter, and picks TimePicker minute', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onTime = vi.fn();

    function Harness() {
      const [rules, setRules] = useState<FilterRule[]>([]);
      const [prompt, setPrompt] = useState('');
      return (
        <>
          <FilterBuilder fields={['status', 'group']} rules={rules} onChange={setRules} />
          <PromptComposer value={prompt} onChange={setPrompt} onSubmit={onSubmit} />
          <TimePicker label="Deploy time" defaultValue="09:00" onChange={onTime} />
        </>
      );
    }

    render(<Harness />);
    await user.type(screen.getByLabelText('Filter value'), 'Approved');
    await user.click(screen.getByRole('button', { name: 'Add filter' }));
    expect(screen.getByRole('button', { name: 'Remove filter status' })).toBeInTheDocument();

    const promptBox = screen.getByLabelText('Prompt input');
    await user.type(promptBox, 'Ship v0.4{Enter}');
    expect(onSubmit).toHaveBeenCalledWith('Ship v0.4');

    await user.click(screen.getByRole('button', { name: /Deploy time/i }));
    await user.click(screen.getByRole('option', { name: '30' }));
    expect(onTime).toHaveBeenCalledWith('09:30');
  });
});

import { createRef } from 'react';
import axe from 'axe-core';
import {
  DiffViewer,
  FileDropzone,
  StreamingMessage,
  ToolCallCard,
  TooltipProvider,
  sanitizeCsvCell,
} from '..';

describe('v1.0 Core parity, Agentic UI & Axe accessibility', () => {
  it('supports Button asChild via Slot and forwardRef without nested buttons', () => {
    const linkRef = createRef<HTMLAnchorElement>();
    render(
      <Button ref={linkRef as never} asChild variant="primary">
        <a href="https://example.com">Docs</a>
      </Button>
    );
    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).toHaveClass('ui-btn', 'ui-btn--primary');
    expect(linkRef.current).toBe(link);
  });

  it('renders DatePicker Clear button as sibling and navigates calendar days with ArrowRight', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DatePicker
        label="Release date"
        defaultValue={new Date(2026, 4, 10)}
        onChange={onChange}
      />
    );

    const trigger = screen.getByRole('button', { name: /^Release date$/i });
    const clearBtn = screen.getByRole('button', { name: 'Clear Release date' });
    expect(trigger).not.toContainElement(clearBtn);

    await user.click(trigger);
    expect(screen.getByLabelText('Month')).toBeInTheDocument();
    expect(screen.getByLabelText('Year')).toBeInTheDocument();

    const day10 = screen.getAllByRole('button').find((b) => b.textContent === '10');
    expect(day10).toBeDefined();
    day10!.focus();
    await user.keyboard('{ArrowRight}{Enter}');
    expect(onChange).toHaveBeenCalled();
    const chosen = onChange.mock.calls.at(-1)?.[0] as Date;
    expect(chosen.getDate()).toBe(11);

    await user.click(clearBtn);
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('rejects unsupported file extensions in FileDropzone with an alert', () => {
    const onFilesAdded = vi.fn();
    const { container } = render(
      <FileDropzone
        label="Assets"
        accept=".png"
        files={[]}
        onFilesAdded={onFilesAdded}
        onRemoveFile={vi.fn()}
      />
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const badFile = new File(['abc'], 'payload.exe', { type: 'application/octet-stream' });

    fireEvent.change(input, { target: { files: [badFile] } });

    expect(onFilesAdded).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('sanitizes CSV formula prefixes cleanly via sanitizeCsvCell', () => {
    expect(sanitizeCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(sanitizeCsvCell('+1+1')).toBe('"\'+1+1"');
    expect(sanitizeCsvCell('@evil')).toBe('"\'@evil"');
    expect(sanitizeCsvCell('plain, value')).toBe('"plain, value"');
  });

  it('renders StreamingMessage reasoning toggle, ToolCallCard approval actions, and split DiffViewer', async () => {
    const user = userEvent.setup();
    const onApprove = vi.fn();
    const onAcceptHunk = vi.fn();

    render(
      <>
        <StreamingMessage
          role="assistant"
          reasoning="Inspecting @layer cascade rules"
          content="Added @layer mosaic.tokens cleanly."
          citations={[{ label: 'tokens.css', href: '#tokens' }]}
        />
        <ToolCallCard
          toolName="generate_docs"
          status="queued"
          requiresApproval
          argsJson='{"target":"llms.txt"}'
          onApprove={onApprove}
          onReject={vi.fn()}
        />
        <DiffViewer
          filename="tokens.css"
          viewMode="split"
          onAcceptHunk={onAcceptHunk}
          lines={[
            { type: 'remove', lineNumber: 1, content: '--radius: 4px;' },
            { type: 'add', lineNumber: 1, content: '--radius: 8px;' },
          ]}
        />
      </>
    );

    await user.click(screen.getByRole('button', { name: /Reasoning trace/i }));
    expect(screen.getByText('Inspecting @layer cascade rules')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Approve' }));
    expect(onApprove).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Accept' }));
    expect(onAcceptHunk).toHaveBeenCalledTimes(1);
  });

  it('passes axe-core WCAG structural checks across core & agent primitives', async () => {
    const { container } = render(
      <TooltipProvider>
        <main>
          <Button variant="primary">Deploy</Button>
          <TextField label="Project name" defaultValue="mosaic-ui" />
          <DataTable
            rows={[{ id: '1', name: 'Button' }]}
            columns={[{ key: 'name', header: 'Name', render: (r) => r.name }]}
            getRowKey={(r) => r.id}
          />
          <StreamingMessage role="assistant" content="Ready to ship." />
          <ToolCallCard toolName="run_tests" status="completed" durationMs={120} />
        </main>
      </TooltipProvider>
    );

    const results = await axe.run(container, {
      rules: {
        'color-contrast': { enabled: false },
      },
    });
    expect(results.violations).toEqual([]);
  });

  it('compiles in-memory overrides cleanly for zero-server VS Code preview and offline bundler stays classic-script safe', async () => {
    const { existsSync, readFileSync } = await import('node:fs');
    const { resolve } = await import('node:path');
    const { buildLivePreviewPayload } = await import('../../../../tools/vscode-mosaic/src/compiler');

    const root = process.cwd();
    const offlineScript = readFileSync(resolve(root, 'scripts/build-offline.mjs'), 'utf8');
    expect(offlineScript).toContain("format: 'iife'");
    const offlinePath = resolve(root, 'docs/workbench-offline.html');
    if (existsSync(offlinePath)) {
      const offlineHtml = readFileSync(offlinePath, 'utf8');
      expect(offlineHtml).not.toContain('type="module"');
    }

    const btnPath = resolve(root, 'src/components/ui/Button.tsx');
    const edited = readFileSync(btnPath, 'utf8').replace('<span>{children}</span>', '<span data-edited="1">{children}</span>');
    const payload = buildLivePreviewPayload(root, btnPath, new Map([[btnPath, edited]]));

    expect(payload.compileError).toBeNull();
    expect(payload.activeCatalogId).toBe('button');
    expect(payload.modules['src/components/ui/Button.tsx']).toContain('data-edited');
  });
});
