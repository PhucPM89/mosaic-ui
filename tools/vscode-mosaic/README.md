# Mosaic UI Live Preview v1.5 (Universal Zero-Server VS Code Extension)

Preview React components directly inside a VS Code / Antigravity / Cursor Webview panel beside your code — **without running `npm run dev` or opening any HTTP port**. Works both inside `mosaic-ui-react` AND in **any consumer repository** that copied components via `npx mosaic-ui add`.

## 3 Automatic Preview Modes

1. **Colocated Story (`*.preview.tsx`)**: If you open `Foo.preview.tsx` (or `Foo.tsx` has a sibling `Foo.preview.tsx` like `AgentUI.preview.tsx`), the extension compiles only its transitive relative import graph and mounts `export default`.
2. **Universal Standalone + Auto-Knobs**: In any consumer repo (with zero `src/workbench/`!) or any brand-new component file, the extension extracts exported components and prop types (`union` -> `<select>`, `boolean` -> checkbox, `string`/`number` -> input + editable `children`) and renders interactive prop knobs automatically.
3. **Catalog Playground**: Inside `mosaic-ui-react`, pairs interactive multi-variant playgrounds with bilingual (`VI | EN`) usage guides, plus a 1-click toggle to switch to **Auto-Knobs** mode.

## Install from VSIX

```sh
code --install-extension tools/vscode-mosaic/mosaic-ui-preview-1.5.0.vsix
```

Or inside VS Code / Antigravity: Extensions -> `...` -> `Install from VSIX...` -> select `tools/vscode-mosaic/mosaic-ui-preview-1.5.0.vsix`, then click the **eye icon** (`$(eye)`) at the top-right of any `.tsx` or `.css` file (or press `Ctrl+Shift+M` / `Cmd+Shift+M`).
