import { build } from 'vite';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const variants = { a: 'Line and fill', b: 'Line with end point' };
const scratch = join(tmpdir(), basename(process.cwd()));
await mkdir(scratch, { recursive: true });
const outDir = await mkdtemp(join(scratch, 'build-'));
try {
  await build({ root: 'design/1155', base: './', logLevel: 'warn', resolve: { alias: [
    { find: '@apliteni/apliteni-ui/react/css', replacement: resolve('react/dist/index.css') },
    { find: '@apliteni/apliteni-ui/react', replacement: resolve('react/dist/index.js') },
    { find: '@apliteni/apliteni-ui/css', replacement: resolve('src/index.css') },
    { find: '@apliteni/apliteni-ui/motion', replacement: resolve('src/motion.js') },
    { find: '@apliteni/apliteni-ui', replacement: resolve('src/index.js') },
  ] }, build: { outDir } });
  let html = await readFile(`${outDir}/index.html`, 'utf8');
  const fonts = await readFile('design/1155/fonts.css', 'utf8');
  html = html.replace(/<link[^>]*href="https:\/\/fonts\.[^>]+>/g, '').replace('</head>', `<style>${fonts}</style></head>`);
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
