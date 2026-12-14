import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const at = path => fileURLToPath(new URL(path, import.meta.url));
const PAGES = {
  '1a-totals-charts': 'Totals row with charts',
  '1b-category-select': 'Category select in a cell',
  '1c-skeleton-rows': 'Skeleton rows under the table head',
  '2a-saved-views': 'Saved views of a table',
  '2b-amount-filter': 'Amount fields in the filter bar',
  '2c-more-filters': 'List of more filters',
  '3-first-start': 'First start',
};
const only = process.argv.slice(2);
const names = Object.keys(PAGES).filter(name => !only.length || only.includes(name));
const fonts = readFileSync(at('./fonts.css'), 'utf8');

for (const name of names) {
  const result = await build({
    entryPoints: [at(`./${name}.tsx`)],
    outdir: at('./out'),
    write: false,
    bundle: true,
    minify: true,
    format: 'iife',
    jsx: 'automatic',
    target: 'esnext',
    define: { 'process.env.NODE_ENV': '"production"' },
    alias: { '@apliteni/apliteni-ui/motion': at('../../../src/motion.js'), '@apliteni/apliteni-ui': at('../../../src/index.js') },
  });
  const text = extension => result.outputFiles.find(file => file.path.endsWith(extension)).text;
  const script = text('.js').replaceAll('</script', '<\\/script');
  const page = `<!doctype html><html lang="en" data-theme="light" data-theme-choice="light"><meta charset="utf-8">`
    + `<meta name="viewport" content="width=device-width,initial-scale=1"><title>${PAGES[name]}</title>`
    + `<style>${fonts}\n${text('.css')}</style><body><div id="root"></div><script>${script}</script></body></html>\n`;
  writeFileSync(at(`../${name}.html`), page);
  console.log(`${name}.html ${(page.length / 1024).toFixed(0)} KiB`);
}
