/// <reference types="vitest/config" />
import { copyFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * BASE_PATH is set by the GitHub Pages workflow (e.g. "/Steam-game1/").
 * Locally the app is served from "/".
 */
const base = process.env.BASE_PATH ?? '/';

/**
 * GitHub Pages serves 404.html for unknown paths. A copy of index.html lets
 * deep links like /anime boot the SPA, which then routes client-side.
 */
function spaFallback(): Plugin {
  return {
    name: 'spa-404-fallback',
    apply: 'build',
    closeBundle() {
      const dist = resolve(fileURLToPath(new URL('.', import.meta.url)), 'dist');
      copyFileSync(resolve(dist, 'index.html'), resolve(dist, '404.html'));
    },
  };
}

/**
 * Lists every built file in asset-manifest.json so the service worker can
 * keep all pages (including lazily loaded ones) available offline.
 */
function assetManifest(): Plugin {
  return {
    name: 'asset-manifest',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = Object.keys(bundle).filter((name) => name.startsWith('assets/')).sort();
      this.emitFile({ type: 'asset', fileName: 'asset-manifest.json', source: JSON.stringify({ files }) });
    },
  };
}

export default defineConfig(({ command }) => ({
  base,
  define: { __BUILD_ID__: JSON.stringify(command === 'build' ? Date.now().toString(36) : 'dev') },
  plugins: [react(), tailwindcss(), spaFallback(), assetManifest()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules\/(react|react-dom|react-router|scheduler)\//.test(id)) return 'react';
          if (id.includes('node_modules/lucide-react')) return 'icons';
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'api/**/*.test.ts'],
    setupFiles: ['src/test/setup.ts'],
  },
}));
