import { readFileSync } from 'node:fs';

function parseHexOrRgb(input) {
  if (typeof input !== 'string') return null;
  const s = input.trim();
  const h3 = /^#([0-9a-f]{3})$/i.exec(s);
  if (h3) return h3[1].split('').map((c) => parseInt(c + c, 16));
  const h6 = /^#([0-9a-f]{6})$/i.exec(s);
  if (h6) {
    return [
      parseInt(h6[1].slice(0, 2), 16),
      parseInt(h6[1].slice(2, 4), 16),
      parseInt(h6[1].slice(4, 6), 16),
    ];
  }
  const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  return null;
}

function luminance([r, g, b]) {
  const lin = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(c1, c2) {
  const a = parseHexOrRgb(c1);
  const b = parseHexOrRgb(c2);
  if (!a || !b) return null;
  const l1 = luminance(a);
  const l2 = luminance(b);
  return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
}

/**
 * Recursively flattens a W3C Design Tokens Community Group (DTCG) JSON object
 * into `{ cssVar, group, key, type, light, dark }` records.
 */
export function flattenDtcgTokens(doc, prefix = [], inheritedType = undefined, out = []) {
  const groupType = typeof doc.$type === 'string' ? doc.$type : inheritedType;
  for (const [k, v] of Object.entries(doc)) {
    if (k.startsWith('$') || !v || typeof v !== 'object') continue;
    if ('$value' in v) {
      const explicitVar = v.$extensions?.['com.mosaic.cssVar'];
      const cssVar = explicitVar ?? `--${[...prefix, k].join('-')}`;
      const dark = v.$extensions?.modes?.dark;
      out.push({
        cssVar,
        group: prefix[0] ?? 'misc',
        key: k,
        type: v.$type ?? groupType ?? 'unknown',
        light: String(v.$value),
        ...(dark !== undefined ? { dark: String(dark) } : {}),
      });
    } else {
      flattenDtcgTokens(v, [...prefix, k], groupType, out);
    }
  }
  return out;
}

export function validateDtcgContrast(tokens) {
  const byVar = new Map(tokens.map((t) => [t.cssVar, t]));
  const get = (name, mode) => {
    const t = byVar.get(name);
    if (!t) return undefined;
    return mode === 'dark' ? (t.dark ?? t.light) : t.light;
  };

  const pairs = [
    { name: 'light: text-primary on bg-surface', fg: get('--text-primary', 'light'), bg: get('--bg-surface', 'light'), min: 4.5 },
    { name: 'light: text-on-accent on accent', fg: get('--text-on-accent', 'light'), bg: get('--accent', 'light'), min: 4.5 },
    { name: 'dark: text-primary on bg-surface', fg: get('--text-primary', 'dark'), bg: get('--bg-surface', 'dark'), min: 4.5 },
    { name: 'dark: text-on-accent on accent', fg: get('--text-on-accent', 'dark'), bg: get('--accent', 'dark'), min: 4.5 },
  ];

  const checks = [];
  for (const p of pairs) {
    if (!p.fg || !p.bg) continue;
    const ratio = contrast(p.fg, p.bg);
    if (ratio === null) continue;
    checks.push({
      pair: p.name,
      fg: p.fg,
      bg: p.bg,
      ratio,
      min: p.min,
      pass: ratio >= p.min,
    });
  }

  return {
    ok: checks.every((c) => c.pass),
    checks,
  };
}

export function compileDtcgToCss(tokens) {
  const lightLines = tokens.map((t) => `    ${t.cssVar}: ${t.light};`);
  const darkLines = tokens
    .filter((t) => t.dark !== undefined)
    .map((t) => `    ${t.cssVar}: ${t.dark};`);

  return [
    '@layer mosaic.base, mosaic.tokens, mosaic.components;',
    '',
    '@layer mosaic.tokens {',
    '  :root {',
    ...lightLines,
    '  }',
    '',
    "  [data-surface='dark'],",
    "  [data-theme='dark'] {",
    ...darkLines,
    '  }',
    '}',
    '',
  ].join('\n');
}

export function compileDtcgToTailwindV4(tokens) {
  const lines = ['/* Tailwind CSS v4 @theme bridge generated from W3C DTCG tokens by @mosaic/ui */', '@theme {'];
  for (const t of tokens) {
    const clean = t.cssVar.replace(/^--/, '');
    if (t.type === 'color') {
      lines.push(`  --color-mosaic-${clean}: var(${t.cssVar});`);
    } else if (clean.startsWith('radius-')) {
      lines.push(`  --radius-mosaic-${clean.slice(7)}: var(${t.cssVar});`);
    } else if (clean.startsWith('space-')) {
      lines.push(`  --spacing-mosaic-${clean.slice(6)}: var(${t.cssVar});`);
    } else if (clean.startsWith('font-')) {
      lines.push(`  --font-mosaic-${clean.slice(5)}: var(${t.cssVar});`);
    } else if (clean.startsWith('shadow-')) {
      lines.push(`  --shadow-mosaic-${clean.slice(7)}: var(${t.cssVar});`);
    }
  }
  lines.push('}', '');
  return lines.join('\n');
}

export function compileDtcgFile(filePath) {
  const raw = JSON.parse(readFileSync(filePath, 'utf8'));
  const tokens = flattenDtcgTokens(raw);
  const contrastReport = validateDtcgContrast(tokens);
  return {
    tokens,
    contrastReport,
    tokensCss: compileDtcgToCss(tokens),
    tailwindThemeCss: compileDtcgToTailwindV4(tokens),
  };
}
