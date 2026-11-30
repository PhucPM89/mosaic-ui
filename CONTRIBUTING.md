# Contributing to `mosaic-ui-react`

Thank you for helping improve `mosaic-ui-react`. Please read `AGENTS.md` before modifying primitives or CSS.

## Local Workflow

```bash
npm install
npm run dev        # Open bilingual workbench at http://localhost:5173/
npm run typecheck  # TypeScript strict check (app + library)
npm test           # Vitest unit + DOM + axe-core checks
npm run build:lib  # Build ESM bundles, subpaths, CSS layers, and .d.ts declarations
npm run verify:size
```

## Pull Request Checklist

1. Keep tokens in `src/styles/tokens.css` (`@layer mosaic.tokens`) and component styles in `src/components/ui/ui.css` (`@layer mosaic.components`). Never introduce `transition: all` or hardcoded hex colors in component styles.
2. When adding or modifying a component export in `src/components/ui/index.ts`, also add/update its bilingual entry in `src/workbench/guides.ts`, its live playground in `src/workbench/catalog.tsx`, and run `npm run generate:agent-docs` so `mosaic.registry.json` and `llms.txt` stay synchronized.
3. Add Vitest + `axe-core` coverage in `src/components/ui/__tests__/primitives.test.tsx`.
