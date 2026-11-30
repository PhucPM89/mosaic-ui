# mosaic-ui-react v9.0.0 — Empirical Benchmarks & Verification Proof

> Auto-generated directly from `dist-lib/` transitive ESM graphs and live Headless Chromium verification (`scripts/generate-benchmarks.mjs`).

## 1. Transitive Bundle Footprint (`preserveModules: true`)

Every gzip figure below measures the **full transitive local dependency graph** (entrypoint + every imported module), not just thin barrel re-exports:

| Artifact / Subpath | Reachable Modules | Raw Size | Transitive Gzip |
| --- | ---: | ---: | ---: |
| `components/ui/Form.js` | 3 | 9.87 KB | **3.54 KB** |
| `primitives.js` | 15 | 24.40 KB | **7.58 KB** |
| `button.js` | 6 | 15.85 KB | **5.33 KB** |
| `navigation.js` | 9 | 23.17 KB | **6.95 KB** |
| `feedback.js` | 10 | 26.49 KB | **7.99 KB** |
| `layout.js` | 3 | 4.13 KB | **1.33 KB** |
| `agent.js` | 10 | 36.49 KB | **9.95 KB** |
| `data-table.js` | 18 | 49.17 KB | **13.81 KB** |
| `overlays.js` | 20 | 54.72 KB | **14.80 KB** |
| `protocol-engine.js` | 10 | 66.12 KB | **15.65 KB** |
| `protocol-core.js` | 21 | 96.74 KB | **25.45 KB** |
| `protocol-host.js` | 21 | 96.78 KB | **25.29 KB** |
| `protocol.js` | 48 | 235.43 KB | **58.06 KB** |
| `mosaic-ui.js` | 71 | 336.60 KB | **82.47 KB** |
| `layout.css` | 1 | 8.68 KB | **2.68 KB** |
| `actions.css` | 1 | 9.97 KB | **2.96 KB** |
| `agent.css` | 1 | 30.27 KB | **6.11 KB** |
| `protocol.css` | 1 | 52.61 KB | **8.75 KB** |
| `styles.css` | 1 | 58.28 KB | **9.53 KB** |

## 2. Architecture & Accessibility Guarantees

- **Zero Runtime CSS-in-JS**: 100% native CSS Cascade Layers (`@layer mosaic.base, mosaic.tokens, mosaic.components`), `@media (forced-colors: active)` Windows High Contrast support, `0` hardcoded color literals, `0` hardcoded numeric `z-index`, `0` physical directional RTL CSS, `0` `transition: all`.
- **AST Registry & Tokens**: `135` typed AST primitives, `72` semantic light/dark design tokens exported in W3C DTCG (`mosaic.tokens.json`) with Tailwind v4 `@theme` compiler (`mosaic-ui tokens build`).
- **3-Tier Generative UI Protocol**: Zero-React `mosaic-ui-react/protocol/engine` (streaming JSON repair, atomic 6-op RFC-6902, compact LLM schema compiler, A2UI/AG-UI adapters), `mosaic-ui-react/protocol/core` renderer, and `mosaic-ui-react/protocol/host` (full SEP-1865 MCP Apps lifecycle, CSS token bridge, bidirectional `tools/call`, verified inside a real `<iframe sandbox="allow-scripts">` via `npm run verify:iframe`).
- **Real-Browser WCAG 2.1 AA Matrix**: `28` component groups × Light/Dark (`56` static surfaces) + `14` Open-Overlay Portals (`70` surfaces total) + RTL Portal inheritance + Tab focus-trap cycling + Mobile `375px` bounds = **0 violations**.

## 3. Closed-Loop MCP Live Browser Verification (`verify_ui_live`)

Live esbuild + Headless Chromium + `axe-core` verification probe (`surface="dark"`, `dir="rtl"`, `viewport=375px`):

- **Status**: `PASS`
- **Violations**: `0`
- **Horizontal Overflow**: `0px`
- **End-to-End Compile + Mount + Axe Time**: **`1645ms`**
