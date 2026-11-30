# @mosaic/ui v8.0.0 — Empirical Benchmarks & Verification Proof

> Auto-generated directly from `dist-lib/` transitive ESM graphs and live Headless Chromium verification (`scripts/generate-benchmarks.mjs`).

## 1. Transitive Bundle Footprint (`preserveModules: true`)

Every gzip figure below measures the **full transitive local dependency graph** (entrypoint + every imported module), not just thin barrel re-exports:

| Artifact / Subpath | Reachable Modules | Raw Size | Transitive Gzip |
| --- | ---: | ---: | ---: |
| `components/ui/Form.js` | 3 | 8.66 KB | **3.19 KB** |
| `primitives.js` | 15 | 23.67 KB | **7.42 KB** |
| `button.js` | 6 | 14.40 KB | **4.96 KB** |
| `navigation.js` | 9 | 21.73 KB | **6.56 KB** |
| `feedback.js` | 10 | 24.19 KB | **7.38 KB** |
| `layout.js` | 3 | 3.48 KB | **1.14 KB** |
| `agent.js` | 10 | 33.29 KB | **9.08 KB** |
| `data-table.js` | 18 | 46.18 KB | **13.09 KB** |
| `overlays.js` | 20 | 50.30 KB | **13.77 KB** |
| `protocol-core.js` | 20 | 66.08 KB | **17.81 KB** |
| `protocol.js` | 44 | 180.28 KB | **44.86 KB** |
| `mosaic-ui.js` | 67 | 277.56 KB | **67.89 KB** |
| `layout.css` | 1 | 7.63 KB | **2.30 KB** |
| `actions.css` | 1 | 8.93 KB | **2.60 KB** |
| `agent.css` | 1 | 29.22 KB | **5.78 KB** |
| `protocol.css` | 1 | 51.57 KB | **8.43 KB** |
| `styles.css` | 1 | 57.24 KB | **9.21 KB** |

## 2. Architecture & Accessibility Guarantees

- **Zero Runtime CSS-in-JS**: 100% native CSS Cascade Layers (`@layer mosaic.base, mosaic.tokens, mosaic.components`), `0` hardcoded color literals, `0` hardcoded numeric `z-index`, `0` physical directional RTL CSS, `0` `transition: all`.
- **AST Registry & Tokens**: `116` typed AST primitives, `72` semantic light/dark design tokens exported in W3C DTCG (`mosaic.tokens.json`) with Tailwind v4 `@theme` compiler (`mosaic-ui tokens build`).
- **Real-Browser WCAG 2.1 AA Matrix**: `26` component groups × Light/Dark (`52` static surfaces) + `14` Open-Overlay Portals (`66` surfaces total) + RTL Portal inheritance + Tab focus-trap cycling + Mobile `375px` bounds = **0 violations**.

## 3. Closed-Loop MCP Live Browser Verification (`verify_ui_live`)

Live esbuild + Headless Chromium + `axe-core` verification probe (`surface="dark"`, `dir="rtl"`, `viewport=375px`):

- **Status**: `PASS`
- **Violations**: `0`
- **Horizontal Overflow**: `0px`
- **End-to-End Compile + Mount + Axe Time**: **`1861ms`**
