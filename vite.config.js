import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const REWRITE_PATHS = new Set(['/admin.html', '/teacher.html', '/student.html']);

function legacyHtmlAliasPlugin() {
  return {
    name: 'legacy-html-alias-rewrite',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const cleanUrl = (req.url || '').split('?')[0];
        if (REWRITE_PATHS.has(cleanUrl)) {
          req.url = '/index.html';
        }
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const cleanUrl = (req.url || '').split('?')[0];
        if (REWRITE_PATHS.has(cleanUrl)) {
          req.url = '/index.html';
        }
        next();
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), legacyHtmlAliasPlugin()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
});
