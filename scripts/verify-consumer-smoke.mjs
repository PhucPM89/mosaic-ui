import { execFileSync, execSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const workDir = mkdtempSync(join(tmpdir(), 'mosaic-smoke-'));
let tarballPath = null;

function run(cmd, cwd) {
  execSync(cmd, { cwd, stdio: 'pipe', encoding: 'utf8' });
}

try {
  console.log(`Consumer smoke workspace: ${workDir}`);

  // 1. Test `npx mosaic-ui add` with custom --dest (must NOT escape project root)
  const cliProj = join(workDir, 'cli-copy-own');
  mkdirSync(cliProj, { recursive: true });
  execFileSync(
    process.execPath,
    [
      resolve(rootDir, 'bin/mosaic-ui.mjs'),
      'add',
      'Button',
      'Dialog',
      'Select',
      'Slider',
      'AgentUI',
      'protocol',
      '--dest',
      'components/ui',
    ],
    { cwd: cliProj, stdio: 'pipe' },
  );

  const expectedTokens = join(cliProj, 'components/ui/styles/tokens.css');
  const escapedTokens = join(workDir, 'styles/tokens.css');
  if (!existsSync(expectedTokens)) {
    throw new Error(`CLI copy-own did not write tokens.css inside custom --dest: ${expectedTokens}`);
  }
  if (existsSync(escapedTokens)) {
    throw new Error(`CLI copy-own escaped project root and wrote ${escapedTokens}`);
  }
  console.log('CLI custom --dest path isolation OK.');

  // Typecheck copied primitives directly against workspace node_modules
  writeFileSync(
    join(cliProj, 'tsconfig.json'),
    JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2022',
          module: 'ESNext',
          moduleResolution: 'bundler',
          jsx: 'react-jsx',
          strict: true,
          noEmit: true,
          skipLibCheck: true,
          typeRoots: [resolve(rootDir, 'node_modules/@types')],
          paths: {
            react: [resolve(rootDir, 'node_modules/@types/react/index.d.ts')],
            'react-dom': [resolve(rootDir, 'node_modules/@types/react-dom/index.d.ts')],
            'lucide-react': [resolve(rootDir, 'node_modules/lucide-react/dist/lucide-react.d.ts')],
          },
        },
        include: ['components/ui/**/*.ts', 'components/ui/**/*.tsx', 'consumer.tsx'],
      },
      null,
      2,
    ),
  );
  writeFileSync(
    join(cliProj, 'consumer.tsx'),
    `import { Button } from './components/ui/Button';
import { Dialog } from './components/ui/Dialog';
import { Select } from './components/ui/Select';
import { Slider } from './components/ui/Slider';
import { StreamingMessage } from './components/ui/AgentUI';
import { MosaicRenderer } from './components/ui/protocol';
export function App() {
  return (
    <div>
      <Button variant="primary">Run</Button>
      <Dialog open={false} title="Confirm" onClose={() => {}}>Body</Dialog>
      <Select label="Role" options={[{ value: 'dev', label: 'Dev' }]} />
      <Slider label="Opacity" defaultValue={40} />
      <StreamingMessage role="assistant" content="**Hello**" markdown />
      <MosaicRenderer node={{ type: 'Heading', text: 'Copied Protocol' }} />
    </div>
  );
}
`,
  );
  const tscBin = resolve(rootDir, 'node_modules/typescript/bin/tsc');
  execFileSync(process.execPath, [tscBin, '-p', join(cliProj, 'tsconfig.json')], {
    cwd: cliProj,
    stdio: 'pipe',
  });
  console.log('CLI copy-own TypeScript strict check PASSED.');

  // 2. Test `npm pack` tarball consumer import + typecheck
  const packOut = execSync('npm pack --silent', { cwd: rootDir, encoding: 'utf8' }).trim();
  const tgzName = packOut.split(/\r?\n/).pop();
  if (!tgzName) throw new Error('npm pack did not output a tarball name');
  tarballPath = resolve(rootDir, tgzName);

  const npmProj = join(workDir, 'npm-consumer');
  mkdirSync(join(npmProj, 'node_modules'), { recursive: true });
  run(`tar -xzf "${tarballPath}" -C "${npmProj}"`, npmProj);
  // Rename extracted `package/` -> `node_modules/mosaic-ui-react`
  const extractedPkg = join(npmProj, 'package');
  const installedPkg = join(npmProj, 'node_modules/mosaic-ui-react');
  run(
    process.platform === 'win32'
      ? `node -e "require('node:fs').renameSync(process.argv[1], process.argv[2])" "${extractedPkg}" "${installedPkg}"`
      : `mv "${extractedPkg}" "${installedPkg}"`,
    npmProj,
  );

  // Verify package exports exist physically inside packed tarball
  const requiredInTarball = [
    'dist-lib/mosaic-ui.js',
    'dist-lib/button.js',
    'dist-lib/data-table.js',
    'dist-lib/agent.js',
    'dist-lib/actions.js',
    'dist-lib/inputs.js',
    'dist-lib/navigation.js',
    'dist-lib/overlays.js',
    'dist-lib/feedback.js',
    'dist-lib/data.js',
    'dist-lib/layout.js',
    'dist-lib/primitives.js',
    'dist-lib/protocol.js',
    'dist-lib/styles.css',
    'dist-lib/actions.css',
    'dist-lib/agent.css',
    'dist-lib/tokens.css',
    'dist-lib/types/lib.d.ts',
    'bin/mosaic-ui.mjs',
    'bin/mosaic-mcp.mjs',
    'mosaic.registry.json',
    'mosaic.tokens.json',
    'llms.txt',
    'AGENTS.md',
  ];
  for (const rel of requiredInTarball) {
    if (!existsSync(join(installedPkg, rel))) {
      throw new Error(`Packed tarball missing required file: ${rel}`);
    }
  }
  if (existsSync(join(installedPkg, 'src/components/ui/__tests__'))) {
    throw new Error('Packed tarball leaked src/components/ui/__tests__ test directory.');
  }
  const leakedUiEntries = readdirSync(join(installedPkg, 'src/components/ui')).filter((f) =>
    /\.(test|preview)\.(ts|tsx)$/.test(f),
  );
  if (leakedUiEntries.length > 0) {
    throw new Error(`Packed tarball leaked test/preview files: ${leakedUiEntries.join(', ')}`);
  }

  writeFileSync(
    join(npmProj, 'tsconfig.json'),
    JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2022',
          module: 'ESNext',
          moduleResolution: 'bundler',
          jsx: 'react-jsx',
          strict: true,
          noEmit: true,
          skipLibCheck: true,
          typeRoots: [resolve(rootDir, 'node_modules/@types')],
          paths: {
            react: [resolve(rootDir, 'node_modules/@types/react/index.d.ts')],
            'react-dom': [resolve(rootDir, 'node_modules/@types/react-dom/index.d.ts')],
            'lucide-react': [resolve(rootDir, 'node_modules/lucide-react/dist/lucide-react.d.ts')],
          },
        },
        include: ['consumer.tsx'],
      },
      null,
      2,
    ),
  );
  writeFileSync(
    join(npmProj, 'consumer.tsx'),
    `import { MosaicI18nProvider } from 'mosaic-ui-react';
import { Button } from 'mosaic-ui-react/button';
import { CopyButton, SplitButton } from 'mosaic-ui-react/actions';
import { Field, Fieldset, FormErrorSummary, Select, Slider } from 'mosaic-ui-react/inputs';
import { Tabs } from 'mosaic-ui-react/navigation';
import { Dialog, TooltipProvider } from 'mosaic-ui-react/overlays';
import { Alert } from 'mosaic-ui-react/feedback';
import { DataTable } from 'mosaic-ui-react/data-table';
import { StatCard } from 'mosaic-ui-react/data';
import { Stack } from 'mosaic-ui-react/layout';
import { useDialog, useListbox, useSlider } from 'mosaic-ui-react/primitives';
import { StreamingMessage, ToolCallCard } from 'mosaic-ui-react/agent';
import { McpAppHost, MosaicRenderer, applyProtocolPatch } from 'mosaic-ui-react/protocol';
import { McpCoreAppHost } from 'mosaic-ui-react/protocol/core';

export function ConsumerApp() {
  const dlg = useDialog({ open: false, onClose: () => {} });
  const slider = useSlider({ defaultValue: 30 });
  const list = useListbox({ options: [{ value: 'a', label: 'A' }] });
  void dlg;
  void slider;
  void list;
  return (
    <MosaicI18nProvider locale="vi">
      <TooltipProvider>
        <Stack gap={12}>
          <Button asChild><a href="#ok">Link</a></Button>
          <SplitButton label="Deploy" onPrimaryClick={() => {}} menuItems={[{ id: 'dry', label: 'Dry Run', onSelect: () => {} }]} />
          <CopyButton value="mosaic" />
          <Fieldset legend="Settings">
            <Field label="Name" required><input type="text" /></Field>
            <Select label="Plan" name="plan" options={[{ value: 'pro', label: 'Pro' }]} />
            <Slider label="Quota" name="quota" defaultValue={50} />
            <FormErrorSummary errors={[{ fieldId: 'x', message: 'Required' }]} />
          </Fieldset>
          <Tabs ariaLabel="Views" activeId="a" onChange={() => {}} items={[{ id: 'a', label: 'A', content: 'A' }]} />
          <Tabs.Root defaultValue="p">
            <Tabs.List ariaLabel="Compound"><Tabs.Trigger value="p">P</Tabs.Trigger></Tabs.List>
            <Tabs.Content value="p">Compound Tab</Tabs.Content>
          </Tabs.Root>
          <Dialog open={false} title="Hi" onClose={() => {}}>Content</Dialog>
          <Dialog.Root>
            <Dialog.Trigger asChild><Button>Open</Button></Dialog.Trigger>
            <Dialog.Content variant="sheet"><Dialog.Title>Sheet</Dialog.Title></Dialog.Content>
          </Dialog.Root>
          <Alert tone="info" title="Ready" />
          <DataTable rows={[{ id: '1', name: 'A' }]} getRowKey={(r) => r.id} columns={[{ key: 'name', header: 'Name', render: (r) => r.name }]} />
          <StatCard label="Latency" value="12ms" />
          <StreamingMessage role="assistant" content="Ready" markdown />
          <ToolCallCard toolName="audit_ui_code" status="queued" />
          <MosaicRenderer node={applyProtocolPatch({ type: 'Heading', text: 'Init' }, [{ op: 'replace', path: '/text', value: 'Protocol OK' }])} />
          <McpAppHost initialNode={{ type: 'Alert', props: { tone: 'success', title: 'Host OK' } }} />
          <McpCoreAppHost initialNode={{ type: 'Alert', props: { tone: 'info', title: 'Core OK' } }} />
        </Stack>
      </TooltipProvider>
    </MosaicI18nProvider>
  );
}
`,
  );
  execFileSync(process.execPath, [tscBin, '-p', join(npmProj, 'tsconfig.json')], {
    cwd: npmProj,
    stdio: 'pipe',
  });
  console.log('NPM packed tarball subpath imports + TypeScript strict check PASSED.');

  // 3. Real Vite production bundle build on installed tarball (proves ESM resolution + CSS + tree-shaking)
  writeFileSync(
    join(npmProj, 'index.html'),
    '<!doctype html><html><body><div id="root"></div><script type="module" src="/main.tsx"></script></body></html>',
  );
  writeFileSync(
    join(npmProj, 'main.tsx'),
    `import 'mosaic-ui-react/styles.css';
import { createRoot } from 'react-dom/client';
import { ConsumerApp } from './consumer';
createRoot(document.getElementById('root')!).render(<ConsumerApp />);
`,
  );
  const viteMod = await import('vite');
  await viteMod.build({
    root: npmProj,
    logLevel: 'silent',
    resolve: {
      alias: {
        react: resolve(rootDir, 'node_modules/react'),
        'react-dom': resolve(rootDir, 'node_modules/react-dom'),
        'lucide-react': resolve(rootDir, 'node_modules/lucide-react'),
      },
    },
    build: {
      outDir: join(npmProj, 'dist'),
      emptyOutDir: true,
    },
  });
  if (!existsSync(join(npmProj, 'dist/index.html'))) {
    throw new Error('Vite consumer smoke build did not emit dist/index.html');
  }
  console.log('Real Vite consumer production bundle build on packed tarball PASSED.');

  // 4. Verify CLI `tokens check` and `tokens build --out-tailwind` (Tailwind v4 @theme bridge) from packed tarball
  execFileSync(process.execPath, [join(installedPkg, 'bin/mosaic-ui.mjs'), 'tokens', 'check'], {
    cwd: npmProj,
    stdio: 'pipe',
  });
  execFileSync(
    process.execPath,
    [
      join(installedPkg, 'bin/mosaic-ui.mjs'),
      'tokens',
      'build',
      join(installedPkg, 'mosaic.tokens.json'),
      '--out-css',
      join(npmProj, 'dist-tokens.css'),
      '--out-tailwind',
      join(npmProj, 'dist-tailwind-theme.css'),
    ],
    { cwd: npmProj, stdio: 'pipe' },
  );
  writeFileSync(
    join(npmProj, 'tailwind-interop.css'),
    `@import "tailwindcss";\n@source "./tailwind-interop.tsx";\n@import "./dist-tailwind-theme.css";\n`,
  );
  writeFileSync(
    join(npmProj, 'tailwind-interop.tsx'),
    `import 'mosaic-ui-react/actions.css';\nimport './tailwind-interop.css';\nimport { Button } from 'mosaic-ui-react/actions';\nimport { McpCoreAppHost } from 'mosaic-ui-react/protocol/core';\nexport function TwInterop() { return <><Button className="bg-mosaic-accent text-mosaic-text-on-accent rounded-mosaic-md">TW4</Button><McpCoreAppHost initialNode={{ type: 'Alert', props: { tone: 'success', title: 'Core' } }} /></>; }\n`,
  );
  writeFileSync(
    join(npmProj, 'tailwind-interop.html'),
    '<!doctype html><html><body><div id="root"></div><script type="module" src="/tailwind-interop.tsx"></script></body></html>',
  );
  const tailwindcssVite = (await import('@tailwindcss/vite')).default;
  await viteMod.build({
    root: npmProj,
    logLevel: 'silent',
    plugins: [tailwindcssVite()],
    resolve: {
      alias: {
        react: resolve(rootDir, 'node_modules/react'),
        'react-dom': resolve(rootDir, 'node_modules/react-dom'),
        'lucide-react': resolve(rootDir, 'node_modules/lucide-react'),
        tailwindcss: resolve(rootDir, 'node_modules/tailwindcss'),
      },
    },
    build: {
      outDir: join(npmProj, 'dist-tw'),
      emptyOutDir: true,
      rollupOptions: { input: join(npmProj, 'tailwind-interop.html') },
    },
  });
  const twAssetsDir = join(npmProj, 'dist-tw/assets');
  const twCssFiles = existsSync(twAssetsDir)
    ? readdirSync(twAssetsDir).filter((f) => f.endsWith('.css'))
    : [];
  const twCompiledCss = twCssFiles
    .map((f) => readFileSync(join(twAssetsDir, f), 'utf8'))
    .join('\n');
  if (!twCompiledCss.includes('.bg-mosaic-accent') || !twCompiledCss.includes('--color-mosaic-accent')) {
    throw new Error('Real Tailwind CSS v4 @tailwindcss/vite compile did not emit .bg-mosaic-accent utility.');
  }
  console.log('Packed tarball `mosaic-ui tokens check` + REAL @tailwindcss/vite compiler build PASSED.');

  // 5. Verify `examples/vite-ai-workspace/src/App.tsx` compiles & Vite-bundles cleanly against packed tarball
  const starterAppSrc = resolve(rootDir, 'examples/vite-ai-workspace/src/App.tsx');
  if (existsSync(starterAppSrc)) {
    const starterCode = (await import('node:fs')).readFileSync(starterAppSrc, 'utf8');
    writeFileSync(join(npmProj, 'starter-app.tsx'), starterCode, 'utf8');
    writeFileSync(
      join(npmProj, 'tsconfig.starter.json'),
      JSON.stringify(
        {
          compilerOptions: {
            target: 'ES2022',
            module: 'ESNext',
            moduleResolution: 'bundler',
            jsx: 'react-jsx',
            strict: true,
            noEmit: true,
            skipLibCheck: true,
            typeRoots: [resolve(rootDir, 'node_modules/@types')],
            paths: {
              react: [resolve(rootDir, 'node_modules/@types/react/index.d.ts')],
              'react-dom': [resolve(rootDir, 'node_modules/@types/react-dom/index.d.ts')],
              'lucide-react': [resolve(rootDir, 'node_modules/lucide-react/dist/lucide-react.d.ts')],
            },
          },
          include: ['starter-app.tsx'],
        },
        null,
        2,
      ),
    );
    execFileSync(process.execPath, [tscBin, '-p', join(npmProj, 'tsconfig.starter.json')], {
      cwd: npmProj,
      stdio: 'pipe',
    });
    console.log('Starter kit (examples/vite-ai-workspace) strict TypeScript check PASSED.');
    writeFileSync(
      join(npmProj, 'starter-main.tsx'),
      `import 'mosaic-ui-react/styles.css';\nimport 'mosaic-ui-react/actions.css';\nimport { createRoot } from 'react-dom/client';\nimport { App } from './starter-app';\ncreateRoot(document.getElementById('root')!).render(<App />);\n`,
    );
    writeFileSync(
      join(npmProj, 'starter.html'),
      '<!doctype html><html><body><div id="root"></div><script type="module" src="/starter-main.tsx"></script></body></html>',
    );
    await viteMod.build({
      root: npmProj,
      logLevel: 'silent',
      resolve: {
        alias: {
          react: resolve(rootDir, 'node_modules/react'),
          'react-dom': resolve(rootDir, 'node_modules/react-dom'),
          'lucide-react': resolve(rootDir, 'node_modules/lucide-react'),
        },
      },
      build: {
        outDir: join(npmProj, 'dist-starter'),
        emptyOutDir: true,
        rollupOptions: {
          input: join(npmProj, 'starter.html'),
        },
      },
    });
    if (!existsSync(join(npmProj, 'dist-starter/starter.html'))) {
      throw new Error('Starter kit Vite build failed against packed tarball');
    }
    console.log('Starter kit (examples/vite-ai-workspace) Vite build against packed tarball PASSED.');
  }

  // 6. Verify verify-ui-live.mjs resolves ALL subpaths from dist-lib inside packed tarball (zero src/subpaths dependency)
  const packedVerifier = await import(`file://${join(installedPkg, 'bin/verify-ui-live.mjs').replace(/\\/g, '/')}`);
  const aliasMap = packedVerifier.buildMosaicAliasMap();
  for (const [spec, target] of Object.entries(aliasMap)) {
    if (!existsSync(target)) {
      throw new Error(`Packed verify-ui-live alias "${spec}" points to missing path: ${target}`);
    }
  }
  console.log(`Packed tarball verify-ui-live alias resolution (${Object.keys(aliasMap).length} subpaths) PASSED.`);

  // 7. Verify ALL 12 ESM dist-lib subpaths evaluate safely in pure Node (Next.js RSC / SSR boundary: no window/document on import)
  for (const peer of ['react', 'react-dom', 'lucide-react']) {
    const target = resolve(rootDir, 'node_modules', peer);
    const link = join(npmProj, 'node_modules', peer);
    if (existsSync(target) && !existsSync(link)) {
      symlinkSync(target, link, 'junction');
    }
  }
  execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `const entries = [
        'mosaic-ui-react',
        'mosaic-ui-react/button',
        'mosaic-ui-react/data-table',
        'mosaic-ui-react/agent',
        'mosaic-ui-react/actions',
        'mosaic-ui-react/inputs',
        'mosaic-ui-react/navigation',
        'mosaic-ui-react/overlays',
        'mosaic-ui-react/feedback',
        'mosaic-ui-react/data',
        'mosaic-ui-react/layout',
        'mosaic-ui-react/primitives',
        'mosaic-ui-react/protocol',
        'mosaic-ui-react/protocol/core',
        'mosaic-ui-react/protocol/engine',
        'mosaic-ui-react/protocol/host',
      ];
      for (const spec of entries) {
        const mod = await import(spec);
        if (!mod || Object.keys(mod).length === 0) {
          throw new Error('Empty subpath module export: ' + spec);
        }
      }`,
    ],
    { cwd: npmProj, stdio: 'pipe' },
  );
  console.log('Pure Node/SSR evaluation across all 16 packed ESM subpaths (RSC-safe module load) PASSED.');

  // 8. Verify MCP server runs cleanly in isolated consumer without hoisted typescript (reports degraded: true explicitly)
  const mcpStdout = execFileSync(
    process.execPath,
    [join(installedPkg, 'bin/mosaic-mcp.mjs')],
    {
      cwd: npmProj,
      encoding: 'utf8',
      input: `${JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: 'audit_ui_code',
          arguments: { filename: 'Sample.tsx', code: 'export function Ok() { return <Button>Hi</Button>; }' },
        },
      })}\n${JSON.stringify({
        jsonrpc: '2.0',
        id: 2,
        method: 'resources/read',
        params: { uri: 'mosaic://protocol-schema' },
      })}\n`,
    },
  );
  const mcpLines = mcpStdout.trim().split(/\r?\n/).map((l) => JSON.parse(l));
  const auditPayload = JSON.parse(mcpLines[0].result.content[0].text);
  if (!auditPayload.degraded || auditPayload.analyzer !== 'regex-fallback') {
    throw new Error(`Expected degraded regex-fallback report without typescript, got: ${JSON.stringify(auditPayload)}`);
  }
  const protoSchemaPayload = JSON.parse(mcpLines[1].result.contents[0].text);
  if (!Array.isArray(protoSchemaPayload['x-components']) || protoSchemaPayload['x-components'].length < 34) {
    throw new Error('Packed mosaic://protocol-schema resource missing 34 component specs.');
  }
  console.log('Isolated consumer MCP degraded-audit + mosaic://protocol-schema check PASSED.');
} finally {
  if (tarballPath && existsSync(tarballPath)) {
    rmSync(tarballPath, { force: true });
  }
  rmSync(workDir, { recursive: true, force: true });
}
