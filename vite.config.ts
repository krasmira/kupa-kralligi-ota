import { defineConfig, type Plugin } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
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

export default defineConfig({
  base: './',
  plugins: [pruneUnusedDistAssets()],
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
