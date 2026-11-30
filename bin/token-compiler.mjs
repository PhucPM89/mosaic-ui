import { readFileSync } from 'node:fs';

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

function linearSrgbToByte(c) {
  const s = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(clamp01(c), 1 / 2.4) - 0.055;
  return Math.round(clamp01(s) * 255);
}

function oklchToRgba(lRaw, cRaw, hDeg, alpha = 1) {
  const l = lRaw > 1 ? lRaw / 100 : lRaw;
  const hRad = (hDeg * Math.PI) / 180;
  const a = cRaw * Math.cos(hRad);
  const b = cRaw * Math.sin(hRad);

  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  const rLin = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const gLin = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const bLin = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3;

  return [linearSrgbToByte(rLin), linearSrgbToByte(gLin), linearSrgbToByte(bLin), clamp01(alpha)];
}

export function parseColorRgba(input) {
  if (typeof input !== 'string') return null;
  const s = input.trim();

  const h3 = /^#([0-9a-f]{3})$/i.exec(s);
  if (h3) {
    const [r, g, b] = h3[1].split('').map((c) => parseInt(c + c, 16));
    return [r, g, b, 1];
  }
  const h6 = /^#([0-9a-f]{6})$/i.exec(s);
  if (h6) {
    return [
      parseInt(h6[1].slice(0, 2), 16),
      parseInt(h6[1].slice(2, 4), 16),
      parseInt(h6[1].slice(4, 6), 16),
      1,
    ];
  }
  const h8 = /^#([0-9a-f]{8})$/i.exec(s);
  if (h8) {
    return [
      parseInt(h8[1].slice(0, 2), 16),
      parseInt(h8[1].slice(2, 4), 16),
      parseInt(h8[1].slice(4, 6), 16),
      parseInt(h8[1].slice(6, 8), 16) / 255,
    ];
  }

  const rgb = /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(s);
  if (rgb) {
    let a = 1;
    if (rgb[4] !== undefined) {
      a = rgb[4].endsWith('%') ? parseFloat(rgb[4]) / 100 : parseFloat(rgb[4]);
    }
    return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), clamp01(a)];
  }

  const oklch = /^oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?(?:\s*\/\s*([\d.]+%?))?\s*\)$/i.exec(s);
  if (oklch) {
    const lVal = oklch[1].endsWith('%') ? parseFloat(oklch[1]) / 100 : parseFloat(oklch[1]);
    let a = 1;
    if (oklch[4] !== undefined) {
      a = oklch[4].endsWith('%') ? parseFloat(oklch[4]) / 100 : parseFloat(oklch[4]);
    }
    return oklchToRgba(lVal, parseFloat(oklch[2]), parseFloat(oklch[3]), a);
  }

  return null;
}

function compositeOver(fgRgba, bgRgb) {
  const alpha = fgRgba[3] ?? 1;
  if (alpha >= 0.999) return [fgRgba[0], fgRgba[1], fgRgba[2]];
  return [
    fgRgba[0] * alpha + bgRgb[0] * (1 - alpha),
    fgRgba[1] * alpha + bgRgb[1] * (1 - alpha),
    fgRgba[2] * alpha + bgRgb[2] * (1 - alpha),
  ];
}

function luminance([r, g, b]) {
  const lin = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrastOnSurface(fgInput, bgInput, surfaceFallback = '#ffffff') {
  const surfaceRgba = parseColorRgba(surfaceFallback) ?? [255, 255, 255, 1];
  const fgRgba = parseColorRgba(fgInput);
  const bgRgba = parseColorRgba(bgInput);
  if (!fgRgba || !bgRgba) return null;

  const resolvedBg = compositeOver(bgRgba, surfaceRgba);
  const resolvedFg = compositeOver(fgRgba, resolvedBg);
  const l1 = luminance(resolvedFg);
  const l2 = luminance(resolvedBg);
  return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
}

function buildTokenLookup(doc, prefix = [], out = new Map()) {
  for (const [k, v] of Object.entries(doc)) {
    if (k.startsWith('$') || !v || typeof v !== 'object') continue;
    const path = [...prefix, k];
    if ('$value' in v) {
      out.set(path.join('.'), v);
    } else {
      buildTokenLookup(v, path, out);
    }
  }
  return out;
}

function resolveDtcgRef(rawValue, mode, lookup, visited = new Set()) {
  const str = String(rawValue).trim();
  const refMatch = /^\{([^}]+)\}$/.exec(str);
  if (!refMatch) return str;
  const targetPath = refMatch[1].trim();
  if (visited.has(targetPath)) {
    throw new Error(`Circular W3C DTCG reference detected: {${targetPath}}`);
  }
  const target = lookup.get(targetPath);
  if (!target) {
    throw new Error(`Unresolved W3C DTCG token reference: {${targetPath}}`);
  }
  visited.add(targetPath);
  const nextRaw =
    mode === 'dark' && target.$extensions?.modes?.dark !== undefined
      ? target.$extensions.modes.dark
      : target.$value;
  return resolveDtcgRef(nextRaw, mode, lookup, visited);
}

/**
 * Recursively flattens a W3C Design Tokens Community Group (DTCG) JSON object
 * into `{ cssVar, group, key, type, light, dark }` records, resolving `{alias}` refs.
 */
export function flattenDtcgTokens(doc, prefix = [], inheritedType = undefined, out = [], lookup = null) {
  const tokenLookup = lookup ?? buildTokenLookup(doc);
  const groupType = typeof doc.$type === 'string' ? doc.$type : inheritedType;
  for (const [k, v] of Object.entries(doc)) {
    if (k.startsWith('$') || !v || typeof v !== 'object') continue;
    if ('$value' in v) {
      const explicitVar = v.$extensions?.['com.mosaic.cssVar'];
      const cssVar = explicitVar ?? `--${[...prefix, k].join('-')}`;
      const light = resolveDtcgRef(v.$value, 'light', tokenLookup);
      const darkRaw = v.$extensions?.modes?.dark;
      const dark = darkRaw !== undefined ? resolveDtcgRef(darkRaw, 'dark', tokenLookup) : undefined;
      out.push({
        cssVar,
        group: prefix[0] ?? 'misc',
        key: k,
        type: v.$type ?? groupType ?? 'unknown',
        light,
        ...(dark !== undefined ? { dark } : {}),
      });
    } else {
      flattenDtcgTokens(v, [...prefix, k], groupType, out, tokenLookup);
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

  const pairs = [];
  for (const mode of ['light', 'dark']) {
    const surfaceBase = get('--bg-surface', mode) ?? (mode === 'dark' ? '#151b24' : '#ffffff');
    const candidates = [
      { label: `${mode}: text-primary on bg-surface`, fg: get('--text-primary', mode), bg: get('--bg-surface', mode), min: 4.5 },
      { label: `${mode}: text-primary on bg-page`, fg: get('--text-primary', mode), bg: get('--bg-page', mode), min: 4.5 },
      { label: `${mode}: text-muted on bg-surface`, fg: get('--text-muted', mode), bg: get('--bg-surface', mode), min: 4.5 },
      { label: `${mode}: text-on-accent on accent`, fg: get('--text-on-accent', mode), bg: get('--accent', mode), min: 4.5 },
      { label: `${mode}: accent-text on accent-soft`, fg: get('--accent-text', mode), bg: get('--accent-soft', mode), min: 4.5 },
      { label: `${mode}: danger on danger-soft`, fg: get('--danger', mode), bg: get('--danger-soft', mode), min: 4.5 },
      { label: `${mode}: success on success-soft`, fg: get('--success', mode), bg: get('--success-soft', mode), min: 4.5 },
      { label: `${mode}: warning on warning-soft`, fg: get('--warning', mode), bg: get('--warning-soft', mode), min: 4.5 },
    ];
    for (const c of candidates) {
      if (c.fg !== undefined && c.bg !== undefined) {
        pairs.push({ ...c, surfaceBase });
      }
    }
  }

  const checks = [];
  for (const p of pairs) {
    const ratio = contrastOnSurface(p.fg, p.bg, p.surfaceBase);
    if (ratio === null) {
      checks.push({
        pair: p.label,
        fg: p.fg,
        bg: p.bg,
        ratio: 0,
        min: p.min,
        pass: false,
        error: `Unparseable color token(s): "${p.fg}" / "${p.bg}"`,
      });
      continue;
    }
    checks.push({
      pair: p.label,
      fg: p.fg,
      bg: p.bg,
      ratio,
      min: p.min,
      pass: ratio >= p.min,
    });
  }

  return {
    ok: checks.length > 0 && checks.every((c) => c.pass),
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
  const lines = ['/* Tailwind CSS v4 @theme bridge generated from W3C DTCG tokens by mosaic-ui-react */', '@theme {'];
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
