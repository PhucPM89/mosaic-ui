import * as React from 'react';
import * as ReactJsxRuntime from 'react/jsx-runtime';
import * as ReactDOM from 'react-dom';
import * as ReactDOMClient from 'react-dom/client';
import * as LucideReact from 'lucide-react';
import { buildSafeRuntimeProps, COMPONENT_FIXTURE_PRESETS } from './fixtures';

declare global {
  interface Window {
    __MOSAIC_VENDOR__: Record<string, unknown>;
    __MOSAIC_FIXTURES__: {
      COMPONENT_FIXTURE_PRESETS: typeof COMPONENT_FIXTURE_PRESETS;
      buildSafeRuntimeProps: typeof buildSafeRuntimeProps;
    };
  }
}

window.__MOSAIC_VENDOR__ = {
  react: React,
  'react/jsx-runtime': ReactJsxRuntime,
  'react/jsx-dev-runtime': ReactJsxRuntime,
  'react-dom': ReactDOM,
  'react-dom/client': ReactDOMClient,
  'lucide-react': LucideReact,
};

window.__MOSAIC_FIXTURES__ = {
  COMPONENT_FIXTURE_PRESETS,
  buildSafeRuntimeProps,
};
