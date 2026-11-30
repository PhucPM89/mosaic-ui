import { Suspense, lazy, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Copy, Search } from 'lucide-react';
import {
  Button,
  CommandPalette,
  ConfirmProvider,
  Field,
  Fieldset,
  FormErrorSummary,
  MosaicI18nProvider,
  MosaicRenderer,
  SegmentedControl,
  Select,
  Skeleton,
  Switch,
  TextField,
  ToastProvider,
  TooltipProvider,
  useHotkeys,
  useToast,
  type CommandEntry,
} from './components/ui';
import { COMPONENT_CATALOG } from './workbench/catalog';
import { GalleryView } from './workbench/GalleryView';
import { COMPONENT_GUIDES } from './workbench/guides';
import { UI_COPY, type Locale } from './workbench/i18n';
import type { ComponentGroup } from './workbench/types';

const RecipesView = lazy(() =>
  import('./workbench/RecipesView').then((m) => ({ default: m.RecipesView })),
);
const TaxonomyView = lazy(() =>
  import('./workbench/TaxonomyView').then((m) => ({ default: m.TaxonomyView })),
);
const ThemeTokenStudio = lazy(() =>
  import('./workbench/ThemeStudio').then((m) => ({ default: m.ThemeTokenStudio })),
);
const ProtocolSandboxView = lazy(() =>
  import('./workbench/ProtocolSandboxView').then((m) => ({ default: m.ProtocolSandboxView })),
);

const LOCALE_KEY = 'mosaic-ui-locale-v1';
const GROUPS: readonly ComponentGroup[] = ['Actions', 'Inputs', 'Overlays', 'Feedback', 'Data'];

type WorkspaceTab = 'components' | 'interfaces' | 'taxonomy' | 'studio' | 'protocol';
type SurfaceTheme = 'light' | 'dark';

function loadLocale(): Locale {
  try {
    const raw = localStorage.getItem(LOCALE_KEY);
    return raw === 'en' ? 'en' : 'vi';
  } catch {
    return 'vi';
  }
}

function PlaygroundHost({
  spec,
  locale,
  surface,
  customStyle,
  stageMode,
  onSurfaceChange,
  onCopyCode,
}: {
  spec: (typeof COMPONENT_CATALOG)[number];
  locale: Locale;
  surface: SurfaceTheme;
  customStyle: CSSProperties;
  stageMode: 'preview' | 'code';
  onSurfaceChange: (val: SurfaceTheme) => void;
  onCopyCode: (code: string) => void;
}) {
  const t = UI_COPY[locale];
  const playground = spec.renderPlayground();

  return (
    <section className="wb-stage-wrap" aria-label={`${spec.name} playground`}>
      {stageMode === 'preview' ? (
        <>
          <div className="wb-theme-row">
            <div className="wb-theme-controls">
              <SegmentedControl
                ariaLabel="Preview surface"
                size="sm"
                value={surface}
                onChange={onSurfaceChange}
                options={[
                  { value: 'light', label: t.surfaceLight },
                  { value: 'dark', label: t.surfaceDark },
                ]}
              />
            </div>
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
              {t.portalHint}
            </span>
          </div>
          <div className="wb-stage-canvas" data-surface={surface} style={customStyle}>
            <div className="wb-stage-canvas__inner">{playground.stage}</div>
          </div>
          <div className="wb-controls-strip">{playground.controls}</div>
        </>
      ) : (
        <>
          <div className="wb-stage-bar">
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
              {t.codeHint}
            </span>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Copy size={14} />}
              onClick={() => onCopyCode(playground.code)}
            >
              {t.copyCode}
            </Button>
          </div>
          <pre className="wb-code-block">
            <code>{playground.code}</code>
          </pre>
        </>
      )}
    </section>
  );
}

function WorkbenchShell() {
  const [locale, setLocale] = useState<Locale>(() => loadLocale());
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('components');
  const [activeId, setActiveId] = useState<string>('all');
  const [surface, setSurface] = useState<SurfaceTheme>('light');
  const [customHex, setCustomHex] = useState('#1d4ed8');
  const [radiusPx, setRadiusPx] = useState(8);
  const [stageMode, setStageMode] = useState<'preview' | 'code'>('preview');
  const [cmdOpen, setCmdOpen] = useState(false);
  const { pushToast } = useToast();

  const t = UI_COPY[locale];

  useEffect(() => {
    try {
      localStorage.setItem(LOCALE_KEY, locale);
    } catch {
      // Ignore storage errors
    }
  }, [locale]);

  useHotkeys([
    {
      combo: 'mod+k',
      allowInInputs: true,
      handler: () => setCmdOpen((prev) => !prev),
    },
  ]);

  const activeSpec = useMemo(
    () => COMPONENT_CATALOG.find((c) => c.id === activeId) ?? COMPONENT_CATALOG[0],
    [activeId]
  );

  const activeGuide = COMPONENT_GUIDES[activeSpec.id];

  const customTokenStyle = useMemo(
    () =>
      ({
        '--accent': customHex,
        '--accent-hover': customHex,
        '--accent-text': surface === 'light' ? customHex : '#93c5fd',
        '--radius-sm': `${Math.max(2, radiusPx - 2)}px`,
        '--radius-md': `${radiusPx}px`,
        '--radius-lg': `${radiusPx + 4}px`,
      }) as CSSProperties,
    [customHex, radiusPx, surface]
  );

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      pushToast({
        tone: 'success',
        title: locale === 'vi' ? 'Đã sao chép mã' : 'Copied TSX snippet',
        description: `${activeSpec.name}`,
      });
    } catch {
      pushToast({
        tone: 'warning',
        title: locale === 'vi' ? 'Không thể truy cập clipboard' : 'Clipboard unavailable',
        description: code.slice(0, 60),
      });
    }
  };

  const paletteCommands: CommandEntry[] = useMemo(
    () => [
      {
        id: 'mode-components',
        label: t.navComponents,
        group: 'Workspace',
        onSelect: () => setWorkspaceTab('components'),
      },
      {
        id: 'mode-interfaces',
        label: t.navInterfaces,
        group: 'Workspace',
        onSelect: () => setWorkspaceTab('interfaces'),
      },
      {
        id: 'mode-taxonomy',
        label: t.navTaxonomy,
        group: 'Workspace',
        onSelect: () => setWorkspaceTab('taxonomy'),
      },
      {
        id: 'mode-studio',
        label: t.navTokens,
        group: 'Workspace',
        onSelect: () => setWorkspaceTab('studio'),
      },
      {
        id: 'mode-protocol',
        label: t.navProtocol,
        group: 'Workspace',
        onSelect: () => setWorkspaceTab('protocol'),
      },
      {
        id: 'nav-all-gallery',
        label: locale === 'vi' ? 'Tất cả component (Tổng quan)' : 'All components (Overview)',
        group: 'Workspace',
        onSelect: () => {
          setWorkspaceTab('components');
          setActiveId('all');
        },
      },
      ...COMPONENT_CATALOG.map((spec) => ({
        id: `nav-${spec.id}`,
        label: spec.name,
        group: t.groups[spec.group],
        onSelect: () => {
          setWorkspaceTab('components');
          setActiveId(spec.id);
        },
      })),
    ],
    [t]
  );

  return (
    <MosaicI18nProvider locale={locale}>
      <div className="wb-shell">
      <header className="wb-header">
        <div className="wb-header__inner">
          <a
            href="#top"
            className="wb-brand"
            onClick={(e) => {
              e.preventDefault();
              setWorkspaceTab('components');
              setActiveId('all');
            }}
          >
            <span className="wb-brand__name">Mosaic UI</span>
            <span className="wb-brand__meta tabular-nums">
              {t.brandMetaCatalog(COMPONENT_CATALOG.length)}
            </span>
          </a>

          <div className="wb-header__actions">
            <SegmentedControl
              ariaLabel="Workspace view"
              size="sm"
              value={workspaceTab}
              onChange={setWorkspaceTab}
              options={[
                { value: 'components', label: t.navComponents },
                { value: 'interfaces', label: t.navInterfaces },
                { value: 'taxonomy', label: t.navTaxonomy },
                { value: 'studio', label: t.navTokens },
                { value: 'protocol', label: t.navProtocol },
              ]}
            />

            <SegmentedControl
              ariaLabel="Language"
              size="sm"
              value={locale}
              onChange={setLocale}
              options={[
                { value: 'vi', label: 'VI' },
                { value: 'en', label: 'EN' },
              ]}
            />

            <button
              type="button"
              className="wb-cmd-trigger"
              aria-label="Open command palette"
              onClick={() => setCmdOpen(true)}
            >
              <Search size={14} aria-hidden="true" />
              <span className="wb-cmd-trigger__label">{t.jumpLabel}</span>
              <span className="wb-kbd">Ctrl K</span>
            </button>
          </div>
        </div>
      </header>

      {workspaceTab === 'interfaces' ? (
        <div style={{ maxWidth: 1360, width: '100%', margin: '0 auto', padding: '28px 24px 56px' }}>
          <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'flex-end' }}>
            <SegmentedControl
              ariaLabel="Interfaces surface"
              size="sm"
              value={surface}
              onChange={setSurface}
              options={[
                { value: 'light', label: t.surfaceLight },
                { value: 'dark', label: t.surfaceDark },
              ]}
            />
          </div>
          <div
            data-surface={surface}
            style={{
              ...customTokenStyle,
              backgroundColor: 'var(--bg-page)',
              color: 'var(--text-primary)',
              padding: 24,
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <Suspense fallback={<Skeleton height={180} />}>
              <RecipesView />
            </Suspense>
          </div>
        </div>
      ) : workspaceTab === 'taxonomy' ? (
        <div style={{ maxWidth: 1240, width: '100%', margin: '0 auto', padding: '28px 24px 56px' }}>
          <Suspense fallback={<Skeleton height={180} />}>
            <TaxonomyView
              locale={locale}
              onSelectComponent={(id) => {
                setActiveId(id);
                setWorkspaceTab('components');
              }}
            />
          </Suspense>
        </div>
      ) : workspaceTab === 'studio' ? (
        <div style={{ maxWidth: 1120, width: '100%', margin: '0 auto', padding: '28px 24px 56px' }}>
          <div className="wb-title-block" style={{ marginBottom: 24 }}>
            <div>
              <h1 className="wb-h1">Token Studio</h1>
              <p className="wb-summary">
                {locale === 'vi'
                  ? 'Tinh chỉnh màu thương hiệu, độ tương phản WCAG và bo góc rồi xuất trực tiếp CSS tokens.'
                  : 'Tune brand accent, surface contrast, and corner radius, then export CSS tokens for your app.'}
              </p>
            </div>
          </div>
          <Suspense fallback={<Skeleton height={180} />}>
            <ThemeTokenStudio
              surface={surface}
              onSurfaceChange={setSurface}
              radiusPx={radiusPx}
              onRadiusPxChange={setRadiusPx}
              customHex={customHex}
              onCustomHexChange={setCustomHex}
            />
          </Suspense>
        </div>
      ) : workspaceTab === 'protocol' ? (
        <div style={{ maxWidth: 1240, width: '100%', margin: '0 auto', padding: '28px 24px 56px' }}>
          <Suspense fallback={<Skeleton height={240} />}>
            <ProtocolSandboxView
              locale={locale}
              surface={surface}
              onSurfaceChange={setSurface}
              customStyle={customTokenStyle}
            />
          </Suspense>
        </div>
      ) : (
        <div className="wb-layout">
          <nav className="wb-sidebar" aria-label="Component directory">
            <div className="wb-nav-group">
              <button
                type="button"
                className={`wb-nav-item ${activeId === 'all' ? 'wb-nav-item--active' : ''}`.trim()}
                aria-current={activeId === 'all' ? 'page' : undefined}
                onClick={() => setActiveId('all')}
              >
                <span>{locale === 'vi' ? 'Tất cả component' : 'All components'}</span>
              </button>
            </div>
            {GROUPS.map((group) => {
              const items = COMPONENT_CATALOG.filter((c) => c.group === group);
              return (
                <div key={group} className="wb-nav-group">
                  <div className="wb-nav-group__title">{t.groups[group]}</div>
                  {items.map((item) => {
                    const active = item.id === activeId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`wb-nav-item ${active ? 'wb-nav-item--active' : ''}`.trim()}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => setActiveId(item.id)}
                      >
                        <span>{item.name}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </nav>

          <main className="wb-main">
            <div className="wb-mobile-nav">
              <Select
                label="Component"
                value={activeId}
                onChange={setActiveId}
                options={[
                  {
                    value: 'all',
                    label: locale === 'vi' ? 'Tất cả component (Tổng quan)' : 'All components (Overview)',
                  },
                  ...COMPONENT_CATALOG.map((c) => ({
                    value: c.id,
                    label: `${t.groups[c.group]}: ${c.name}`,
                  })),
                ]}
              />
            </div>

            {activeId === 'all' ? (
              <GalleryView
                locale={locale}
                surface={surface}
                onSurfaceChange={setSurface}
                customStyle={customTokenStyle}
                onInspect={(id) => setActiveId(id)}
              />
            ) : (
              <>
                <div className="wb-title-block">
                  <div>
                    <h1 className="wb-h1">{activeSpec.name}</h1>
                    <p className="wb-summary">
                      {activeGuide ? activeGuide[locale].summary : activeSpec.summary}
                    </p>
                  </div>
                  <SegmentedControl
                    ariaLabel="Stage view mode"
                    size="sm"
                    value={stageMode}
                    onChange={setStageMode}
                    options={[
                      { value: 'preview', label: t.previewMode },
                      { value: 'code', label: t.codeMode },
                    ]}
                  />
                </div>

                <PlaygroundHost
                  key={activeSpec.id}
                  spec={activeSpec}
                  locale={locale}
                  surface={surface}
                  customStyle={customTokenStyle}
                  stageMode={stageMode}
                  onSurfaceChange={setSurface}
                  onCopyCode={copyCode}
                />

                {activeGuide && (
                  <section className="wb-section" aria-labelledby="guide-heading">
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
                      <h2 id="guide-heading" className="wb-section__title">
                        {t.usageGuideTitle}
                      </h2>
                      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
                        {t.sourceFileLabel}: <code>{activeGuide.sourcePath}</code>
                      </span>
                    </div>
                    <div className="wb-guide-grid">
                      <div className="wb-guide-item">
                        <span className="wb-guide-item__label">{t.whenToUse}</span>
                        <p className="wb-guide-item__text">{activeGuide[locale].whenToUse}</p>
                      </div>
                      <div className="wb-guide-item">
                        <span className="wb-guide-item__label">{t.avoidWhen}</span>
                        <p className="wb-guide-item__text">{activeGuide[locale].whenNotToUse}</p>
                      </div>
                      <div className="wb-guide-item">
                        <span className="wb-guide-item__label">{t.keyboardA11y}</span>
                        <p className="wb-guide-item__text">{activeGuide[locale].a11y}</p>
                      </div>
                    </div>
                  </section>
                )}

                <section className="wb-section" aria-labelledby="props-heading">
                  <h2 id="props-heading" className="wb-section__title">
                    {t.propsTitle}
                  </h2>
                  <div style={{ overflowX: 'auto' }}>
                    <table className="wb-props-table">
                      <thead>
                        <tr>
                          <th>{t.propCol}</th>
                          <th>{t.typeCol}</th>
                          <th>{t.defaultCol}</th>
                          <th>{t.descCol}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeSpec.propsDoc.map((item) => (
                          <tr key={item.prop}>
                            <td>
                              <span className="wb-mono-pill">{item.prop}</span>
                            </td>
                            <td>
                              <code style={{ fontSize: 'var(--text-sm)' }}>{item.type}</code>
                            </td>
                            <td>
                              <code style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
                                {item.defaultVal}
                              </code>
                            </td>
                            <td style={{ color: 'var(--text-muted)' }}>{item.description}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}
          </main>
        </div>
      )}

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        commands={paletteCommands}
      />
      </div>
    </MosaicI18nProvider>
  );
}

function CaptureStage({ captureId }: { captureId: string }) {
  const spec = COMPONENT_CATALOG.find((c) => c.id === captureId);
  if (captureId.startsWith('recipe-')) {
    const recipeId = captureId.replace(/^recipe-/, '') as 'operations' | 'workspace' | 'release' | 'settings';
    return (
      <div
        data-capture-stage={captureId}
        style={{
          padding: 24,
          background: 'var(--bg-canvas)',
          minHeight: '100vh',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <Suspense fallback={<Skeleton height={180} />}>
            <RecipesView initialRecipe={recipeId} captureOnly />
          </Suspense>
        </div>
      </div>
    );
  }

  if (captureId === 'form' || captureId === 'form-validation') {
    return (
      <div
        style={{
          padding: 24,
          background: 'var(--bg-canvas)',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          boxSizing: 'border-box',
        }}
      >
        <div
          data-capture-stage={captureId}
          className="wb-stage-canvas"
          data-surface="light"
          style={{ width: '100%', maxWidth: 880 }}
        >
          <div className="wb-stage-canvas__inner" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <FormErrorSummary
              errors={[
                { fieldId: 'cap-svc', label: 'Service slug', message: 'Use lowercase letters, numbers, or hyphens.' },
                { fieldId: 'cap-reg', label: 'Primary region', message: 'Select a deployment target region.' },
              ]}
            />
            <Fieldset legend="Release target" description="Validated accessible controls">
              <Field label="Service slug" htmlFor="cap-svc" required error="Use lowercase letters, numbers, or hyphens.">
                <TextField id="cap-svc" defaultValue="API_BAD!" />
              </Field>
              <Field label="Primary region" htmlFor="cap-reg" required>
                <Select
                  id="cap-reg"
                  ariaLabel="Primary region"
                  options={[
                    { value: 'ap', label: 'AP Southeast' },
                    { value: 'us', label: 'US East' },
                  ]}
                  defaultValue="ap"
                />
              </Field>
              <Switch label="Canary rollout" defaultChecked />
            </Fieldset>
          </div>
        </div>
      </div>
    );
  }

  if (captureId === 'protocol' || captureId === 'protocol-host') {
    return (
      <div
        style={{
          padding: 24,
          background: 'var(--bg-canvas)',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          boxSizing: 'border-box',
        }}
      >
        <div
          data-capture-stage={captureId}
          className="wb-stage-canvas"
          data-surface="dark"
          style={{ width: '100%', maxWidth: 880 }}
        >
          <div className="wb-stage-canvas__inner">
            <MosaicRenderer
              node={{
                type: 'Stack',
                props: { gap: 12 },
                children: [
                  {
                    type: 'Grid',
                    props: { columns: 2, gap: 12 },
                    children: [
                      { type: 'StatCard', props: { label: 'Protocol Nodes', value: '34', delta: 'Schema v7', trend: 'up' } },
                      { type: 'StatCard', props: { label: 'A11y Score', value: '100%', delta: '0 violations', trend: 'up' } },
                    ],
                  },
                  {
                    type: 'Tabs',
                    props: {
                      ariaLabel: 'Deployment tabs',
                      items: [
                        { id: 'plan', label: 'Execution Plan', content: 'Validated JSON protocol stream active.' },
                        { id: 'audit', label: 'Security', content: 'ReDoS + origin isolation enforced.' },
                      ],
                    },
                  },
                ],
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  if (!spec) {
    return <div data-capture-missing={captureId}>Unknown capture id: {captureId}</div>;
  }

  const playground = spec.renderPlayground();
  return (
    <div
      style={{
        padding: 24,
        background: 'var(--bg-canvas)',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        boxSizing: 'border-box',
      }}
    >
      <div
        data-capture-stage={spec.id}
        className="wb-stage-canvas"
        data-surface="light"
        style={{ width: '100%', maxWidth: 880 }}
      >
        <div className="wb-stage-canvas__inner">{playground.stage}</div>
      </div>
    </div>
  );
}

export function App() {
  const captureId =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('capture') : null;

  return (
    <TooltipProvider>
      <ToastProvider>
        <ConfirmProvider>
          {captureId ? <CaptureStage captureId={captureId} /> : <WorkbenchShell />}
        </ConfirmProvider>
      </ToastProvider>
    </TooltipProvider>
  );
}

export default App;
