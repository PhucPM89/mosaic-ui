import { useState } from 'react';
import { CodeBlock, SegmentedControl, Slider } from '../components/ui';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

const PRESET_SWATCHES = [
  { name: 'Ultramarine', hex: '#1d4ed8' },
  { name: 'Forest', hex: '#047857' },
  { name: 'Plum', hex: '#6d28d9' },
  { name: 'Crimson', hex: '#be123c' },
  { name: 'Slate Ink', hex: '#1f2937' },
] as const;

export function ThemeTokenStudio({
  surface,
  onSurfaceChange,
  radiusPx,
  onRadiusPxChange,
  customHex,
  onCustomHexChange,
}: {
  surface: 'light' | 'dark';
  onSurfaceChange: (s: 'light' | 'dark') => void;
  radiusPx: number;
  onRadiusPxChange: (px: number) => void;
  customHex: string;
  onCustomHexChange: (hex: string) => void;
}) {
  const [textColor, setTextColor] = useState('#ffffff');
  const ratio = contrastRatio(customHex, textColor);
  const surfaceBg = surface === 'light' ? '#ffffff' : '#151b24';
  const surfaceRatio = contrastRatio(customHex, surfaceBg);
  const wcagGrade = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Fail';

  const cssOutput = `:root {
  --accent: ${customHex};
  --text-on-accent: ${textColor};
  --radius-sm: ${Math.max(2, radiusPx - 2)}px;
  --radius-md: ${radiusPx}px;
  --radius-lg: ${radiusPx + 4}px;
}`;

  return (
    <div className="wb-studio-grid">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div className="wb-control-group">
          <span className="wb-control-label">Surface mode</span>
          <SegmentedControl
            ariaLabel="Studio surface mode"
            value={surface}
            onChange={onSurfaceChange}
            options={[
              { value: 'light', label: 'Light surface' },
              { value: 'dark', label: 'Dark surface' },
            ]}
          />
        </div>

        <div className="wb-control-group">
          <span className="wb-control-label">Brand accent color</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            {PRESET_SWATCHES.map((swatch) => (
              <button
                key={swatch.hex}
                type="button"
                aria-label={`Select ${swatch.name} accent`}
                onClick={() => onCustomHexChange(swatch.hex)}
                className="wb-swatch"
                style={{
                  backgroundColor: swatch.hex,
                  boxShadow:
                    customHex.toLowerCase() === swatch.hex
                      ? '0 0 0 2px var(--bg-surface), 0 0 0 4px var(--accent)'
                      : undefined,
                }}
              />
            ))}
            <input
              type="color"
              aria-label="Custom accent color"
              value={customHex}
              onChange={(e) => onCustomHexChange(e.target.value)}
              style={{
                width: 34,
                height: 30,
                border: '1px solid var(--border-strong)',
                borderRadius: 'var(--radius-sm)',
                padding: 2,
                background: 'var(--bg-surface)',
                cursor: 'pointer',
              }}
            />
            <code className="tabular-nums" style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
              {customHex.toUpperCase()}
            </code>
          </div>
        </div>

        <div className="wb-control-group">
          <span className="wb-control-label">Button foreground contrast</span>
          <SegmentedControl
            ariaLabel="Accent foreground text"
            size="sm"
            value={textColor}
            onChange={setTextColor}
            options={[
              { value: '#ffffff', label: 'White (#FFFFFF)' },
              { value: '#111827', label: 'Ink (#111827)' },
            ]}
          />
        </div>

        <Slider
          label="Base corner radius"
          value={radiusPx}
          onChange={onRadiusPxChange}
          min={2}
          max={16}
          step={2}
          unit="px"
        />

        <div className="wb-contrast-row tabular-nums">
          <div>
            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
              Label on accent
            </div>
            <div style={{ fontWeight: 700 }}>
              {ratio.toFixed(2)}:1 ({wcagGrade})
            </div>
          </div>
          <div>
            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
              Accent on {surface} surface
            </div>
            <div style={{ fontWeight: 700 }}>{surfaceRatio.toFixed(2)}:1</div>
          </div>
        </div>
      </div>

      <CodeBlock filename="tokens.override.css" code={cssOutput} />
    </div>
  );
}
