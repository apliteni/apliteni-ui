import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { build } = createRequire(import.meta.url)('esbuild');
const at = path => fileURLToPath(new URL(path, import.meta.url));
const pages = readdirSync(at('./pages')).filter(file => file.endsWith('.tsx')).map(file => file.slice(0, -4));
const only = process.argv.slice(2);
const fonts = readFileSync(at('../../979d/src/fonts.css'), 'utf8');

for (const page of pages.filter(name => only.length === 0 || only.some(key => name.startsWith(key)))) {
  const result = await build({
    entryPoints: [at(`./pages/${page}.tsx`)], outdir: at('./out'), write: false, bundle: true, minify: true, format: 'iife',
    jsx: 'automatic', target: 'esnext', define: { 'process.env.NODE_ENV': '"production"' },
    nodePaths: (process.env.NODE_PATH ?? '').split(':').filter(Boolean),
    alias: { '@apliteni/apliteni-ui/motion': at('../../../src/motion.js'), '@apliteni/apliteni-ui': at('../../../src/index.js') },
  });
  const css = fonts + result.outputFiles.find(file => file.path.endsWith('.css')).text;
  const js = result.outputFiles.find(file => file.path.endsWith('.js')).text.replaceAll('</script', '<\\/script');
  const title = page.slice(page.indexOf('-') + 1).replaceAll('-', ' ');
  writeFileSync(at(`../${page}.html`), `<!doctype html><html lang="en" data-theme="light"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | 979d round 2</title><style>${css}</style><body><div id="root"></div><script>${js}</script></body></html>\n`);
  console.log(page, Math.round((css.length + js.length) / 1024), 'KB');
}
