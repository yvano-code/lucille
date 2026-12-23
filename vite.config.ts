import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

function precacheServiceWorkerPlugin(): Plugin {
  return {
    name: 'lucille-precache-sw',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const swPath = path.join(distDir, 'sw.js');
      const assetsDir = path.join(distDir, 'assets');
      if (!fs.existsSync(swPath)) return;

      const assetUrls: string[] = [];
      if (fs.existsSync(assetsDir)) {
        for (const file of fs.readdirSync(assetsDir).sort()) {
          if (/\.(js|css|svg|png|woff2?)$/.test(file)) {
            assetUrls.push(`./assets/${file}`);
          }
        }
      }

      const buildId = String(Date.now());
      const extraLines = assetUrls.map((u) => `  '${u}'`).join(',\n');
      let sw = fs.readFileSync(swPath, 'utf8');
      sw = sw.replace('__BUILD_ID__', buildId);
      sw = sw.replace(
        '// __PRECACHE_ASSETS__',
        extraLines ? `,\n${extraLines}` : ''
      );
      fs.writeFileSync(swPath, sw, 'utf8');
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [svelte(), precacheServiceWorkerPlugin()],
  build: {
    target: 'esnext',
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'chords-db', test: /chords-db/ },
            { name: 'svguitar', test: /svguitar|@svgdotjs/ },
            { name: 'tonal', test: /tonal/ }
          ]
        }
      }
    }
  }
});
