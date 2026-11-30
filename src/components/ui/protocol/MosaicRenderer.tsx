'use client';
import { coreProtocolPlugin, createMosaicRenderer, type MosaicRendererProps } from './core';
import { agentProtocolPlugin, dataProtocolPlugin, formProtocolPlugin } from './plugins';

export type { MosaicRendererProps };

const MosaicRendererImpl = createMosaicRenderer({
  ...coreProtocolPlugin,
  ...dataProtocolPlugin,
  ...formProtocolPlugin,
  ...agentProtocolPlugin,
});

/**
 * Full-featured Generative UI Protocol Renderer assembling core, data, form, and agent plugins.
 * For ultra-light bundles (< 16 KB gzip), import `MosaicCoreRenderer` from `mosaic-ui-react/protocol/core`.
 */
export function MosaicRenderer(props: MosaicRendererProps) {
  return <MosaicRendererImpl {...props} />;
}
