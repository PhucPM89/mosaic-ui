import * as React from 'react';
import * as ReactJsxRuntime from 'react/jsx-runtime';
import * as ReactDOM from 'react-dom';
import * as ReactDOMClient from 'react-dom/client';
import * as LucideReact from 'lucide-react';

declare global {
  interface Window {
    __MOSAIC_VENDOR__: Record<string, unknown>;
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
