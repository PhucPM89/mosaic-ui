import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useDialog, useListbox, useSlider } from '../primitives';
import { buildLivePreviewPayload } from '../../../../tools/vscode-mosaic/src/compiler';
// @ts-expect-error ESM bin script verified directly in Vitest
import { auditUiCode, composeScreen, handleRpcRequest, validateThemeContrast } from '../../../../bin/mosaic-mcp.mjs';

function HeadlessDialogDemo({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { mounted, getBackdropProps, getDialogProps, getTitleProps, getCloseButtonProps } =
    useDialog({ open, onClose });
  if (!mounted) return null;
  return (
    <div {...getBackdropProps()}>
      <div {...getDialogProps()}>
        <h2 {...getTitleProps()}>Headless Modal</h2>
        <button {...getCloseButtonProps()}>Close</button>
      </div>
    </div>
  );
}

function HeadlessSliderDemo() {
  const { value, labelId, getTrackProps, getThumbProps, getHiddenInputProps } = useSlider({
    defaultValue: 20,
    step: 5,
    name: 'volume',
  });
  const hidden = getHiddenInputProps();
  return (
    <div dir="rtl">
      {hidden && <input {...hidden} />}
      <span id={labelId}>Headless Volume</span>
      <div {...getTrackProps()}>
        <div {...getThumbProps()} />
      </div>
      <output>{value}</output>
    </div>
  );
}

function HeadlessListboxDemo({ onPick }: { onPick: (val: string) => void }) {
  const options = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta (disabled)', disabled: true },
    { value: 'c', label: 'Gamma' },
  ];
  const { getListboxProps, getOptionProps } = useListbox({
    options,
    selectedValues: ['a'],
    onSelect: (opt) => onPick(opt.value),
  });
  return (
    <div {...getListboxProps('Demo List')} tabIndex={0}>
      {options.map((opt, idx) => (
        <div key={opt.value} {...getOptionProps(opt, idx)}>
          {opt.label}
        </div>
      ))}
    </div>
  );
}

describe('v3.0 AI-Native UI Ecosystem — Headless Primitives, MCP Server v2 & Generic AST Fixture Synthesis', () => {
  it('supports headless useDialog, RTL useSlider, and keyboard useListbox without styled wrappers', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onPick = vi.fn();

    render(
      <>
        <HeadlessDialogDemo open onClose={onClose} />
        <HeadlessSliderDemo />
        <HeadlessListboxDemo onPick={onPick} />
      </>
    );

    expect(screen.getByRole('dialog', { name: 'Headless Modal' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);

    const slider = screen.getByRole('slider', { name: 'Headless Volume' });
    act(() => slider.focus());
    await user.keyboard('{ArrowLeft}');
    expect(slider).toHaveAttribute('aria-valuenow', '25');

    const listbox = screen.getByRole('listbox', { name: 'Demo List' });
    act(() => listbox.focus());
    // Skips disabled 'Beta' and lands on 'Gamma'
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onPick).toHaveBeenCalledWith('c');
  });

  it('serves MCP v2 validate_theme_contrast, compose_screen, audit_ui_code v2, and mosaic://tokens', () => {
    const failing = validateThemeContrast({ accent: '#3b82f6', foreground: '#ffffff', surface: 'dark' });
    expect(failing.ok).toBe(false);
    expect(failing.ratio).toBeLessThan(4.5);
    expect(failing.suggestedFix).toBeTruthy();
    expect(failing.suggestedFix.ratio).toBeGreaterThanOrEqual(4.5);

    const passing = validateThemeContrast({ accent: '#1d4ed8', foreground: '#ffffff', surface: 'light' });
    expect(passing.ok).toBe(true);
    expect(passing.wcag.aaNormal).toBe(true);

    const blueprint = composeScreen({
      intent: 'AI agent chat workspace with tool approval and billing data table',
      locale: 'vi',
    });
    expect(blueprint.importStatements.join('\n')).toContain('mosaic-ui-react/agent');
    expect(blueprint.importStatements.join('\n')).toContain('mosaic-ui-react/data');
    expect(blueprint.cliCopyOwnCommand).toContain('AgentUI');

    const cssAudit = auditUiCode({
      filename: 'custom.css',
      code: '.box { margin-left: 12px; z-index: 99; }',
    });
    expect(cssAudit.ok).toBe(false);
    expect(cssAudit.issues.map((i: { rule: string }) => i.rule)).toEqual(
      expect.arrayContaining(['no-hardcoded-z-index', 'logical-rtl-css']),
    );

    const toolsResp = handleRpcRequest({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
    const toolNames = toolsResp.result.tools.map((t: { name: string }) => t.name);
    expect(toolNames).toEqual(
      expect.arrayContaining(['validate_theme_contrast', 'compose_screen']),
    );

    const tokenRes = handleRpcRequest({
      jsonrpc: '2.0',
      id: 2,
      method: 'resources/read',
      params: { uri: 'mosaic://tokens' },
    });
    const parsedTokens = JSON.parse(tokenRes.result.contents[0].text);
    expect(parsedTokens.zIndex.tooltip.$value).toBeGreaterThan(parsedTokens.zIndex.modal.$value);
  });

  it('synthesizes recursive JSON knobs for unknown external consumer components with complex interfaces', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'mosaic-v3-synth-'));
    try {
      const compPath = join(tmp, 'DeploymentCard.tsx');
      writeFileSync(
        compPath,
        `export interface MetricPoint {
  id: string;
  label: string;
  latency: number;
  healthy: boolean;
}
export interface OwnerInfo {
  name: string;
  email: string;
}
export interface DeploymentCardProps {
  title: string;
  metrics: readonly MetricPoint[];
  owner: OwnerInfo;
  tags: string[];
}
export function DeploymentCard({ title, metrics, owner, tags }: DeploymentCardProps) {
  return <div>{title}:{owner.name}:{metrics.length}:{tags.join(',')}</div>;
}
`,
      );

      const payload = buildLivePreviewPayload(tmp, compPath);
      expect(payload.mode).toBe('standalone');
      expect(payload.compileError).toBeNull();
      const meta = payload.exportedComponents.find((c) => c.name === 'DeploymentCard');
      expect(meta).toBeTruthy();

      const metricsKnob = meta!.knobs.find((k) => k.name === 'metrics');
      expect(metricsKnob?.control).toBe('json');
      expect(Array.isArray(metricsKnob?.defaultValue)).toBe(true);
      expect((metricsKnob?.defaultValue as Record<string, unknown>[])[0]).toMatchObject({
        id: 'item-1',
        latency: 12,
        healthy: true,
      });

      const ownerKnob = meta!.knobs.find((k) => k.name === 'owner');
      expect(ownerKnob?.control).toBe('json');
      expect((ownerKnob?.defaultValue as Record<string, unknown>).email).toContain('@mosaic.ui');

      const tagsKnob = meta!.knobs.find((k) => k.name === 'tags');
      expect(tagsKnob?.defaultValue).toEqual(['Alpha', 'Beta']);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
