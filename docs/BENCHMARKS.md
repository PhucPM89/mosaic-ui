# @mosaic/ui v7.1.0 — Empirical Benchmarks & Verification Proof

> Auto-generated directly from `dist-lib/` transitive ESM graphs and live Headless Chromium verification (`scripts/generate-benchmarks.mjs`).

## 1. Transitive Bundle Footprint (`preserveModules: true`)

Every gzip figure below measures the **full transitive local dependency graph** (entrypoint + every imported module), not just thin barrel re-exports:

| Artifact / Subpath | Reachable Modules | Raw Size | Transitive Gzip |
| --- | ---: | ---: | ---: |
| `components/ui/Form.js` | 3 | 8.66 KB | **3.19 KB** |
| `primitives.js` | 15 | 23.34 KB | **7.32 KB** |
| `button.js` | 5 | 14.13 KB | **4.86 KB** |
| `navigation.js` | 9 | 21.73 KB | **6.56 KB** |
| `feedback.js` | 9 | 27.37 KB | **8.23 KB** |
| `layout.js` | 3 | 3.48 KB | **1.14 KB** |
| `agent.js` | 10 | 36.82 KB | **9.93 KB** |
| `data-table.js` | 18 | 49.54 KB | **13.82 KB** |
| `overlays.js` | 20 | 53.60 KB | **14.60 KB** |
| `protocol-core.js` | 17 | 64.04 KB | **17.33 KB** |
| `protocol.js` | 41 | 176.88 KB | **43.97 KB** |
| `mosaic-ui.js` | 62 | 265.19 KB | **64.57 KB** |
| `layout.css` | 1 | 7.47 KB | **2.28 KB** |
| `actions.css` | 1 | 8.76 KB | **2.58 KB** |
| `agent.css` | 1 | 12.09 KB | **3.09 KB** |
| `protocol.css` | 1 | 51.41 KB | **8.41 KB** |
| `styles.css` | 1 | 57.07 KB | **9.19 KB** |

## 2. Architecture & Accessibility Guarantees

- **Zero Runtime CSS-in-JS**: 100% native CSS Cascade Layers (`@layer mosaic.base, mosaic.tokens, mosaic.components`), `0` hardcoded color literals, `0` hardcoded numeric `z-index`, `0` physical directional RTL CSS, `0` `transition: all`.
- **AST Registry & Tokens**: `113` typed AST primitives, `72` semantic light/dark design tokens exported in W3C DTCG (`mosaic.tokens.json`) with Tailwind v4 `@theme` compiler (`mosaic-ui tokens build`).
- **Real-Browser WCAG 2.1 AA Matrix**: `26` component groups × Light/Dark (`52` static surfaces) + `14` Open-Overlay Portals (`66` surfaces total) + RTL Portal inheritance + Tab focus-trap cycling + Mobile `375px` bounds = **0 violations**.

## 3. Closed-Loop MCP Live Browser Verification (`verify_ui_live`)

Live esbuild + Headless Chromium + `axe-core` verification probe (`surface="dark"`, `dir="rtl"`, `viewport=375px`):

- **Status**: `PASS`
- **Violations**: `0`
- **Horizontal Overflow**: `0px`
- **End-to-End Compile + Mount + Axe Time**: **`1943ms`**
