import { defineConfig, type Plugin } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import pkg from './package.json' with { type: 'json' };

/**
 * Strips unused raw source files (.pdf, .psd, .ase, .tmx, etc.) and unused
 * asset-pack subfolders from dist/ after build so APK & OTA bundles stay lean.
 */
function pruneUnusedDistAssets(): Plugin {
  const blockedExts = new Set([
    '.pdf',
    '.psd',
    '.ase',
    '.aseprite',
    '.tmx',
    '.tsx',
    '.txt',
    '.md',
    '.zip',
    '.ds_store',
    '.url',
    '.html',
  ]);
  const blockedDirs = [
    'assets/Legacy Collection/Legacy Collection/Assets/Warped',
    'assets/Legacy Collection/Legacy Collection/Assets/TinyRPG',
    'assets/Legacy Collection/Legacy Collection/Assets/Explosions and Magic',
    'assets/Legacy Collection/Legacy Collection/Assets/Misc',
    'exports',
  ];

  function walkAndPrune(dir: string, distRoot: string): void {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const rel = path.relative(distRoot, full).replace(/\\/g, '/');
      if (entry.isDirectory()) {
        if (entry.name.toLowerCase() === 'psd' || blockedDirs.includes(rel)) {
          fs.rmSync(full, { recursive: true, force: true });
        } else {
          walkAndPrune(full, distRoot);
          if (fs.existsSync(full) && fs.readdirSync(full).length === 0) {
            fs.rmdirSync(full);
          }
        }
      } else {
        const ext = path.extname(entry.name).toLowerCase();
        // Keep root index.html, prune studio.html and all raw design/doc files
        if (rel !== 'index.html' && blockedExts.has(ext)) {
          fs.rmSync(full, { force: true });
        }
      }
    }
  }

  return {
    name: 'prune-unused-dist-assets',
    closeBundle() {
      const distRoot = path.resolve(__dirname, 'dist');
      walkAndPrune(distRoot, distRoot);
    },
  };
}

/**
 * Offline play: writes dist/sw.js with a list of every file in dist + a content hash.
 * The service worker downloads the whole game once, then only files whose hash changed.
 * Must run AFTER the prune plugin so removed files are not listed.
 */
function offlineServiceWorker(): Plugin {
  return {
    name: 'offline-service-worker',
    closeBundle: { order: 'post', sequential: true, handler() {
      const distRoot = path.resolve(__dirname, 'dist');
      if (!fs.existsSync(distRoot)) return;
      const files: Record<string, string> = {};
      const walk = (dir: string): void => {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, e.name);
          if (e.isDirectory()) walk(full);
          else {
            const rel = path.relative(distRoot, full).replace(/\\/g, '/');
            if (rel === 'sw.js' || rel.endsWith('.map') || rel.startsWith('ota/')) continue;
            const hash = crypto.createHash('md5').update(fs.readFileSync(full)).digest('hex').slice(0, 10);
            files[rel] = hash;
          }
        }
      };
      walk(distRoot);
      const tpl = fs.readFileSync(path.resolve(__dirname, 'scripts/sw-template.js'), 'utf8');
      const version = crypto.createHash('md5').update(JSON.stringify(files)).digest('hex').slice(0, 10);
      fs.writeFileSync(path.join(distRoot, 'sw.js'), tpl.replace('__KK_FILES__', JSON.stringify(files)).replace('__KK_VERSION__', version));
    } },
  };
}

export default defineConfig({
  base: './',
  plugins: [pruneUnusedDistAssets(), offlineServiceWorker()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    target: 'esnext',
    outDir: 'dist',
    sourcemap: false,
  },
  server: {
    port: 5173,
    host: true,
  },
});
