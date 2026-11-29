import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist-lib',
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: {
      entry: {
        'mosaic-ui': resolve(__dirname, 'src/lib.ts'),
        button: resolve(__dirname, 'src/subpaths/button.ts'),
        'data-table': resolve(__dirname, 'src/subpaths/data-table.ts'),
        agent: resolve(__dirname, 'src/subpaths/agent.ts'),
        actions: resolve(__dirname, 'src/subpaths/actions.ts'),
        inputs: resolve(__dirname, 'src/subpaths/inputs.ts'),
        navigation: resolve(__dirname, 'src/subpaths/navigation.ts'),
        overlays: resolve(__dirname, 'src/subpaths/overlays.ts'),
        feedback: resolve(__dirname, 'src/subpaths/feedback.ts'),
        data: resolve(__dirname, 'src/subpaths/data.ts'),
        layout: resolve(__dirname, 'src/subpaths/layout.ts'),
        primitives: resolve(__dirname, 'src/subpaths/primitives.ts'),
      },
      name: 'MosaicUI',
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime', 'lucide-react'],
      output: {
        banner: "'use client';",
        assetFileNames: (assetInfo) =>
          assetInfo.name?.endsWith('.css') ? 'styles.css' : 'assets/[name]-[hash][extname]',
      },
    },
  },
});
