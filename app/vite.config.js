import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import electron from 'vite-plugin-electron';
import renderer from 'vite-plugin-electron-renderer';

export default defineConfig({
    plugins: [
        react(),
        electron([
            {
                entry: 'electron/main.js',
                onstart(options) {
                    options.startup();
                },
                vite: {
                    build: {
                        outDir: 'dist-electron/electron',
                        lib: {
                            entry: 'electron/main.js',
                            formats: ['cjs'],
                        },
                        rollupOptions: {
                            external: ['electron', 'electron-updater'],
                            output: {
                                format: 'cjs',
                                entryFileNames: '[name].js',
                            },
                        },
                    },
                },
            },
            {
                entry: 'electron/preload.js',
                onstart(options) {
                    options.reload();
                },
                vite: {
                    build: {
                        outDir: 'dist-electron/electron',
                        lib: {
                            entry: 'electron/preload.js',
                            formats: ['cjs'],
                        },
                        rollupOptions: {
                            external: ['electron'],
                            output: {
                                format: 'cjs',
                                entryFileNames: '[name].js',
                            },
                        },
                    },
                },
            },
        ]),
        renderer(),
        {
            name: 'electron-html-fix',
            enforce: 'post',
            transformIndexHtml: {
                order: 'post',
                handler(html) {
                    let result = html;
                    result = result.replace(/ crossorigin(?:="[^"]*")?/g, '');
                    result = result.replace(/ type="module"/g, '');
                    const scriptMatch = result.match(/<script[^>]*src="[^"]*"[^>]*><\/script>/);
                    if (scriptMatch) {
                        result = result.replace(scriptMatch[0], '');
                        result = result.replace('</body>', `  ${scriptMatch[0]}\n</body>`);
                    }
                    return result;
                },
            },
        },
    ],
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        modulePreload: false,
        rollupOptions: {
            output: {
                format: 'iife',
                entryFileNames: 'assets/[name]-[hash].js',
                chunkFileNames: 'assets/[name]-[hash].js',
                assetFileNames: 'assets/[name]-[hash].[ext]',
                inlineDynamicImports: true,
            },
        },
    },
    base: './',
});