# @mosaic/ui v6.2.0 — Empirical Benchmarks & Verification Proof

> Auto-generated directly from `dist-lib/` transitive ESM graphs and live Headless Chromium verification (`scripts/generate-benchmarks.mjs`).

## 1. Transitive Bundle Footprint (`preserveModules: true`)

Every gzip figure below measures the **full transitive local dependency graph** (entrypoint + every imported module), not just thin barrel re-exports:

| Artifact / Subpath | Reachable Modules | Raw Size | Transitive Gzip |
| --- | ---: | ---: | ---: |
| `components/ui/Form.js` | 3 | 8.66 KB | **3.19 KB** |
| `primitives.js` | 15 | 22.89 KB | **7.18 KB** |
| `button.js` | 10 | 23.75 KB | **7.55 KB** |
| `navigation.js` | 8 | 19.37 KB | **5.76 KB** |
| `feedback.js` | 13 | 36.82 KB | **10.83 KB** |
| `layout.js` | 3 | 3.48 KB | **1.14 KB** |
| `agent.js` | 14 | 51.04 KB | **13.65 KB** |
| `data-table.js` | 19 | 55.41 KB | **15.19 KB** |
| `overlays.js` | 20 | 53.98 KB | **14.67 KB** |
| `protocol.js` | 30 | 116.49 KB | **30.08 KB** |
| `mosaic-ui.js` | 53 | 226.44 KB | **55.20 KB** |
| `actions.css` | 1 | 8.76 KB | **2.58 KB** |
| `agent.css` | 1 | 12.06 KB | **3.09 KB** |
| `styles.css` | 1 | 57.05 KB | **9.19 KB** |

## 2. Architecture & Accessibility Guarantees

- **Zero Runtime CSS-in-JS**: 100% native CSS Cascade Layers (`@layer mosaic.base, mosaic.tokens, mosaic.components`), `0` hardcoded color literals, `0` hardcoded numeric `z-index`, `0` physical directional RTL CSS, `0` `transition: all`.
- **AST Registry & Tokens**: `103` typed AST primitives, `72` semantic light/dark design tokens exported in W3C DTCG (`mosaic.tokens.json`) with Tailwind v4 `@theme` compiler (`mosaic-ui tokens build`).
- **Real-Browser WCAG 2.1 AA Matrix**: `26` component groups × Light/Dark (`52` static surfaces) + `14` Open-Overlay Portals (`66` surfaces total) + RTL Portal inheritance + Tab focus-trap cycling + Mobile `375px` bounds = **0 violations**.

## 3. Closed-Loop MCP Live Browser Verification (`verify_ui_live`)

Live esbuild + Headless Chromium + `axe-core` verification probe (`surface="dark"`, `dir="rtl"`, `viewport=375px`):

- **Status**: `PASS`
- **Violations**: `0`
- **Horizontal Overflow**: `0px`
- **End-to-End Compile + Mount + Axe Time**: **`2165ms`**
