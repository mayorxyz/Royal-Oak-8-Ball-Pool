import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          // Inject the full built asset list into the service worker precache manifest
          // so the installed PWA works offline immediately after installation.
          const swPath = path.join(distDir, 'sw.js');
          if (fs.existsSync(distDir) && fs.existsSync(swPath)) {
            const skipDirs = ['assets/aistudio/', 'src/'];
            const files: string[] = [];
            const walk = (dir: string, prefix = '') => {
              for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
                const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
                const full = path.join(dir, entry.name);
                if (entry.isDirectory()) {
                  if (skipDirs.some((skip) => `${rel}/` === skip || `${rel}/`.startsWith(skip))) {
                    continue;
                  }
                  walk(full, rel);
                } else if (entry.isFile() && rel !== 'sw.js') {
                  files.push(`/${rel}`);
                }
              }
            };
            walk(distDir);
            const swSrc = fs.readFileSync(swPath, 'utf8');
            const injected = swSrc.replace(
              'self.__PRECACHE_MANIFEST__',
              JSON.stringify(files)
            );
            fs.writeFileSync(swPath, injected);
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
