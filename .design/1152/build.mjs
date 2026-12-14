import { build } from 'vite';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
const outDir = await mkdtemp('/tmp/designer-1152-apliteni-ui/build-');
try {
  await build({ root: '.design/1152', base: './', resolve: { alias: [
    { find: '@apliteni/apliteni-ui/react/css', replacement: resolve('react/dist/index.css') },
    { find: '@apliteni/apliteni-ui/react', replacement: resolve('react/dist/index.js') },
    { find: '@apliteni/apliteni-ui/css', replacement: resolve('src/index.css') },
    { find: '@apliteni/apliteni-ui/motion', replacement: resolve('src/motion.js') },
    { find: '@apliteni/apliteni-ui', replacement: resolve('src/index.js') },
  ] }, build: { outDir } });
  let html = await readFile(`${outDir}/index.html`, 'utf8');
  const js = html.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/);
  const script = await readFile(resolve(outDir, js[1]), 'utf8');
  html = html.replace(js[0], () => `<script type="module">${script}</script>`);
  const css = html.match(/<link rel="stylesheet"[^>]*href="(\.\/assets\/[^"]+)"[^>]*>/);
  const styles = await readFile(resolve(outDir, css[1]), 'utf8');
  html = html.replace(css[0], () => `<style>${styles}</style>`);
  await writeFile('.design/1152/prototype.html', html);
} finally { await rm(outDir, { recursive: true }); }
