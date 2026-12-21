import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Üretim derlemesine CSP ekler (dev sunucusu inline betik gerektirir, orada eklenmez).
function csp(env) {
  let origin = '';
  try { origin = new URL(env.VITE_SUPABASE_URL).origin; } catch { /* tanımsız */ }
  const content = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self' ${origin} https://*.supabase.co`.trim(),
    "object-src 'none'",
    "base-uri 'self'",
  ].join('; ');
  return {
    name: 'ucler-csp',
    transformIndexHtml(html, ctx) {
      if (ctx.server) return html;
      return html.replace('<!--CSP-->', `<meta http-equiv="Content-Security-Policy" content="${content}" />`);
    },
  };
}

// file:// altında modül betikleri ve crossorigin sorun çıkarır: klasik (iife) betik + body sonu.
function classicScript() {
  return {
    name: 'ucler-classic-script',
    enforce: 'post',
    transformIndexHtml(html, ctx) {
      if (ctx.server) return html;
      const m = html.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/);
      if (!m) return html;
      return html.replace(m[0], '').replace('</body>', `<script defer src="${m[1]}"></script></body>`)
        .replace(/ crossorigin/g, '');
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    base: './',
    plugins: [react(), csp(env), classicScript()],
    server: { port: 5173, strictPort: true },
    build: {
      outDir: 'dist', sourcemap: false, chunkSizeWarningLimit: 900,
      rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } },
    },
  };
});
