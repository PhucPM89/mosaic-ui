# @mosaic/ui v7.0.0 — Empirical Benchmarks & Verification Proof

> Auto-generated directly from `dist-lib/` transitive ESM graphs and live Headless Chromium verification (`scripts/generate-benchmarks.mjs`).

## 1. Transitive Bundle Footprint (`preserveModules: true`)

Every gzip figure below measures the **full transitive local dependency graph** (entrypoint + every imported module), not just thin barrel re-exports:

| Artifact / Subpath | Reachable Modules | Raw Size | Transitive Gzip |
| --- | ---: | ---: | ---: |
| `components/ui/Form.js` | 3 | 8.66 KB | **3.19 KB** |
| `primitives.js` | 15 | 23.34 KB | **7.32 KB** |
| `button.js` | 10 | 24.16 KB | **7.70 KB** |
| `navigation.js` | 9 | 21.73 KB | **6.56 KB** |
| `feedback.js` | 13 | 37.24 KB | **10.96 KB** |
| `layout.js` | 3 | 3.48 KB | **1.14 KB** |
| `agent.js` | 14 | 51.45 KB | **13.79 KB** |
| `data-table.js` | 19 | 56.10 KB | **15.35 KB** |
| `overlays.js` | 20 | 54.53 KB | **14.88 KB** |
| `protocol-core.js` | 19 | 64.69 KB | **17.91 KB** |
| `protocol.js` | 38 | 166.79 KB | **41.77 KB** |
| `mosaic-ui.js` | 57 | 250.44 KB | **61.18 KB** |
| `layout.css` | 1 | 7.47 KB | **2.28 KB** |
| `actions.css` | 1 | 8.76 KB | **2.58 KB** |
| `agent.css` | 1 | 12.09 KB | **3.09 KB** |
| `protocol.css` | 1 | 51.41 KB | **8.41 KB** |
| `styles.css` | 1 | 57.07 KB | **9.19 KB** |

## 2. Architecture & Accessibility Guarantees

- **Zero Runtime CSS-in-JS**: 100% native CSS Cascade Layers (`@layer mosaic.base, mosaic.tokens, mosaic.components`), `0` hardcoded color literals, `0` hardcoded numeric `z-index`, `0` physical directional RTL CSS, `0` `transition: all`.
- **AST Registry & Tokens**: `112` typed AST primitives, `72` semantic light/dark design tokens exported in W3C DTCG (`mosaic.tokens.json`) with Tailwind v4 `@theme` compiler (`mosaic-ui tokens build`).
- **Real-Browser WCAG 2.1 AA Matrix**: `26` component groups × Light/Dark (`52` static surfaces) + `14` Open-Overlay Portals (`66` surfaces total) + RTL Portal inheritance + Tab focus-trap cycling + Mobile `375px` bounds = **0 violations**.

## 3. Closed-Loop MCP Live Browser Verification (`verify_ui_live`)

Live esbuild + Headless Chromium + `axe-core` verification probe (`surface="dark"`, `dir="rtl"`, `viewport=375px`):

- **Status**: `PASS`
- **Violations**: `0`
- **Horizontal Overflow**: `0px`
- **End-to-End Compile + Mount + Axe Time**: **`1847ms`**
