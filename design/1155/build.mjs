import { build } from 'vite';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const variants = { a: 'Line and fill', b: 'Line with end point', c: 'Line with change' };
await mkdir('/tmp/designer-1155-apliteni-ui', { recursive: true });
const outDir = await mkdtemp('/tmp/designer-1155-apliteni-ui/build-');
try {
  await build({ root: 'design/1155', base: './', logLevel: 'warn', resolve: { alias: [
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
  for (const [key, name] of Object.entries(variants)) {
    await writeFile(`design/1155/variant-${key}.html`, html
      .replace('data-variant="a"', `data-variant="${key}"`)
      .replace('<title>Products</title>', () => `<title>Products, variant ${key.toUpperCase()}: ${name}</title>`));
  }
} finally { await rm(outDir, { recursive: true }); }
