import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import * as vscode from 'vscode';
import { buildLivePreviewPayload, type LivePreviewPayload } from './compiler';

function findWorkspaceRoot(fileUri?: vscode.Uri): string | undefined {
  const folder = fileUri
    ? vscode.workspace.getWorkspaceFolder(fileUri)?.uri.fsPath
    : vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  if (folder && existsSync(resolve(folder, 'src/components/ui/index.ts'))) {
    return folder;
  }
  if (fileUri) {
    let cur = dirname(fileUri.fsPath);
    for (let i = 0; i < 6; i++) {
      if (existsSync(resolve(cur, 'src/components/ui/index.ts'))) return cur;
      const parent = dirname(cur);
      if (parent === cur) break;
      cur = parent;
    }
  }
  return folder;
}

function collectDirtyOverrides(): Map<string, string> {
  const overrides = new Map<string, string>();
  for (const doc of vscode.workspace.textDocuments) {
    if (doc.uri.scheme === 'file' && doc.isDirty) {
      overrides.set(doc.uri.fsPath, doc.getText());
    }
  }
  return overrides;
}

function createNonce(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < 24; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

function buildWebviewHtml(
  webview: vscode.Webview,
  extensionUri: vscode.Uri,
  initialPayload: LivePreviewPayload,
): string {
  const vendorUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, 'media', 'vendor.js'),
  );
  const nonce = createNonce();
  const payloadJson = JSON.stringify(initialPayload).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src ${webview.cspSource} 'nonce-${nonce}' 'unsafe-eval'; img-src https: data:; font-src data: https:;" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Mosaic UI Live Preview</title>
  <style id="mosaic-tokens-css">${initialPayload.tokensCss}</style>
  <style id="mosaic-global-css">${initialPayload.globalCss}</style>
  <style id="mosaic-ui-css">${initialPayload.uiCss}</style>
  <style id="mosaic-wb-css">${initialPayload.workbenchCss}</style>
  <style>
    .mp-toolbar {
      position: sticky;
      top: 0;
      z-index: 40;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 16px;
      background: var(--bg-surface, #fff);
      border-bottom: 1px solid var(--border-hairline, #dce1ea);
    }
    .mp-meta {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .mp-live-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 2px 9px;
      border-radius: 999px;
      background: var(--success-soft, #ecfdf3);
      color: var(--success, #15803d);
      font-size: 12px;
      font-weight: 600;
    }
    .mp-live-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: currentColor;
    }
    .mp-main {
      max-width: 980px;
      margin: 0 auto;
      padding: 18px 16px 40px;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .mp-error {
      padding: 12px 14px;
      border-radius: 8px;
      background: var(--danger-soft, #fef2f2);
      border: 1px solid var(--danger-border, #fecaca);
      color: var(--danger, #b91c1c);
      font-family: var(--font-mono, monospace);
      font-size: 12.5px;
      white-space: pre-wrap;
    }
    .mp-controls {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .mp-select, .mp-btn {
      height: 30px;
      padding: 0 10px;
      border-radius: 7px;
      border: 1px solid var(--border-strong, #bcc5d4);
      background: var(--bg-surface, #fff);
      color: var(--text-primary, #111827);
      font-size: 13px;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div id="mosaic-webview-root"></div>
  <script nonce="${nonce}" src="${vendorUri}"></script>
  <script nonce="${nonce}">
    (function () {
      const initial = ${payloadJson};
      let currentPayload = initial;
      let selectedCatalogId = initial.activeCatalogId;
      let surface = 'light';
      let locale = 'vi';
      let rootInstance = null;
      let runtimeError = null;
      let lastModulesSignature = JSON.stringify(initial.modules);
      let loadedExports = null;

      function normalizePosix(p) {
        const parts = p.replace(/\\\\/g, '/').split('/');
        const out = [];
        for (const part of parts) {
          if (!part || part === '.') continue;
          if (part === '..') out.pop();
          else out.push(part);
        }
        return out.join('/');
      }

      function dirnamePosix(p) {
        const idx = p.lastIndexOf('/');
        return idx === -1 ? '' : p.slice(0, idx);
      }

      function evaluateWorkspaceModules(modulesMap) {
        const vendor = window.__MOSAIC_VENDOR__;
        const moduleCache = new Map();

        function resolveRelative(fromId, spec) {
          const base = normalizePosix((dirnamePosix(fromId) ? dirnamePosix(fromId) + '/' : '') + spec);
          const candidates = [
            base,
            base + '.tsx',
            base + '.ts',
            base + '/index.tsx',
            base + '/index.ts',
          ];
          for (const c of candidates) {
            if (Object.prototype.hasOwnProperty.call(modulesMap, c)) return c;
          }
          throw new Error('Cannot resolve "' + spec + '" from "' + fromId + '"');
        }

        function runModule(id) {
          if (moduleCache.has(id)) return moduleCache.get(id).exports;
          const code = modulesMap[id];
          if (typeof code !== 'string') {
            throw new Error('Missing transpiled module: ' + id);
          }
          const mod = { exports: {} };
          moduleCache.set(id, mod);

          function localRequire(req) {
            if (Object.prototype.hasOwnProperty.call(vendor, req)) {
              return vendor[req];
            }
            if (req.startsWith('.')) {
              return runModule(resolveRelative(id, req));
            }
            throw new Error('External dependency "' + req + '" is unavailable in zero-server preview (' + id + ')');
          }

          const fn = new Function('require', 'module', 'exports', code);
          fn(localRequire, mod, mod.exports);
          return mod.exports;
        }

        const uiPkg = runModule('src/components/ui/index.ts');
        const catalogPkg = runModule('src/workbench/catalog.tsx');
        const guidesPkg = runModule('src/workbench/guides.ts');
        return { uiPkg, catalogPkg, guidesPkg };
      }

      function PreviewErrorBoundary(props) {
        const React = window.__MOSAIC_VENDOR__.react;
        return class extends React.Component {
          constructor(p) {
            super(p);
            this.state = { error: null };
          }
          static getDerivedStateFromError(error) {
            return { error };
          }
          componentDidUpdate(prevProps) {
            if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
              this.setState({ error: null });
            }
          }
          render() {
            if (this.state.error) {
              return React.createElement('div', { className: 'mp-error' }, String(this.state.error.message || this.state.error));
            }
            return this.props.children;
          }
        };
      }

      function StageHost({ spec, theme, tick, Boundary }) {
        const React = window.__MOSAIC_VENDOR__.react;
        const playground = spec.renderPlayground();
        return React.createElement(
          Boundary,
          { resetKey: tick + ':' + spec.id },
          React.createElement(
            'section',
            { className: 'wb-stage-wrap' },
            React.createElement(
              'div',
              { className: 'wb-stage-canvas', 'data-surface': theme },
              React.createElement('div', { className: 'wb-stage-canvas__inner' }, playground.stage)
            ),
            playground.controls &&
              React.createElement('div', { className: 'wb-controls-strip' }, playground.controls)
          )
        );
      }

      function PreviewApp() {
        const React = window.__MOSAIC_VENDOR__.react;
        const [catalogId, setCatalogId] = React.useState(selectedCatalogId);
        const [theme, setTheme] = React.useState(surface);
        const [lang, setLang] = React.useState(locale);
        const [tick, setTick] = React.useState(0);

        React.useEffect(() => {
          window.__MOSAIC_REFRESH__ = (nextId) => {
            if (nextId) setCatalogId(nextId);
            setTick((n) => n + 1);
          };
        }, []);

        const { uiPkg, catalogPkg, guidesPkg } = loadedExports;
        const catalog = catalogPkg.COMPONENT_CATALOG || [];
        const guides = guidesPkg.COMPONENT_GUIDES || {};
        const activeSpec = catalog.find((c) => c.id === catalogId) || catalog[0];
        const activeGuide = activeSpec ? guides[activeSpec.id] : null;

        const { TooltipProvider, ToastProvider, ConfirmProvider } = uiPkg;
        const Boundary = React.useMemo(() => PreviewErrorBoundary(), []);

        return React.createElement(
          TooltipProvider,
          null,
          React.createElement(
            ToastProvider,
            null,
            React.createElement(
              ConfirmProvider,
              null,
              React.createElement(
                'div',
                { style: { minHeight: '100vh', background: 'var(--bg-page)', color: 'var(--text-primary)' } },
                React.createElement(
                  'header',
                  { className: 'mp-toolbar' },
                  React.createElement(
                    'div',
                    { className: 'mp-meta' },
                    React.createElement('strong', null, '@mosaic/ui Live'),
                    React.createElement(
                      'span',
                      { className: 'mp-live-pill' },
                      React.createElement('span', { className: 'mp-live-dot' }),
                      'Zero-Server Live'
                    ),
                    React.createElement(
                      'code',
                      { style: { fontSize: '12px', color: 'var(--text-muted)' } },
                      currentPayload.activeFile
                    )
                  ),
                  React.createElement(
                    'div',
                    { className: 'mp-controls' },
                    React.createElement(
                      'select',
                      {
                        className: 'mp-select',
                        'aria-label': 'Component preview',
                        value: activeSpec ? activeSpec.id : '',
                        onChange: (e) => {
                          selectedCatalogId = e.target.value;
                          setCatalogId(selectedCatalogId);
                        },
                      },
                      catalog.map((item) =>
                        React.createElement('option', { key: item.id, value: item.id }, item.name)
                      )
                    ),
                    React.createElement(
                      'button',
                      {
                        type: 'button',
                        className: 'mp-btn',
                        onClick: () => {
                          surface = theme === 'light' ? 'dark' : 'light';
                          setTheme(surface);
                        },
                      },
                      theme === 'light' ? 'Surface: Light' : 'Surface: Dark'
                    ),
                    React.createElement(
                      'button',
                      {
                        type: 'button',
                        className: 'mp-btn',
                        onClick: () => {
                          locale = lang === 'vi' ? 'en' : 'vi';
                          setLang(locale);
                        },
                      },
                      lang.toUpperCase()
                    )
                  )
                ),
                React.createElement(
                  'main',
                  { className: 'mp-main' },
                  (currentPayload.compileError || runtimeError) &&
                    React.createElement(
                      'div',
                      { className: 'mp-error' },
                      currentPayload.compileError || runtimeError
                    ),
                  activeSpec &&
                    React.createElement(StageHost, {
                      key: activeSpec.id,
                      spec: activeSpec,
                      theme,
                      tick,
                      Boundary,
                    }),
                  activeGuide &&
                    React.createElement(
                      'section',
                      { className: 'wb-section' },
                      React.createElement('h2', { className: 'wb-section__title' }, lang === 'vi' ? 'Hướng dẫn sử dụng' : 'Usage guide'),
                      React.createElement(
                        'div',
                        { className: 'wb-guide-grid' },
                        React.createElement(
                          'div',
                          { className: 'wb-guide-item' },
                          React.createElement('span', { className: 'wb-guide-item__label' }, lang === 'vi' ? 'Khi nào dùng' : 'When to use'),
                          React.createElement('p', { className: 'wb-guide-item__text' }, activeGuide[lang].whenToUse)
                        ),
                        React.createElement(
                          'div',
                          { className: 'wb-guide-item' },
                          React.createElement('span', { className: 'wb-guide-item__label' }, lang === 'vi' ? 'Tránh dùng khi' : 'Avoid when'),
                          React.createElement('p', { className: 'wb-guide-item__text' }, activeGuide[lang].whenNotToUse)
                        ),
                        React.createElement(
                          'div',
                          { className: 'wb-guide-item' },
                          React.createElement('span', { className: 'wb-guide-item__label' }, lang === 'vi' ? 'Bàn phím & Trợ năng' : 'Keyboard & A11y'),
                          React.createElement('p', { className: 'wb-guide-item__text' }, activeGuide[lang].a11y)
                        )
                      )
                    )
                )
              )
            )
          )
        );
      }

      function showFatalBanner(message) {
        const container = document.getElementById('mosaic-webview-root');
        if (!container) return;
        const box = document.createElement('div');
        box.className = 'mp-main';
        const pre = document.createElement('div');
        pre.className = 'mp-error';
        pre.textContent = String(message || 'Unknown preview error');
        box.appendChild(pre);
        container.replaceChildren(box);
      }

      window.addEventListener('error', function (ev) {
        if (!rootInstance) {
          showFatalBanner(ev.message || 'Uncaught script error inside Mosaic UI Preview');
        }
      });

      function applyPayload(payload, switchActive) {
        currentPayload = payload;
        document.getElementById('mosaic-tokens-css').textContent = payload.tokensCss;
        document.getElementById('mosaic-global-css').textContent = payload.globalCss;
        document.getElementById('mosaic-ui-css').textContent = payload.uiCss;
        document.getElementById('mosaic-wb-css').textContent = payload.workbenchCss;

        if (!window.__MOSAIC_VENDOR__) {
          showFatalBanner('Failed to load vendor bundle (media/vendor.js).');
          return;
        }

        const nextSig = JSON.stringify(payload.modules);
        if (!loadedExports || nextSig !== lastModulesSignature) {
          try {
            loadedExports = evaluateWorkspaceModules(payload.modules);
            lastModulesSignature = nextSig;
            runtimeError = null;
          } catch (err) {
            runtimeError = err instanceof Error ? (err.stack || err.message) : String(err);
          }
        }

        if (switchActive && payload.activeCatalogId) {
          selectedCatalogId = payload.activeCatalogId;
        }

        if (!loadedExports) {
          showFatalBanner(payload.compileError || runtimeError || 'Unable to compile preview modules.');
          return;
        }

        if (!rootInstance) {
          const container = document.getElementById('mosaic-webview-root');
          rootInstance = window.__MOSAIC_VENDOR__['react-dom/client'].createRoot(container);
          rootInstance.render(window.__MOSAIC_VENDOR__.react.createElement(PreviewApp));
        } else if (window.__MOSAIC_REFRESH__) {
          window.__MOSAIC_REFRESH__(switchActive ? payload.activeCatalogId : undefined);
        }
      }

      window.addEventListener('message', function (event) {
        const msg = event.data;
        if (msg && msg.type === 'live-update') {
          applyPayload(msg.payload, Boolean(msg.switchActive));
        }
      });

      applyPayload(initial, true);
    })();
  </script>
</body>
</html>`;
}

export function activate(context: vscode.ExtensionContext): void {
  let panel: vscode.WebviewPanel | undefined;
  let lastCatalogId = 'button';
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;

  const pushUpdate = (fileUri?: vscode.Uri, switchActive = false) => {
    if (!panel) return;
    const root = findWorkspaceRoot(fileUri ?? vscode.window.activeTextEditor?.document.uri);
    if (!root) return;

    const activePath = (fileUri ?? vscode.window.activeTextEditor?.document.uri)?.fsPath;
    const payload = buildLivePreviewPayload(root, activePath, collectDirtyOverrides(), lastCatalogId);
    lastCatalogId = payload.activeCatalogId;
    panel.webview.postMessage({ type: 'live-update', payload, switchActive });
  };

  const openCmd = vscode.commands.registerCommand('mosaicUi.openPreview', (uriArg?: vscode.Uri) => {
    const activeUri = uriArg ?? vscode.window.activeTextEditor?.document.uri;
    const root = findWorkspaceRoot(activeUri);
    if (!root) {
      vscode.window.showErrorMessage('Could not find @mosaic/ui workspace (src/components/ui/index.ts).');
      return;
    }

    const initialPayload = buildLivePreviewPayload(
      root,
      activeUri?.fsPath,
      collectDirtyOverrides(),
      lastCatalogId,
    );
    lastCatalogId = initialPayload.activeCatalogId;

    if (panel) {
      panel.reveal(vscode.ViewColumn.Beside, true);
      panel.webview.postMessage({ type: 'live-update', payload: initialPayload, switchActive: true });
      return;
    }

    panel = vscode.window.createWebviewPanel(
      'mosaicUiPreview',
      'Mosaic UI Live Preview',
      vscode.ViewColumn.Beside,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')],
      },
    );

    panel.webview.html = buildWebviewHtml(panel.webview, context.extensionUri, initialPayload);
    panel.onDidDispose(() => {
      panel = undefined;
    });
  });

  const onChangeDoc = vscode.workspace.onDidChangeTextDocument((e) => {
    if (!panel || e.document.uri.scheme !== 'file') return;
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => pushUpdate(e.document.uri, false), 180);
  });

  const onSaveDoc = vscode.workspace.onDidSaveTextDocument((doc) => {
    if (!panel || doc.uri.scheme !== 'file') return;
    if (debounceTimer) clearTimeout(debounceTimer);
    pushUpdate(doc.uri, false);
  });

  const onActiveEditor = vscode.window.onDidChangeActiveTextEditor((editor) => {
    if (!panel || !editor || editor.document.uri.scheme !== 'file') return;
    pushUpdate(editor.document.uri, true);
  });

  context.subscriptions.push(openCmd, onChangeDoc, onSaveDoc, onActiveEditor);
}

export function deactivate(): void {}
