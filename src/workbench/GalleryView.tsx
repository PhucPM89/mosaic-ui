import { useMemo, useState, type CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button, SearchInput, SegmentedControl } from '../components/ui';
import { COMPONENT_CATALOG } from './catalog';
import { COMPONENT_GUIDES } from './guides';
import { UI_COPY, type Locale } from './i18n';
import type { ComponentGroup } from './types';

function GalleryTile({
  spec,
  locale,
  surface,
  customStyle,
  onInspect,
}: {
  spec: (typeof COMPONENT_CATALOG)[number];
  locale: Locale;
  surface: 'light' | 'dark';
  customStyle: CSSProperties;
  onInspect: (id: string) => void;
}) {
  const playground = spec.renderPlayground();
  const guide = COMPONENT_GUIDES[spec.id];

  return (
    <article className="wb-gallery-card">
      <div className="wb-gallery-card__head">
        <div>
          <h2 className="wb-gallery-card__title">{spec.name}</h2>
          <p className="wb-gallery-card__summary">
            {guide ? guide[locale].summary : spec.summary}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          rightIcon={<ArrowRight size={14} />}
          onClick={() => onInspect(spec.id)}
        >
          {locale === 'vi' ? 'Chi tiết' : 'Inspect'}
        </Button>
      </div>

      <div className="wb-gallery-card__stage" data-surface={surface} style={customStyle}>
        {playground.stage}
      </div>

      {guide && (
        <div className="wb-gallery-card__foot">
          <code>{guide.sourcePath}</code>
        </div>
      )}
    </article>
  );
}

export function GalleryView({
  locale,
  surface,
  onSurfaceChange,
  customStyle,
  onInspect,
}: {
  locale: Locale;
  surface: 'light' | 'dark';
  onSurfaceChange: (s: 'light' | 'dark') => void;
  customStyle: CSSProperties;
  onInspect: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<'all' | ComponentGroup>('all');
  const t = UI_COPY[locale];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMPONENT_CATALOG.filter((spec) => {
      if (groupFilter !== 'all' && spec.group !== groupFilter) return false;
      if (!q) return true;
      const guideText = COMPONENT_GUIDES[spec.id]?.[locale].summary ?? spec.summary;
      return (
        spec.name.toLowerCase().includes(q) ||
        guideText.toLowerCase().includes(q) ||
        spec.group.toLowerCase().includes(q)
      );
    });
  }, [groupFilter, locale, query]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="wb-title-block">
        <div>
          <h1 className="wb-h1">
            {locale === 'vi'
              ? 'Toàn bộ Component trực quan'
              : 'All Interactive Components'}
          </h1>
          <p className="wb-summary">
            {locale === 'vi'
              ? `Xem trực tiếp ${COMPONENT_CATALOG.length} nhóm thành phần ngay khi mở dự án. Bấm "Chi tiết" để xem hướng dẫn sử dụng, props và thử nghiệm tương tác.`
              : `Inspect all ${COMPONENT_CATALOG.length} component modules live on launch. Open any tile for usage rules, props, and interactive playground.`}
          </p>
        </div>

        <SegmentedControl
          ariaLabel="Gallery preview surface"
          size="sm"
          value={surface}
          onChange={onSurfaceChange}
          options={[
            { value: 'light', label: t.surfaceLight },
            { value: 'dark', label: t.surfaceDark },
          ]}
        />
      </div>

      <div className="wb-gallery-filters">
        <div style={{ flex: '1 1 240px', maxWidth: 320 }}>
          <SearchInput
            ariaLabel={locale === 'vi' ? 'Lọc component' : 'Filter components'}
            placeholder={locale === 'vi' ? 'Tìm tên hoặc mô tả component...' : 'Filter by name or behavior...'}
            value={query}
            onChange={setQuery}
          />
        </div>

        <SegmentedControl
          ariaLabel="Component group filter"
          size="sm"
          value={groupFilter}
          onChange={setGroupFilter}
          options={[
            { value: 'all', label: locale === 'vi' ? 'Tất cả' : 'All' },
            { value: 'Actions', label: t.groups.Actions },
            { value: 'Inputs', label: t.groups.Inputs },
            { value: 'Overlays', label: t.groups.Overlays },
            { value: 'Feedback', label: t.groups.Feedback },
            { value: 'Data', label: t.groups.Data },
          ]}
        />
      </div>

      <div className="wb-gallery-grid">
        {filtered.map((spec) => (
          <GalleryTile
            key={spec.id}
            spec={spec}
            locale={locale}
            surface={surface}
            customStyle={customStyle}
            onInspect={onInspect}
          />
        ))}
      </div>
    </div>
  );
}
