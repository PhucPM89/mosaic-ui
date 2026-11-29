import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Avatar,
  AvatarGroup,
  Breadcrumbs,
  Button,
  ButtonGroup,
  Calendar,
  Checkbox,
  CodeBlock,
  Dialog,
  Field,
  FileTriggerButton,
  Grid,
  Portal,
  RadioGroup,
  ScrollArea,
  Select,
  Switch,
  Textarea,
  TextField,
  Timeline,
} from '..';
// @ts-expect-error ESM bin script verified directly in Vitest
import { handleRpcRequest } from '../../../../bin/mosaic-mcp.mjs';

function NestedDialogHarness() {
  const [openA, setOpenA] = useState(true);
  const [openB, setOpenB] = useState(false);

  return (
    <main data-testid="app-main">
      <button type="button" onClick={() => setOpenA(true)}>
        Open A
      </button>
      <Dialog
        open={openA}
        title="Primary Modal"
        description="Confirm primary settings before continuing."
        onClose={() => setOpenA(false)}
      >
        <button type="button" onClick={() => setOpenB(true)}>
          Open Nested
        </button>
      </Dialog>
      <Dialog open={openB} title="Nested Modal" onClose={() => setOpenB(false)}>
        Nested body
      </Dialog>
    </main>
  );
}

describe('v3.1 Zero-Drift Architecture — Modal inert, FieldContext, Uncontrolled SelectionControls & 100% Direct Component Coverage', () => {
  it('isolates background DOM with ref-counted inert/aria-hidden across nested Dialogs and wires aria-describedby', async () => {
    const user = userEvent.setup();
    const { container } = render(<NestedDialogHarness />);

    const dialogA = screen.getByRole('dialog', { name: 'Primary Modal' });
    const desc = screen.getByText('Confirm primary settings before continuing.');
    expect(dialogA).toHaveAttribute('aria-describedby', desc.id);
    expect(container).toHaveAttribute('inert', '');
    expect(container).toHaveAttribute('aria-hidden', 'true');

    // Open nested modal B -> container stays inert
    await user.click(screen.getByRole('button', { name: 'Open Nested' }));
    expect(screen.getByRole('dialog', { name: 'Nested Modal' })).toBeInTheDocument();
    expect(container).toHaveAttribute('inert', '');

    // Close nested modal B via Escape -> primary modal A still keeps container inert
    await user.keyboard('{Escape}');
    expect(container).toHaveAttribute('inert', '');

    // Close primary modal A via Escape -> container inert/aria-hidden restored
    await user.keyboard('{Escape}');
    expect(container).not.toHaveAttribute('inert');
    expect(container).not.toHaveAttribute('aria-hidden');
  });

  it('eliminates duplicate labels via FieldContext when wrapping TextField and Select', () => {
    const { container } = render(
      <div>
        <Field label="Work Email" htmlFor="work-email" description="Company address" error="Required" required>
          <TextField name="email" />
        </Field>
        <Field label="Region" htmlFor="deploy-region" error="Pick a region">
          <Select
            name="region"
            options={[
              { value: 'us', label: 'US East' },
              { value: 'eu', label: 'EU Central' },
            ]}
          />
        </Field>
      </div>
    );

    // Exactly 2 <label> elements total (no duplicated internal labels)
    expect(container.querySelectorAll('label')).toHaveLength(2);

    const emailInput = screen.getByLabelText(/Work Email/);
    expect(emailInput).toHaveAttribute('id', 'work-email');
    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    expect(emailInput.getAttribute('aria-describedby')).toContain('work-email-desc');
    expect(emailInput.getAttribute('aria-describedby')).toContain('work-email-err');

    const regionTrigger = screen.getByLabelText(/Region/);
    expect(regionTrigger).toHaveAttribute('id', 'deploy-region');
    expect(regionTrigger).toHaveAttribute('aria-invalid', 'true');
  });

  it('supports uncontrolled Checkbox, Switch, and RadioGroup with FormData and native form.reset()', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <form>
        <Checkbox label="Accept terms" name="terms" value="yes" defaultChecked={false} />
        <Switch label="Auto deploy" name="autodeploy" value="on" defaultChecked={true} />
        <RadioGroup
          name="tier"
          ariaLabel="Tier"
          defaultValue="free"
          options={[
            { value: 'free', label: 'Free' },
            { value: 'pro', label: 'Pro' },
          ]}
        />
        <button type="reset">Reset form</button>
      </form>
    );

    const form = container.querySelector('form') as HTMLFormElement;
    await user.click(screen.getByLabelText('Accept terms'));
    await user.click(screen.getByRole('switch', { name: 'Auto deploy' }));
    await user.click(screen.getByLabelText('Pro'));

    const mutated = new FormData(form);
    expect(mutated.get('terms')).toBe('yes');
    expect(mutated.get('autodeploy')).toBeNull();
    expect(mutated.get('tier')).toBe('pro');

    await user.click(screen.getByRole('button', { name: 'Reset form' }));

    const restored = new FormData(form);
    expect(restored.get('terms')).toBeNull();
    expect(restored.get('autodeploy')).toBe('on');
    expect(restored.get('tier')).toBe('free');
  });

  it('serves compact mosaic://registry/index resource via MCP Server v2', () => {
    const resp = handleRpcRequest({
      jsonrpc: '2.0',
      id: 11,
      method: 'resources/read',
      params: { uri: 'mosaic://registry/index' },
    });
    const text: string = resp.result.contents[0].text;
    expect(text.length).toBeLessThan(35000);
    const parsed = JSON.parse(text);
    expect(parsed.totalPrimitives).toBeGreaterThanOrEqual(90);
    expect(parsed.primitives.some((p: { name: string }) => p.name === 'useDialog')).toBe(true);
  });

  it('directly tests all 11 previously untested components (ButtonGroup, FileTriggerButton, Textarea, Calendar, Breadcrumbs, AvatarGroup, CodeBlock, Timeline, Grid, ScrollArea, Portal)', async () => {
    const user = userEvent.setup();
    const onFiles = vi.fn();
    const onDateChange = vi.fn();

    render(
      <div data-surface="dark">
        <ButtonGroup>
          <Button>Left</Button>
          <Button>Right</Button>
        </ButtonGroup>

        <FileTriggerButton label="Upload JSON" accept=".json" onFilesSelected={onFiles} />

        <Textarea label="Release notes" maxLength={120} defaultValue="Initial" />

        <Calendar mode="single" defaultValue={new Date(2026, 4, 15)} onChange={onDateChange} />

        <Breadcrumbs
          items={[
            { label: 'Home', href: '#home' },
            { label: 'Library', href: '#lib' },
            { label: 'Button' },
          ]}
        />

        <AvatarGroup>
          <Avatar name="Minh Pham" />
          <Avatar name="Lan Nguyen" />
        </AvatarGroup>

        <CodeBlock filename="example.tsx" code="export const ok = 1;" />

        <Timeline
          entries={[
            { id: '1', title: 'Deployed v3.1', timestamp: '2m ago', tone: 'success' },
          ]}
        />

        <Grid minItemWidth={180} gap={12}>
          <div>Cell A</div>
          <div>Cell B</div>
        </Grid>

        <ScrollArea maxHeight={120}>
          <div>Scrollable content</div>
        </ScrollArea>

        <Portal>
          <div data-testid="standalone-portal">Portaled node</div>
        </Portal>
      </div>
    );

    // ButtonGroup
    expect(screen.getByRole('button', { name: 'Left' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Right' })).toBeInTheDocument();

    // FileTriggerButton
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const sampleFile = new File(['{}'], 'tokens.json', { type: 'application/json' });
    fireEvent.change(fileInput, { target: { files: [sampleFile] } });
    expect(onFiles).toHaveBeenCalledWith([sampleFile]);

    // Textarea
    const area = screen.getByLabelText('Release notes');
    await user.type(area, ' v3.1');
    expect(area).toHaveValue('Initial v3.1');
    expect(screen.getByText('12/120')).toBeInTheDocument();

    // Calendar
    const day20 = screen.getByRole('button', { name: 'May 20, 2026' });
    await user.click(day20);
    expect(onDateChange).toHaveBeenCalled();

    // Breadcrumbs
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
    expect(screen.getByText('Button')).toHaveAttribute('aria-current', 'page');

    // AvatarGroup renders member avatars cleanly
    expect(screen.getByText('MP')).toBeInTheDocument();
    expect(screen.getByText('LN')).toBeInTheDocument();

    // CodeBlock
    expect(screen.getByText('example.tsx')).toBeInTheDocument();
    expect(screen.getByText('export const ok = 1;')).toBeInTheDocument();

    // Timeline, Grid, ScrollArea, Portal
    expect(screen.getByText('Deployed v3.1')).toBeInTheDocument();
    expect(screen.getByText('Cell A')).toBeInTheDocument();
    expect(screen.getByText('Scrollable content')).toBeInTheDocument();
    const portaled = screen.getByTestId('standalone-portal');
    expect(portaled.closest('.ui-portal-root')).toHaveAttribute('data-surface', 'dark');
  });
});
