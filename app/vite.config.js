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