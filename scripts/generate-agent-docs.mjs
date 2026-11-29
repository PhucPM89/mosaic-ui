import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

function extractExportsFromIndex(indexPath) {
  const sourceText = readFileSync(indexPath, 'utf8');
  const sf = ts.createSourceFile(indexPath, sourceText, ts.ScriptTarget.Latest, true);
  const modules = [];

  sf.forEachChild((node) => {
    if (
      ts.isExportDeclaration(node) &&
      node.exportClause &&
      ts.isNamedExports(node.exportClause) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      const values = [];
      const types = [];
      for (const el of node.exportClause.elements) {
        const name = el.name.text;
        if (el.isTypeOnly) types.push(name);
        else values.push(name);
      }
      modules.push({
        module: node.moduleSpecifier.text,
        exports: values,
        types,
      });
    }
  });
  return modules;
}

function evalObjectProperty(node) {
  if (!node) return undefined;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }
  if (ts.isObjectLiteralExpression(node)) {
    const obj = {};
    for (const prop of node.properties) {
      if (ts.isPropertyAssignment(prop)) {
        const key = ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name) ? prop.name.text : prop.name.getText();
        obj[key] = evalObjectProperty(prop.initializer);
      }
    }
    return obj;
  }
  return undefined;
}

function extractGuides(guidesPath) {
  const sourceText = readFileSync(guidesPath, 'utf8');
  const sf = ts.createSourceFile(guidesPath, sourceText, ts.ScriptTarget.Latest, true);
  let guides = {};

  sf.forEachChild((node) => {
    if (ts.isVariableStatement(node)) {
      for (const decl of node.declarationList.declarations) {
        if (
          ts.isIdentifier(decl.name) &&
          decl.name.text === 'COMPONENT_GUIDES' &&
          decl.initializer
        ) {
          let init = decl.initializer;
          if (ts.isAsExpression(init) || ts.isSatisfiesExpression(init)) {
            init = init.expression;
          }
          guides = evalObjectProperty(init) ?? {};
        }
      }
    }
  });
  return guides;
}

const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8'));
const indexModules = extractExportsFromIndex(resolve(rootDir, 'src/components/ui/index.ts'));
const guides = extractGuides(resolve(rootDir, 'src/workbench/guides.ts'));

const allExports = indexModules.flatMap((m) => m.exports);
const allTypes = indexModules.flatMap((m) => m.types);

const registry = {
  $schema: 'https://mosaic-ui.dev/schema/registry.v1.json',
  name: pkg.name,
  version: pkg.version,
  description: pkg.description,
  reactPeer: pkg.peerDependencies?.react ?? '^18.0.0 || ^19.0.0',
  stylesImport: '@mosaic/ui/styles.css',
  cssLayers: ['mosaic.tokens', 'mosaic.components'],
  subpathExports: Object.keys(pkg.exports ?? {}),
  totalRuntimeExports: allExports.length,
  totalTypeExports: allTypes.length,
  modules: indexModules,
  components: Object.entries(guides).map(([id, entry]) => ({
    id,
    sourcePath: entry.sourcePath,
    en: entry.en,
    vi: entry.vi,
  })),
};

writeFileSync(
  resolve(rootDir, 'mosaic.registry.json'),
  `${JSON.stringify(registry, null, 2)}\n`,
  'utf8',
);

const llmsLines = [
  `# ${pkg.name} (v${pkg.version})`,
  '',
  `> ${pkg.description}`,
  `> Dual-distribution: NPM (@mosaic/ui) + Copy-own CLI (npx mosaic-ui add <component>) + Bilingual (EN/VI) local workbench.`,
  '',
  '## Quick Setup',
  '',
  '- CSS: `import "@mosaic/ui/styles.css";` (uses `@layer mosaic.tokens, mosaic.components`)',
  '- Providers: Wrap root with `<TooltipProvider><ToastProvider><ConfirmProvider>{children}</ConfirmProvider></ToastProvider></TooltipProvider>`',
  `- Exports (${allExports.length} runtime, ${allTypes.length} types): ${allExports.join(', ')}`,
  `- Subpaths: ${Object.keys(pkg.exports ?? {}).join(', ')}`,
  '',
  '## Components & When To Use',
  '',
  ...Object.entries(guides).flatMap(([id, entry]) => [
    `### ${id} (${entry.sourcePath})`,
    `- Summary: ${entry.en?.summary ?? ''}`,
    `- Use when: ${entry.en?.whenToUse ?? ''}`,
    `- Avoid when: ${entry.en?.whenNotToUse ?? ''}`,
    `- A11y: ${entry.en?.a11y ?? ''}`,
    '',
  ]),
  '## Agent Contracts',
  '',
  '- Coding rules & negative constraints: AGENTS.md',
  '- Machine-readable full catalog: mosaic.registry.json',
  '- Skill instructions: .agents/skills/mosaic-ui/SKILL.md',
  '',
];

writeFileSync(resolve(rootDir, 'llms.txt'), llmsLines.join('\n'), 'utf8');

console.log(
  `Generated mosaic.registry.json (${registry.components.length} guide entries, ${allExports.length} runtime exports) and llms.txt`,
);
