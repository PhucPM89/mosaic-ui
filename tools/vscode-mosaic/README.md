# Mosaic UI Live Preview (Zero-Server VS Code Extension)

Preview `@mosaic/ui` components directly inside a VS Code / Antigravity Webview panel next to your editor without running `npm run dev` or any HTTP server.

## Features

- **Zero-Server Live Compilation**: Uses in-memory Sucrase TypeScript/JSX transformation + Webview `postMessage`. No dev port opened.
- **Edit-as-you-type**: Edits to `src/components/ui/*.tsx`, `src/styles/tokens.css`, or `src/components/ui/ui.css` update the preview automatically (~180ms debounce). CSS edits inject styles without losing live component state.
- **Auto-matching & Bilingual Guide**: Clicking `Button.tsx` selects `button`; `DatePicker.tsx` selects `date-picker`, complete with Light/Dark surface toggle and **EN / VI** usage guides.

## Install from VSIX

```sh
code --install-extension tools/vscode-mosaic/mosaic-ui-preview-1.0.0.vsix
```

Or inside VS Code / Cursor / Antigravity: `Extensions` -> `...` -> `Install from VSIX...` -> select `tools/vscode-mosaic/mosaic-ui-preview-1.0.0.vsix`, then click the **eye icon** (`$(eye)`) at the top-right of any `.tsx`, `ui.css`, or `tokens.css` file (or press `Ctrl+Shift+M` / `Cmd+Shift+M`).
