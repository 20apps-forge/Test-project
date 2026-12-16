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

export function parseBuildFrameAncestors(raw: string | undefined): string[] {
  if (!raw || !raw.trim()) return [];
  let unwrapped = raw.trim();
  while (
    unwrapped.length >= 2 &&
    ((unwrapped.startsWith('"') && unwrapped.endsWith('"')) ||
      (unwrapped.startsWith("'") && unwrapped.endsWith("'")))
  ) {
    unwrapped = unwrapped.slice(1, -1).trim();
  }
  const validOrigins: string[] = [];
  for (const entry of unwrapped.split(/[\s,]+/)) {
    const trimmed = entry.trim().replace(/^["']+|["']+$/g, '');
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        if (!validOrigins.includes(parsed.origin)) {
          validOrigins.push(parsed.origin);
        }
      }
    } catch {
      // Ignore malformed origin tokens
    }
  }
  return validOrigins;
}

export function applyFrameAncestorsToHeaders(
  rawHeaders: string,
  rawEnv: string | undefined
): string {
  const frameOrigins = parseBuildFrameAncestors(rawEnv);
  if (frameOrigins.length === 0) {
    return rawHeaders;
  }
  return rawHeaders.replace(
    /^(\s*)X-Frame-Options:\s*SAMEORIGIN\s*$/m,
    `$1Content-Security-Policy: frame-ancestors 'self' ${frameOrigins.join(' ')}`
  );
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
        name: 'serve-dev-manage-tool',
        apply: 'serve',
        configureServer(server) {
          const manageDir = path.resolve(ROOT_DIR, 'manage');
          const mimeTypes: Record<string, string> = {
            '.html': 'text/html; charset=utf-8',
            '.js': 'application/javascript; charset=utf-8',
            '.css': 'text/css; charset=utf-8',
            '.json': 'application/json; charset=utf-8',
            '.svg': 'image/svg+xml',
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.webp': 'image/webp',
            '.ico': 'image/x-icon',
            '.woff': 'font/woff',
            '.woff2': 'font/woff2',
            '.map': 'application/json; charset=utf-8',
            '.txt': 'text/plain; charset=utf-8',
          };
          server.middlewares.use('/manage', (req, res, next) => {
            if (!fs.existsSync(manageDir)) {
              next();
              return;
            }
            const rawUrl = (req.url ?? '/').split('?')[0];
            const rel = rawUrl === '/' || rawUrl === '' ? 'index.html' : rawUrl.replace(/^\/+/, '');
            const target = path.resolve(manageDir, rel);
            if (
              target !== manageDir &&
              !target.startsWith(manageDir + path.sep)
            ) {
              res.statusCode = 403;
              res.end('Forbidden');
              return;
            }
            const filePath =
              fs.existsSync(target) && fs.statSync(target).isFile()
                ? target
                : path.join(manageDir, 'index.html');
            if (!fs.existsSync(filePath)) {
              next();
              return;
            }
            const ext = path.extname(filePath).toLowerCase();
            res.setHeader(
              'Content-Type',
              mimeTypes[ext] ?? 'application/octet-stream'
            );
            res.setHeader('Cache-Control', 'no-store');
            res.setHeader('X-Content-Type-Options', 'nosniff');
            res.end(fs.readFileSync(filePath));
          });

          const adminDistDir = path.resolve(ROOT_DIR, 'admin', 'dist');
          server.middlewares.use('/admin', (req, res) => {
            const origUrl = req.originalUrl ?? '';
            const queryIdx = origUrl.indexOf('?');
            const origPath = queryIdx >= 0 ? origUrl.slice(0, queryIdx) : origUrl;
            if (origPath === '/admin') {
              const query = queryIdx >= 0 ? origUrl.slice(queryIdx) : '';
              res.statusCode = 302;
              res.setHeader('Location', `/admin/${query}`);
              res.end();
              return;
            }
            if (!fs.existsSync(adminDistDir)) {
              res.statusCode = 503;
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              res.end(
                '<h1>Admin V2 not built</h1><p>Run <code>cd admin &amp;&amp; npm install &amp;&amp; npm run build</code> (or <code>npm run dev</code> inside <code>admin/</code>).</p>'
              );
              return;
            }
            const rawUrl = (req.url ?? '/').split('?')[0];
            const rel = rawUrl === '/' || rawUrl === '' ? 'index.html' : rawUrl.replace(/^\/+/, '');
            const target = path.resolve(adminDistDir, rel);
            if (
              target !== adminDistDir &&
              !target.startsWith(adminDistDir + path.sep)
            ) {
              res.statusCode = 403;
              res.end('Forbidden');
              return;
            }
            const hasFile =
              fs.existsSync(target) && fs.statSync(target).isFile();
            if (
              !hasFile &&
              (rel.startsWith('assets/') || path.extname(rel) !== '')
            ) {
              res.statusCode = 404;
              res.setHeader('Content-Type', 'text/plain; charset=utf-8');
              res.end('Asset not found');
              return;
            }
            const filePath = hasFile
              ? target
              : path.join(adminDistDir, 'index.html');
            if (!fs.existsSync(filePath)) {
              res.statusCode = 404;
              res.end('Not found');
              return;
            }
            const ext = path.extname(filePath).toLowerCase();
            res.setHeader(
              'Content-Type',
              mimeTypes[ext] ?? 'application/octet-stream'
            );
            res.setHeader('Cache-Control', 'no-store');
            res.setHeader('X-Content-Type-Options', 'nosniff');
            res.end(fs.readFileSync(filePath));
          });
        },
      },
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

          // Never publish dev-only manage/ or standalone admin/ into main app dist/
          const distManageDir = path.resolve(distDir, 'manage');
          if (fs.existsSync(distManageDir)) {
            fs.rmSync(distManageDir, { recursive: true, force: true });
          }
          const distAdminDir = path.resolve(distDir, 'admin');
          if (fs.existsSync(distAdminDir)) {
            fs.rmSync(distAdminDir, { recursive: true, force: true });
          }

          const distHeadersPath = path.resolve(distDir, '_headers');
          if (fs.existsSync(distHeadersPath)) {
            const rawHeaders = fs.readFileSync(distHeadersPath, 'utf8');
            const updatedHeaders = applyFrameAncestorsToHeaders(
              rawHeaders,
              process.env.ADMIN_FRAME_ANCESTORS
            );
            if (updatedHeaders !== rawHeaders) {
              fs.writeFileSync(distHeadersPath, updatedHeaders, 'utf8');
            }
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
      allowedHosts: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
