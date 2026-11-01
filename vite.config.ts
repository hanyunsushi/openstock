import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { microfrontendCssScopePlugin } from './scripts/microfrontend-css-scope.mjs';

const embedded = process.env.OPENSTOCK_MICROFRONTEND === '1';
const assetBase = embedded ? process.env.CONSOLE_MFE_ASSET_BASE || '/apps/openstock/microfrontend/' : '/';

export default defineConfig({
    base: assetBase,
    plugins: [react(), microfrontendCssScopePlugin('openstock')],
    resolve: { alias: [
        {find:'next/link',replacement:fileURLToPath(new URL('./microfrontend/navigation.tsx',import.meta.url))},
        {find:'next/navigation',replacement:fileURLToPath(new URL('./microfrontend/navigation.tsx',import.meta.url))},
        {find:'next/image',replacement:fileURLToPath(new URL('./microfrontend/image.tsx',import.meta.url))},
        ...['auth','profile','watchlist','binance','alert','finnhub'].map(name=>({find:`@/lib/actions/${name}.actions`,replacement:fileURLToPath(new URL('./microfrontend/actions.ts',import.meta.url))})),
        {find:'@',replacement:fileURLToPath(new URL('./',import.meta.url))},
    ] },
    define: { __APP_VERSION__: JSON.stringify(`v${process.env.npm_package_version || '0.1.0'}`), 'process.env.NODE_ENV':JSON.stringify('production'), 'process.env.NEXT_PUBLIC_OPENSTOCK_DATA_MODE':JSON.stringify(process.env.NEXT_PUBLIC_OPENSTOCK_DATA_MODE||'cached') },
    build: embedded
        ? {
            lib: { entry: 'microfrontend/entry.tsx', formats: ['es'], fileName: () => 'openstock-microfrontend.js', cssFileName: 'openstock' },
            rollupOptions: { output: { chunkFileNames: '[name]-[hash].js' } },
            outDir: process.env.CONSOLE_MFE_OUT_DIR || 'dist/microfrontend',
            emptyOutDir: true,
        }
        : { outDir: 'dist/microfrontend-preview', emptyOutDir: true },
    server: {
        host: '127.0.0.1',
        port: 5176,
        strictPort: true,
        proxy: { '/api/openstock': { target: 'http://127.0.0.1:3000', rewrite: path => path.replace(/^\/api\/openstock/, '/api') } },
    },
});
