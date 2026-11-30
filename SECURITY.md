# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| `9.x` | :white_check_mark: Active security fixes |
| `< 9.0` | :x: Please upgrade to `9.x` |

## Built-in Security Guarantees

`mosaic-ui-react` enforces strict defense-in-depth for AI-generated and embedded UI:

- **Zero `eval()` / Zero `dangerouslySetInnerHTML`**: The Generative UI protocol (`mosaic-ui-react/protocol`) renders strictly typed React nodes and evaluates `$bind` / `visibleWhen` / `disabledWhen` expressions via a pure declarative AST evaluator with prototype-pollution guards (`__proto__`, `constructor`, `prototype` blocked).
- **Safe URL & CSS Variable Sanitization**: Protocol links validate allowed URL schemes (`https:`, `http:`, `mailto:`, relative paths), and SEP-1865 `styles.variables` values reject `url(...)`, `expression(...)`, `@import`, and control characters.
- **Origin-Isolated Sandboxed Host**: `McpAppHost` validates `event.origin` and `event.source`, enforces opaque-origin `<iframe sandbox="allow-scripts">` isolation (`npm run verify:iframe`), and rejects pending JSON-RPC requests after `ui/resource-teardown`.
- **CSP-Hardened VS Code Live Preview**: Uses `crypto.randomBytes` CSPRNG nonces, `blob:` script execution without `'unsafe-eval'`, and `</style>` tag escaping.
- **ReDoS Protection**: Regex patterns inside `ProtocolForm` field validation are checked for catastrophic backtracking prior to execution.

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, report vulnerabilities privately via **[GitHub Security Advisories](https://github.com/PhucPM89/mosaic-ui/security/advisories/new)** with:

1. A clear description of the vulnerability and affected entrypoint (`mosaic-ui-react/protocol`, `bin/mosaic-mcp.mjs`, `tools/vscode-mosaic`, etc.).
2. Minimal reproduction steps or proof-of-concept payload.
3. Expected vs. actual behavior and potential security impact.

We aim to acknowledge reports within **48 hours** and publish a coordinated fix + advisory once verified.
