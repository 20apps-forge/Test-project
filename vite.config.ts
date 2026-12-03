import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const EXCLUDED_ASSET_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.mts',
  '.cts',
  '.d.ts',
  '.map',
  '.md',
]);

function isDeployableStaticAsset(srcPath: string): boolean {
  const stat = fs.statSync(srcPath);
  if (stat.isDirectory()) {
    return true;
  }
  const baseName = path.basename(srcPath);
  if (baseName === '.gitkeep' || baseName.startsWith('.')) {
    return false;
  }
  const ext = path.extname(baseName).toLowerCase();
  return !EXCLUDED_ASSET_EXTENSIONS.has(ext);
}

function pruneEmptyDirectories(dirPath: string): void {
  if (!fs.existsSync(dirPath)) return;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      pruneEmptyDirectories(path.join(dirPath, entry.name));
    }
  }
  if (fs.readdirSync(dirPath).length === 0) {
    fs.rmdirSync(dirPath);
  }
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies deployable media assets from src/assets and src/globalAsset into dist/
      // so root-relative URLs like "/src/globalAsset/..." resolve cleanly on Cloudflare Pages,
      // while filtering out TypeScript source/test/.gitkeep files and internal reference uploads.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(ROOT_DIR, 'dist');
          if (!fs.existsSync(distDir)) {
            return;
          }

          for (const folder of ['assets', 'globalAsset']) {
            const srcFolder = path.resolve(ROOT_DIR, 'src', folder);
            const distFolder = path.resolve(distDir, 'src', folder);
            if (fs.existsSync(srcFolder)) {
              fs.cpSync(srcFolder, distFolder, {
                recursive: true,
                force: true,
                filter: isDeployableStaticAsset,
              });
              pruneEmptyDirectories(distFolder);
            }
          }

          // Copy self-contained page assets from src/pages/{entry,trg}/<Page>/assets
          for (const group of ['entry', 'trg']) {
            const groupDir = path.resolve(ROOT_DIR, 'src', 'pages', group);
            if (!fs.existsSync(groupDir)) continue;
            for (const entry of fs.readdirSync(groupDir, { withFileTypes: true })) {
              if (!entry.isDirectory()) continue;
              const srcAssets = path.join(groupDir, entry.name, 'assets');
              const distAssets = path.resolve(
                distDir,
                'src',
                'pages',
                group,
                entry.name,
                'assets'
              );
              if (fs.existsSync(srcAssets)) {
                fs.cpSync(srcAssets, distAssets, {
                  recursive: true,
                  force: true,
                  filter: isDeployableStaticAsset,
                });
                pruneEmptyDirectories(distAssets);
              }
            }
          }

          // Keep public/assets/aistudio untouched on disk, but never publish reference uploads to dist/
          const distAiStudioDir = path.resolve(distDir, 'assets', 'aistudio');
          if (fs.existsSync(distAiStudioDir)) {
            fs.rmSync(distAiStudioDir, { recursive: true, force: true });
          }
        },
      },
    ],
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/')) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
            return undefined;
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': ROOT_DIR,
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
