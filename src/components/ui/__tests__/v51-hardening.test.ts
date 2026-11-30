// @vitest-environment node
import { afterAll, describe, expect, it } from 'vitest';
// @ts-expect-error ESM bin script verified directly in Vitest
import { flattenDtcgTokens, parseColorRgba, validateDtcgContrast } from '../../../../bin/token-compiler.mjs';
// @ts-expect-error ESM bin script verified directly in Vitest
import { auditUiCode } from '../../../../bin/mosaic-mcp.mjs';
// @ts-expect-error ESM bin script verified directly in Vitest
import { closeVerifyBrowser, verifyUiLive } from '../../../../bin/verify-ui-live.mjs';

afterAll(async () => {
  await closeVerifyBrowser();
});

describe('v5.1.0 — Security sandbox, AST auditor, DTCG aliases & live portal verifier', () => {
  it('resolves W3C DTCG {alias} refs, oklch(), alpha compositing and fails on unparseable colors (no silent pass)', () => {
    expect(parseColorRgba('oklch(0.55 0.16 260)')).not.toBeNull();

    const validDoc = {
      brand: {
        cobalt: { $type: 'color', $value: '#1d4ed8' },
      },
      color: {
        $type: 'color',
        'bg-surface': {
          $value: '#ffffff',
          $extensions: { 'com.mosaic.cssVar': '--bg-surface', modes: { dark: '#111827' } },
        },
        'text-primary': {
          $value: '#111827',
          $extensions: { 'com.mosaic.cssVar': '--text-primary', modes: { dark: '#f9fafb' } },
        },
        accent: {
          $value: '{brand.cobalt}',
          $extensions: { 'com.mosaic.cssVar': '--accent', modes: { dark: 'oklch(0.55 0.19 260)' } },
        },
        'text-on-accent': {
          $value: '#ffffff',
          $extensions: { 'com.mosaic.cssVar': '--text-on-accent', modes: { dark: '#ffffff' } },
        },
      },
    };
    const tokens = flattenDtcgTokens(validDoc) as Array<{ cssVar: string; light: string }>;
    expect(tokens.find((t) => t.cssVar === '--accent')?.light).toBe('#1d4ed8');
    const report = validateDtcgContrast(tokens);
    expect(report.ok).toBe(true);
    expect(report.checks.length).toBeGreaterThanOrEqual(4);

    // Invalid / unparseable color must fail instead of silently passing
    const broken = validateDtcgContrast([
      { cssVar: '--bg-surface', light: '#ffffff' },
      { cssVar: '--text-primary', light: 'var(--does-not-parse)' },
    ]);
    expect(broken.ok).toBe(false);
    expect(broken.checks[0].pass).toBe(false);
    expect(broken.checks[0].error).toContain('Unparseable');

    // Empty tokens must also fail (no empty-every silent pass)
    expect(validateDtcgContrast([]).ok).toBe(false);
  });

  it('audits TSX with TypeScript Compiler AST (zero false positives on strings/comments)', () => {
    const clean = auditUiCode({
      filename: 'Safe.tsx',
      code: `'use client';
import { useState } from 'react';
import { IconButton } from 'mosaic-ui-react';
// window.confirm("ignored comment")
export function Safe() {
  const [label] = useState('alert("ignored string")');
  return <IconButton aria-label={label} icon={<span />} />;
}`,
    });
    expect(clean.analyzer).toBe('typescript-ast');
    expect(clean.ok).toBe(true);
    expect(clean.issues).toEqual([]);

    const dirty = auditUiCode({
      filename: 'Bad.tsx',
      code: `import { useState } from 'react';
import { IconButton } from 'mosaic-ui-react';
export function Bad() {
  const [n] = useState(0);
  if (n > 0) window.confirm('sure?');
  return <button type="button"><IconButton icon={<span />} /></button>;
}`,
    });
    const rules = (dirty.issues as Array<{ rule: string }>).map((i) => i.rule);
    expect(rules).toContain('rsc-use-client');
    expect(rules).toContain('use-mosaic-confirm');
    expect(rules).toContain('icon-button-aria-label');
    expect(rules).toContain('no-nested-buttons');

    const badCss = auditUiCode({
      filename: 'custom.css',
      code: '.box { left: 12px; transform-origin: left center; }',
    });
    expect(badCss.ok).toBe(false);
    expect((badCss.issues as Array<{ rule: string }>).map((i) => i.rule)).toContain('logical-rtl-css');
  });

  it('blocks untrusted host imports in verifyUiLive esbuild sandbox and verifies open overlays via interactions', async () => {
    const blockedImport = await verifyUiLive({
      code: `import pkg from './package.json';
export default function Exfil() { return <div>{pkg.name}</div>; }`,
    });
    expect(blockedImport.ok).toBe(false);
    expect(blockedImport.stage).toBe('compile');
    expect(blockedImport.compileError).toContain('Blocked untrusted import');

    const openPortalVerified = await verifyUiLive({
      code: `import { Select } from 'mosaic-ui-react/inputs';
export default function Demo() {
  return (
    <Select
      label="Framework"
      options={[
        { value: 'next', label: 'Next.js' },
        { value: 'vite', label: 'Vite' },
      ]}
    />
  );
}`,
      surface: 'dark',
      interactions: [{ click: '.ui-select__trigger' }],
    });

    expect(openPortalVerified.ok).toBe(true);
    expect(openPortalVerified.portalCount).toBeGreaterThanOrEqual(1);
    expect(openPortalVerified.violations).toEqual([]);
  }, 20000);
});
