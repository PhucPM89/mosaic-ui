import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('v3.5 Developer Lifecycle & Hardened Webview — CLI init/diff/update/doctor & zero unsafe-eval', () => {
  const root = process.cwd();
  const cli = resolve(root, 'bin/mosaic-ui.mjs');

  it('removes unsafe-eval and new Function from VS Code Preview Webview in favor of Blob URL loader', () => {
    const extSrc = readFileSync(resolve(root, 'tools/vscode-mosaic/src/extension.ts'), 'utf8');
    expect(extSrc).not.toContain('unsafe-eval');
    expect(extSrc).not.toContain('new Function');
    expect(extSrc).toContain('blob:');
    expect(extSrc).toContain('loadFactoriesViaBlob');
  });

  it('runs complete CLI lifecycle: init -> add -> diff (detect drift) -> update (heal drift) -> doctor', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'mosaic-cli-v35-'));
    try {
      // Seed consumer package.json with Vite + peer deps
      writeFileSync(
        join(tmp, 'package.json'),
        JSON.stringify(
          {
            name: 'consumer-app',
            dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0', 'lucide-react': '^0.500.0' },
            devDependencies: { vite: '^6.0.0' },
          },
          null,
          2,
        ),
      );

      // 1. mosaic-ui init
      const initOut = execFileSync(process.execPath, [cli, 'init', '--dest', 'components/ui'], {
        cwd: tmp,
        encoding: 'utf8',
      });
      expect(initOut).toContain('Initialized mosaic-ui-react');
      expect(initOut).toContain('(Vite)');
      expect(existsSync(join(tmp, 'mosaic.json'))).toBe(true);
      expect(existsSync(join(tmp, 'components/ui/styles/tokens.css'))).toBe(true);

      // 2. mosaic-ui add Button (inherits mosaic.json paths automatically!)
      execFileSync(process.execPath, [cli, 'add', 'Button'], { cwd: tmp, encoding: 'utf8' });
      const copiedBtn = join(tmp, 'components/ui/Button.tsx');
      expect(existsSync(copiedBtn)).toBe(true);

      // 3. mosaic-ui diff --check passes when clean
      const cleanDiff = execFileSync(process.execPath, [cli, 'diff', '--check'], {
        cwd: tmp,
        encoding: 'utf8',
      });
      expect(cleanDiff).toContain('0 modified');

      // 4. Mutate local copied Button.tsx -> diff detects MODIFIED and --check exits non-zero
      writeFileSync(copiedBtn, `${readFileSync(copiedBtn, 'utf8')}\n// local drift\n`, 'utf8');
      const driftOut = execFileSync(process.execPath, [cli, 'diff'], { cwd: tmp, encoding: 'utf8' });
      expect(driftOut).toContain('MODIFIED  Button.tsx');
      expect(() =>
        execFileSync(process.execPath, [cli, 'diff', '--check'], { cwd: tmp, stdio: 'pipe' }),
      ).toThrow();

      // 5. mosaic-ui update heals drift back to upstream
      execFileSync(process.execPath, [cli, 'update'], { cwd: tmp, encoding: 'utf8' });
      const healedDiff = execFileSync(process.execPath, [cli, 'diff', '--check'], {
        cwd: tmp,
        encoding: 'utf8',
      });
      expect(healedDiff).toContain('0 modified');

      // 6. mosaic-ui doctor detects missing TooltipProvider warning in app src/
      mkdirSync(join(tmp, 'src'), { recursive: true });
      writeFileSync(
        join(tmp, 'src/App.tsx'),
        `export function App() { return <Tooltip content="Hi"><button>Go</button></Tooltip>; }\n`,
      );
      const docWarn = execFileSync(process.execPath, [cli, 'doctor'], {
        cwd: tmp,
        encoding: 'utf8',
      });
      expect(docWarn).toContain('TooltipProvider');
      expect(docWarn).toContain('0 fail(s), 1 warning(s)');
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
