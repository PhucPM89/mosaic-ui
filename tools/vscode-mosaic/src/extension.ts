import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import * as vscode from 'vscode';
import {
  buildLivePreviewPayload,
  type LivePreviewPayload,
  type PreviewMode,
} from './compiler';

function findWorkspaceRoot(fileUri?: vscode.Uri): string | undefined {
  const folder = fileUri
    ? vscode.workspace.getWorkspaceFolder(fileUri)?.uri.fsPath
    : vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  if (folder) return folder;

  if (fileUri) {
    let cur = dirname(fileUri.fsPath);
    for (let i = 0; i < 6; i++) {
      if (
        existsSync(resolve(cur, 'package.json')) ||
        existsSync(resolve(cur, 'src/components/ui/ui.css'))
      ) {
        return cur;
      }
      const parent = dirname(cur);
      if (parent === cur) break;
      cur = parent;
    }
    return dirname(fileUri.fsPath);
  }
  return undefined;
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
  return randomBytes(18).toString('base64url');
}

function escapeStyleTag(css: string): string {
  return css.replace(/<\/style/gi, '<\\/style');
}

export function buildWebviewHtml(
  webview: { cspSource: string; asWebviewUri: (uri: vscode.Uri) => vscode.Uri },
  extensionUri: vscode.Uri,
  initialPayload: LivePreviewPayload,
): string {
  const vendorUri = webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, 'media', 'vendor.js'),
  );
  const nonce = createNonce();
  const payloadJson = JSON.stringify(initialPayload)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src ${webview.cspSource} 'nonce-${nonce}' blob:; img-src https: data:; font-src data: https:;" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Mosaic UI Live Preview</title>
  <style id="mosaic-tokens-css">${escapeStyleTag(initialPayload.tokensCss)}</style>
  <style id="mosaic-global-css">${escapeStyleTag(initialPayload.globalCss)}</style>
  <style id="mosaic-ui-css">${escapeStyleTag(initialPayload.uiCss)}</style>
  <style id="mosaic-wb-css">${escapeStyleTag(initialPayload.workbenchCss)}</style>
  <style>
    @layer mosaic.base {
      body {
        margin: 0;
        padding: 0;
        font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
        background: var(--bg-page, #f5f6f8);
        color: var(--text-primary, #111827);
      }
    }
    body.vscode-dark,
    body.vscode-light {
      padding: 0 !important;
    }
    body.vscode-dark code:not(.ui-agent-md code),
    body.vscode-light code:not(.ui-agent-md code) {
      background: transparent;
      color: inherit;
    }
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
    .mp-select, .mp-btn, .mp-input {
      height: 30px;
      padding: 0 10px;
      border-radius: 7px;
      border: 1px solid var(--border-strong, #bcc5d4);
      background: var(--bg-surface, #fff);
      color: var(--text-primary, #111827);
      font-size: 13px;
    }
    .mp-select, .mp-btn { cursor: pointer; }
    .mp-canvas {
      border: 1px solid var(--border-hairline, #dce1ea);
      border-radius: 12px;
      background: var(--bg-surface, #fff);
      color: var(--text-primary, #111827);
      padding: 28px 24px;
      min-height: 160px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 14px;
    }
    .mp-knobs {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: 12px;
      padding: 16px;
      border-radius: 10px;
      border: 1px solid var(--border-hairline, #dce1ea);
      background: var(--bg-surface, #fff);
    }
    .mp-knob-field {
      display: flex;
      flex-direction: column;
      gap: 5px;
      font-size: 12.5px;
    }
    .mp-knob-field label {
      font-weight: 600;
      color: var(--text-muted, #4b5563);
    }
    .mp-knob-check {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      font-weight: 500;
      padding-top: 18px;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div id="mosaic-webview-root"></div>
  <script nonce="${nonce}" src="${vendorUri}"></script>
  <script nonce="${nonce}">
    (function () {
      const vscodeApi = typeof acquireVsCodeApi === 'function' ? acquireVsCodeApi() : null;
      window.__MOSAIC_VSCODE_API__ = vscodeApi;
      const initial = ${payloadJson};
      let currentPayload = initial;
      let selectedCatalogId = initial.activeCatalogId;
      let surface = 'light';
      let locale = 'vi';
      let rootInstance = null;
      let runtimeError = null;
      let lastModulesSignature = '';
      let loadedRuntime = null;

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

      let evalGeneration = 0;

      function loadFactoriesViaBlob(modulesMap) {
        return new Promise(function (resolvePromise, rejectPromise) {
          const entries = Object.keys(modulesMap).map(function (id) {
            return JSON.stringify(id) + ': function(require, module, exports) {\\n' + modulesMap[id] + '\\n}';
          });
          const bundleSource =
            'window.__MOSAIC_MOD_FACTORIES__ = {\\n' + entries.join(',\\n') + '\\n};\\n';
          const blob = new Blob([bundleSource], { type: 'application/javascript' });
          const blobUrl = URL.createObjectURL(blob);
          const script = document.createElement('script');
          script.src = blobUrl;
          script.onload = function () {
            URL.revokeObjectURL(blobUrl);
            script.remove();
            resolvePromise(window.__MOSAIC_MOD_FACTORIES__ || {});
          };
          script.onerror = function () {
            URL.revokeObjectURL(blobUrl);
            script.remove();
            rejectPromise(new Error('Failed to evaluate transpiled module bundle via Blob URL.'));
          };
          document.head.appendChild(script);
        });
      }

      async function evaluateRuntime(payload) {
        const modulesMap = payload.modules;
        const factories = await loadFactoriesViaBlob(modulesMap);
        const vendor = window.__MOSAIC_VENDOR__;
        const moduleCache = new Map();

        function resolveRelative(fromId, spec) {
          const base = normalizePosix((dirnamePosix(fromId) ? dirnamePosix(fromId) + '/' : '') + spec);
          const candidates = [
            base,
            base + '.js',
            base + '.tsx',
            base + '.ts',
            base + '/index.tsx',
            base + '/index.ts',
          ];
          for (const c of candidates) {
            if (Object.prototype.hasOwnProperty.call(factories, c)) return c;
          }
          throw new Error('Cannot resolve "' + spec + '" from "' + fromId + '"');
        }

        function runModule(id) {
          if (moduleCache.has(id)) return moduleCache.get(id).exports;
          const factory = factories[id];
          if (typeof factory !== 'function') {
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
            if (Object.prototype.hasOwnProperty.call(factories, req)) {
              return runModule(req);
            }
            throw new Error('External dependency "' + req + '" is unavailable in zero-server preview (' + id + ')');
          }

          factory(localRequire, mod, mod.exports);
          return mod.exports;
        }

        const safeTry = (id) => {
          if (!Object.prototype.hasOwnProperty.call(factories, id)) return null;
          try { return runModule(id); } catch { return null; }
        };

        const entryExports = Object.prototype.hasOwnProperty.call(factories, payload.entryModule)
          ? runModule(payload.entryModule)
          : {};
        const npmRootMod = safeTry('mosaic-ui-react');
        const overlayMod = safeTry('src/components/ui/Overlay.tsx') || npmRootMod;
        const feedbackMod = safeTry('src/components/ui/Feedback.tsx') || npmRootMod;
        const confirmMod = safeTry('src/components/ui/ConfirmDialog.tsx') || npmRootMod;
        const i18nMod = safeTry('src/components/ui/core/i18n.tsx') || npmRootMod;
        const guidesMod = payload.mode === 'catalog' ? safeTry('src/workbench/guides.ts') : null;

        return {
          entryExports,
          TooltipProvider: overlayMod && overlayMod.TooltipProvider,
          ToastProvider: feedbackMod && feedbackMod.ToastProvider,
          ConfirmProvider: confirmMod && confirmMod.ConfirmProvider,
          MosaicI18nProvider: i18nMod && i18nMod.MosaicI18nProvider,
          guides: (guidesMod && guidesMod.COMPONENT_GUIDES) || {},
        };
      }

      function PreviewErrorBoundary() {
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

      function CatalogStageHost({ spec, theme, tick, Boundary }) {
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

      function StandaloneKnobHost({ entryExports, metas, theme, tick, Boundary }) {
        const React = window.__MOSAIC_VENDOR__.react;
        const Lucide = window.__MOSAIC_VENDOR__['lucide-react'];
        const fixtures = window.__MOSAIC_FIXTURES__;
        const [compName, setCompName] = React.useState(metas[0] ? metas[0].name : '');
        const activeMeta = metas.find((m) => m.name === compName) || metas[0];

        const buildDefaults = React.useCallback((meta) => {
          const init = {};
          if (!meta) return init;
          const preset = fixtures && fixtures.COMPONENT_FIXTURE_PRESETS[meta.name];
          for (const k of meta.knobs) init[k.name] = k.defaultValue;
          if (meta.acceptsChildren) {
            init.__children = (preset && preset.defaultChildren) || meta.name;
          }
          return init;
        }, [fixtures]);

        const [values, setValues] = React.useState(() => buildDefaults(activeMeta));
        const [jsonDrafts, setJsonDrafts] = React.useState({});
        const [jsonErrors, setJsonErrors] = React.useState({});

        React.useEffect(() => {
          setValues(buildDefaults(activeMeta));
          setJsonDrafts({});
          setJsonErrors({});
        }, [activeMeta && activeMeta.name, buildDefaults]);

        const Comp = activeMeta && entryExports[activeMeta.name];
        if (!Comp) {
          return React.createElement(
            'div',
            { className: 'mp-error' },
            'No exported React component found in ' + currentPayload.activeFile + '. Export a component or add a sibling *.preview.tsx file.'
          );
        }

        const iconEl = Lucide && Lucide.Settings
          ? React.createElement(Lucide.Settings, { size: 16, 'aria-hidden': true })
          : React.createElement('span', null, '*');

        const built = fixtures
          ? fixtures.buildSafeRuntimeProps(activeMeta.name, activeMeta.knobs, values, {
              createElement: React.createElement,
              iconElement: iconEl,
              onUpdateValue: (propName, nextVal) =>
                setValues((prev) => ({ ...prev, [propName]: nextVal })),
            })
          : { props: values, children: activeMeta.acceptsChildren ? values.__children : undefined };

        const renderProps = built.props;
        const children = built.children;

        return React.createElement(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: '14px' } },
          metas.length > 1 &&
            React.createElement(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
              React.createElement('span', { style: { fontSize: '13px', fontWeight: 600 } }, 'Export:'),
              React.createElement(
                'select',
                {
                  className: 'mp-select',
                  value: activeMeta.name,
                  onChange: (e) => setCompName(e.target.value),
                },
                metas.map((m) => React.createElement('option', { key: m.name, value: m.name }, m.name))
              )
            ),
          React.createElement(
            Boundary,
            { resetKey: tick + ':' + activeMeta.name + ':' + JSON.stringify(values) },
            React.createElement(
              'div',
              { className: 'mp-canvas', 'data-surface': theme },
              children !== undefined
                ? React.createElement(Comp, renderProps, children)
                : React.createElement(Comp, renderProps)
            )
          ),
          (activeMeta.acceptsChildren || activeMeta.knobs.length > 0) &&
            React.createElement(
              'div',
              { className: 'mp-knobs' },
              activeMeta.acceptsChildren &&
                React.createElement(
                  'div',
                  { className: 'mp-knob-field' },
                  React.createElement('label', null, 'children'),
                  React.createElement('input', {
                    className: 'mp-input',
                    type: 'text',
                    value: values.__children ?? '',
                    onChange: (e) => setValues((p) => ({ ...p, __children: e.target.value })),
                  })
                ),
              activeMeta.knobs.map((k) => {
                if (k.control === 'boolean') {
                  return React.createElement(
                    'label',
                    { key: k.name, className: 'mp-knob-check' },
                    React.createElement('input', {
                      type: 'checkbox',
                      checked: Boolean(values[k.name]),
                      onChange: (e) => setValues((p) => ({ ...p, [k.name]: e.target.checked })),
                    }),
                    k.name
                  );
                }
                if (k.control === 'select') {
                  return React.createElement(
                    'div',
                    { key: k.name, className: 'mp-knob-field' },
                    React.createElement('label', null, k.name),
                    React.createElement(
                      'select',
                      {
                        className: 'mp-select',
                        value: values[k.name] ?? k.defaultValue,
                        onChange: (e) => setValues((p) => ({ ...p, [k.name]: e.target.value })),
                      },
                      (k.options || []).map((opt) =>
                        React.createElement('option', { key: opt, value: opt }, opt)
                      )
                    )
                  );
                }
                if (k.control === 'json') {
                  const textVal =
                    jsonDrafts[k.name] !== undefined
                      ? jsonDrafts[k.name]
                      : JSON.stringify(values[k.name] ?? k.defaultValue, null, 2);
                  return React.createElement(
                    'div',
                    { key: k.name, className: 'mp-knob-field', style: { gridColumn: '1 / -1' } },
                    React.createElement('label', null, k.name + ' (JSON)'),
                    React.createElement('textarea', {
                      className: 'mp-input',
                      rows: 3,
                      style: { height: 'auto', padding: '6px 8px', fontFamily: 'var(--font-mono, monospace)', fontSize: '12px' },
                      value: textVal,
                      onChange: (e) => {
                        const raw = e.target.value;
                        setJsonDrafts((d) => ({ ...d, [k.name]: raw }));
                        try {
                          const parsed = JSON.parse(raw);
                          setValues((p) => ({ ...p, [k.name]: parsed }));
                          setJsonErrors((er) => ({ ...er, [k.name]: null }));
                        } catch (err) {
                          setJsonErrors((er) => ({ ...er, [k.name]: err instanceof Error ? err.message : 'Invalid JSON' }));
                        }
                      },
                    }),
                    jsonErrors[k.name] &&
                      React.createElement('span', { style: { color: 'var(--danger, #b91c1c)', fontSize: '11.5px' } }, jsonErrors[k.name])
                  );
                }
                return React.createElement(
                  'div',
                  { key: k.name, className: 'mp-knob-field' },
                  React.createElement('label', null, k.name),
                  React.createElement('input', {
                    className: 'mp-input',
                    type: k.control === 'number' ? 'number' : 'text',
                    value: values[k.name] ?? '',
                    onChange: (e) =>
                      setValues((p) => ({
                        ...p,
                        [k.name]: k.control === 'number' ? Number(e.target.value) : e.target.value,
                      })),
                  })
                );
              })
            )
        );
      }

      function ProtocolStageHost({ entryExports, protocolSource, theme, dir, tick, Boundary }) {
        const React = window.__MOSAIC_VENDOR__.react;
        const McpAppHost = entryExports.McpAppHost;
        const parseStreamingUiJson = entryExports.parseStreamingUiJson;
        const validateUiProtocol = entryExports.validateUiProtocol;
        const [streaming, setStreaming] = React.useState(true);
        const [readyAck, setReadyAck] = React.useState(null);
        const [actionLog, setActionLog] = React.useState([]);

        const parsed = React.useMemo(() => {
          if (!parseStreamingUiJson || typeof protocolSource !== 'string') {
            return { node: null, complete: false, repaired: false, error: 'Missing protocol runtime.' };
          }
          return parseStreamingUiJson(protocolSource);
        }, [parseStreamingUiJson, protocolSource, tick]);

        const validation = React.useMemo(() => {
          if (!validateUiProtocol || !parsed.node) return null;
          return validateUiProtocol(parsed.node, { streaming });
        }, [validateUiProtocol, parsed.node, streaming]);

        React.useEffect(() => {
          const onMsg = (ev) => {
            const d = ev && ev.data;
            if (!d || typeof d !== 'object') return;
            if (d.type === 'protocol-ready-ack') {
              setReadyAck(String(d.protocolVersion || '6.2'));
            }
          };
          window.addEventListener('message', onMsg);
          return () => window.removeEventListener('message', onMsg);
        }, []);

        React.useEffect(() => {
          if (!parsed.node) return;
          window.postMessage(
            { type: 'mosaic:render', node: parsed.node, streaming },
            '*'
          );
        }, [parsed.node, streaming, tick]);

        if (!McpAppHost) {
          return React.createElement(
            'div',
            { className: 'mp-error' },
            'Protocol runtime unavailable. Run "npx mosaic-ui add protocol" in your workspace.'
          );
        }

        const issues = validation ? validation.issues : [];

        return React.createElement(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: '14px' } },
          React.createElement(
            'div',
            { className: 'mp-knobs', style: { padding: '12px 16px', alignItems: 'center' } },
            React.createElement(
              'span',
              { className: 'mp-live-pill' },
              React.createElement('span', { className: 'mp-live-dot' }),
              readyAck ? 'Handshake: mosaic:ready v' + readyAck : 'Handshake: pending'
            ),
            React.createElement(
              'label',
              { className: 'mp-knob-check', style: { paddingTop: 0 } },
              React.createElement('input', {
                type: 'checkbox',
                checked: streaming,
                onChange: (e) => setStreaming(e.target.checked),
              }),
              'Streaming Partial Repair'
            ),
            React.createElement(
              'button',
              {
                type: 'button',
                className: 'mp-btn',
                onClick: () => {
                  if (parsed.node) {
                    window.postMessage({ type: 'mosaic:render', node: parsed.node, streaming }, '*');
                  }
                },
              },
              'Push mosaic:render'
            ),
            React.createElement(
              'button',
              {
                type: 'button',
                className: 'mp-btn',
                onClick: () => setActionLog([]),
              },
              'Clear Actions (' + actionLog.length + ')'
            )
          ),
          issues.length > 0 &&
            React.createElement(
              'div',
              {
                style: {
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-strong, #bcc5d4)',
                  background: 'var(--bg-surface, #fff)',
                  fontSize: '12.5px',
                },
              },
              React.createElement('strong', null, 'Protocol Validation (' + issues.length + '): '),
              issues.map((iss, i) => (i > 0 ? ' | ' : '') + '[' + iss.severity + '] ' + iss.path + ': ' + iss.message).join('')
            ),
          React.createElement(
            Boundary,
            { resetKey: tick + ':' + (protocolSource || '').length },
            React.createElement(
              'div',
              { className: 'mp-canvas', 'data-surface': theme, style: { display: 'block' } },
              React.createElement(McpAppHost, {
                initialPartialJson: protocolSource || '',
                streaming,
                surface: theme,
                dir,
                onAction: (ev) => {
                  setActionLog((prev) => [
                    { at: new Date().toLocaleTimeString(), event: ev },
                    ...prev.slice(0, 19),
                  ]);
                },
                onError: (err) => {
                  setActionLog((prev) => [
                    { at: new Date().toLocaleTimeString(), event: { error: err } },
                    ...prev.slice(0, 19),
                  ]);
                },
              })
            )
          ),
          React.createElement(
            'div',
            { className: 'mp-knobs', style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
            React.createElement('strong', { style: { fontSize: '12.5px' } }, 'Live mosaic:action Inspector'),
            actionLog.length === 0
              ? React.createElement(
                  'span',
                  { style: { fontSize: '12px', color: 'var(--text-muted)' } },
                  'Interact with buttons, tabs, or form submit controls above to inspect structured mosaic:action payloads.'
                )
              : actionLog.map((entry, idx) =>
                  React.createElement(
                    'pre',
                    {
                      key: idx,
                      style: {
                        margin: 0,
                        padding: '8px 10px',
                        borderRadius: '6px',
                        background: 'var(--bg-page, #f5f6f8)',
                        fontSize: '11.5px',
                        overflowX: 'auto',
                      },
                    },
                    '[' + entry.at + '] ' + JSON.stringify(entry.event)
                  )
                )
          )
        );
      }

      function wrapWithOptionalProviders(React, runtime, lang, child) {
        let node = child;
        if (runtime.ConfirmProvider) node = React.createElement(runtime.ConfirmProvider, null, node);
        if (runtime.ToastProvider) node = React.createElement(runtime.ToastProvider, null, node);
        if (runtime.TooltipProvider) node = React.createElement(runtime.TooltipProvider, null, node);
        if (runtime.MosaicI18nProvider) node = React.createElement(runtime.MosaicI18nProvider, { locale: lang }, node);
        return node;
      }

      function PreviewApp() {
        const React = window.__MOSAIC_VENDOR__.react;
        const [catalogId, setCatalogId] = React.useState(selectedCatalogId);
        const [theme, setTheme] = React.useState(surface);
        const [lang, setLang] = React.useState(locale);
        const [dir, setDir] = React.useState('ltr');
        const [pinned, setPinned] = React.useState(false);
        const [tick, setTick] = React.useState(0);

        React.useEffect(() => {
          window.__MOSAIC_REFRESH__ = (nextId) => {
            if (nextId) setCatalogId(nextId);
            setTick((n) => n + 1);
          };
        }, []);

        const runtime = loadedRuntime;
        const mode = currentPayload.mode;
        const catalog = mode === 'catalog' ? (runtime.entryExports.COMPONENT_CATALOG || []) : [];
        const activeSpec = mode === 'catalog' ? (catalog.find((c) => c.id === catalogId) || catalog[0]) : null;
        const activeGuide = activeSpec ? runtime.guides[activeSpec.id] : null;
        const StoryComp = mode === 'story' ? (runtime.entryExports.default || runtime.entryExports.Preview) : null;
        const Boundary = React.useMemo(() => PreviewErrorBoundary(), []);

        const modeLabel =
          mode === 'protocol'
            ? 'Protocol · McpAppHost'
            : mode === 'story'
            ? 'Story · *.preview.tsx'
            : mode === 'catalog'
            ? 'Catalog · Live'
            : 'Standalone · Auto-Knobs';

        const content = React.createElement(
          'div',
          { dir, style: { minHeight: '100vh', background: 'var(--bg-page, #f5f6f8)', color: 'var(--text-primary, #111827)' } },
          React.createElement(
            'header',
            { className: 'mp-toolbar' },
            React.createElement(
              'div',
              { className: 'mp-meta' },
              React.createElement('strong', null, 'mosaic-ui-react Live'),
              React.createElement(
                'span',
                { className: 'mp-live-pill' },
                React.createElement('span', { className: 'mp-live-dot' }),
                modeLabel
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
              currentPayload.hasCatalog &&
                currentPayload.activeFile.endsWith('.tsx') &&
                !currentPayload.activeFile.endsWith('.preview.tsx') &&
                React.createElement(
                  'button',
                  {
                    type: 'button',
                    className: 'mp-btn',
                    onClick: () => {
                      const nextMode = mode === 'catalog' ? 'standalone' : 'catalog';
                      if (vscodeApi) vscodeApi.postMessage({ type: 'switch-mode', mode: nextMode });
                    },
                  },
                  mode === 'catalog' ? 'Auto-Knobs' : 'Catalog View'
                ),
              mode === 'catalog' &&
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
                  style: pinned ? { borderColor: 'var(--accent)', color: 'var(--accent-text)' } : undefined,
                  onClick: () => {
                    const next = !pinned;
                    setPinned(next);
                    if (vscodeApi) vscodeApi.postMessage({ type: 'toggle-pin', pinned: next });
                  },
                },
                pinned ? 'Pinned' : 'Pin'
              ),
              React.createElement(
                'button',
                {
                  type: 'button',
                  className: 'mp-btn',
                  onClick: () => setDir((d) => (d === 'ltr' ? 'rtl' : 'ltr')),
                },
                dir.toUpperCase()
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
              React.createElement('div', { className: 'mp-error' }, currentPayload.compileError || runtimeError),
            mode === 'protocol' &&
              React.createElement(ProtocolStageHost, {
                key: currentPayload.activeFile,
                entryExports: runtime.entryExports,
                protocolSource: currentPayload.protocolSource,
                theme,
                dir,
                tick,
                Boundary,
              }),
            mode === 'story' &&
              (StoryComp
                ? React.createElement(
                    Boundary,
                    { resetKey: tick + ':' + currentPayload.entryModule },
                    React.createElement(
                      'div',
                      { className: 'mp-canvas', 'data-surface': theme },
                      React.createElement(StoryComp)
                    )
                  )
                : React.createElement('div', { className: 'mp-error' }, 'Export default function Preview() from ' + currentPayload.entryModule)),
            mode === 'standalone' &&
              React.createElement(StandaloneKnobHost, {
                key: currentPayload.entryModule,
                entryExports: runtime.entryExports,
                metas: currentPayload.exportedComponents || [],
                theme,
                tick,
                Boundary,
              }),
            mode === 'catalog' &&
              activeSpec &&
              React.createElement(CatalogStageHost, {
                key: activeSpec.id,
                spec: activeSpec,
                theme,
                tick,
                Boundary,
              }),
            mode === 'catalog' &&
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
        );

        return wrapWithOptionalProviders(React, runtime, lang, content);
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

      async function applyPayload(payload, switchActive) {
        const gen = ++evalGeneration;
        currentPayload = payload;
        document.getElementById('mosaic-tokens-css').textContent = payload.tokensCss;
        document.getElementById('mosaic-global-css').textContent = payload.globalCss;
        document.getElementById('mosaic-ui-css').textContent = payload.uiCss;
        document.getElementById('mosaic-wb-css').textContent = payload.workbenchCss;

        if (!window.__MOSAIC_VENDOR__) {
          showFatalBanner('Failed to load vendor bundle (media/vendor.js).');
          return;
        }

        const nextSig = payload.mode + ':' + payload.entryModule + ':' + JSON.stringify(payload.modules);
        if (!loadedRuntime || nextSig !== lastModulesSignature) {
          try {
            const nextRuntime = await evaluateRuntime(payload);
            if (gen !== evalGeneration) return;
            loadedRuntime = nextRuntime;
            lastModulesSignature = nextSig;
            runtimeError = null;
          } catch (err) {
            if (gen !== evalGeneration) return;
            runtimeError = err instanceof Error ? (err.stack || err.message) : String(err);
          }
        }

        if (gen !== evalGeneration) return;

        if (switchActive && payload.activeCatalogId) {
          selectedCatalogId = payload.activeCatalogId;
        }

        if (!loadedRuntime) {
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
  const protocolOutput = vscode.window.createOutputChannel('Mosaic UI Protocol');
  let panel: vscode.WebviewPanel | undefined;
  let lastCatalogId = 'button';
  let lastActiveUri: vscode.Uri | undefined;
  let pinnedUri: vscode.Uri | undefined;
  let preferredMode: PreviewMode | undefined;
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;

  const pushUpdate = (fileUri?: vscode.Uri, switchActive = false) => {
    if (!panel) return;
    const targetUri = pinnedUri ?? fileUri ?? vscode.window.activeTextEditor?.document.uri ?? lastActiveUri;
    const root = findWorkspaceRoot(targetUri);
    if (!root) return;

    if (targetUri && !pinnedUri) lastActiveUri = targetUri;
    const payload = buildLivePreviewPayload(
      root,
      targetUri?.fsPath,
      collectDirtyOverrides(),
      lastCatalogId,
      preferredMode,
    );
    lastCatalogId = payload.activeCatalogId;
    panel.webview.postMessage({ type: 'live-update', payload, switchActive });
  };

  const openCmd = vscode.commands.registerCommand('mosaicUi.openPreview', (uriArg?: vscode.Uri) => {
    const activeUri = uriArg ?? vscode.window.activeTextEditor?.document.uri;
    const root = findWorkspaceRoot(activeUri);
    if (!root) {
      vscode.window.showErrorMessage('Open a workspace or component file before launching Mosaic UI Preview.');
      return;
    }
    if (activeUri) lastActiveUri = activeUri;

    const initialPayload = buildLivePreviewPayload(
      root,
      activeUri?.fsPath,
      collectDirtyOverrides(),
      lastCatalogId,
      preferredMode,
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
    panel.webview.onDidReceiveMessage((msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'switch-mode') {
        preferredMode = msg.mode as PreviewMode;
        pushUpdate(pinnedUri ?? lastActiveUri, true);
      } else if (msg.type === 'toggle-pin') {
        pinnedUri = msg.pinned ? (lastActiveUri ?? vscode.window.activeTextEditor?.document.uri) : undefined;
      } else if (msg.type === 'mosaic:ready') {
        protocolOutput.appendLine(
          `[mosaic:ready] protocolVersion=${String(msg.protocolVersion ?? 'unknown')} activeFile=${lastActiveUri?.fsPath ?? initialPayload.activeFile}`,
        );
        panel?.webview.postMessage({
          type: 'protocol-ready-ack',
          protocolVersion: msg.protocolVersion ?? '6.2',
        });
      } else if (msg.type === 'mosaic:action') {
        protocolOutput.appendLine(`[mosaic:action] ${JSON.stringify(msg.event ?? msg)}`);
      } else if (msg.type === 'mosaic:error') {
        protocolOutput.appendLine(`[mosaic:error] ${JSON.stringify(msg.detail ?? msg)}`);
      }
    });
    panel.onDidDispose(() => {
      panel = undefined;
      preferredMode = undefined;
      pinnedUri = undefined;
    });
  });

  const onChangeDoc = vscode.workspace.onDidChangeTextDocument((e) => {
    if (!panel || e.document.uri.scheme !== 'file') return;
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => pushUpdate(pinnedUri ?? e.document.uri, false), 180);
  });

  const onSaveDoc = vscode.workspace.onDidSaveTextDocument((doc) => {
    if (!panel || doc.uri.scheme !== 'file') return;
    if (debounceTimer) clearTimeout(debounceTimer);
    pushUpdate(pinnedUri ?? doc.uri, false);
  });

  const onActiveEditor = vscode.window.onDidChangeActiveTextEditor((editor) => {
    if (!panel || !editor || editor.document.uri.scheme !== 'file' || pinnedUri) return;
    preferredMode = undefined;
    pushUpdate(editor.document.uri, true);
  });

  context.subscriptions.push(protocolOutput, openCmd, onChangeDoc, onSaveDoc, onActiveEditor);
}

export function deactivate(): void {}
