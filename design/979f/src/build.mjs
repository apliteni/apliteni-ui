import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

// Run from the repository root: node design/979f/src/build.mjs [file name start]
// Each variant is one file. The hash of a file names a state, never a variant.
const { build } = createRequire(import.meta.url)('esbuild');
const at = path => fileURLToPath(new URL(path, import.meta.url));
const fonts = readFileSync(at('./fonts.css'), 'utf8');
const only = process.argv.slice(2);

const PARTS = [
  { number: 1, key: 'range-slider', page: 'slider', name: 'RangeSlider', looks: { a: 'switch paint', b: 'grip handle', c: 'meter with steps' }, states: ['estimate', 'moved', 'disabled', 'states'] },
  { number: 2, key: 'choice-card', page: 'choice', name: 'ChoiceCard', looks: { a: 'soft cards', b: 'flat columns', c: 'one raised card in columns' }, states: ['choice', 'three', 'no-access', 'preview', 'states'] },
  { number: 3, key: 'row-card', page: 'row', name: 'RowCard', looks: { a: 'link cards', b: 'open rows in a flat group', c: 'option boxes' }, states: ['rows', 'single', 'states'] },
  { number: 4, key: 'tile', page: 'tile', name: 'Tile', looks: { a: 'option boxes in a soft card', b: 'link cards under a title line', c: 'columns of one card' }, states: ['tiles', 'tile-setup', 'tile-on', 'four', 'states'] },
  { number: 5, key: 'coachmark', page: 'coach', name: 'Coachmark', looks: { a: 'floating panel with an arrow', b: 'inverse note with a line', c: 'accent card with the new-item dot' }, states: ['tip-open', 'tip-with-link', 'dismissed', 'states'] },
  { number: 6, key: 'assistant-dock', page: 'assistant', name: 'AssistantDock', looks: { a: 'chat column', b: 'thread rows', c: 'a card for each question' }, states: ['empty', 'thinking', 'answering', 'answered', 'error', 'history', 'launcher', 'window', 'window-conversation', 'states'] },
];
const FILES = PARTS.flatMap(part => Object.entries(part.looks).map(([variant, look]) => ({
  out: `${part.number}-${part.key}-${variant}`, page: part.page, title: `${part.name} ${variant.toUpperCase()}: ${look}`, variant,
}))).concat({ out: 'index', page: 'index', title: 'New parts: three looks for each', variant: 'a' });

for (const file of FILES.filter(({ out }) => only.length === 0 || only.some(key => out.startsWith(key)))) {
  const result = await build({
    entryPoints: [at(`./pages/${file.page}.tsx`)], outdir: at('./out'), write: false, bundle: true, minify: true, format: 'iife',
    jsx: 'automatic', target: 'esnext',
    define: { 'process.env.NODE_ENV': '"production"', VARIANT: JSON.stringify(file.variant), PARTS: JSON.stringify(PARTS) },
    alias: { '@apliteni/apliteni-ui/motion': at('../../../src/motion.js'), '@apliteni/apliteni-ui': at('../../../src/index.js') },
  });
  const css = fonts + result.outputFiles.find(output => output.path.endsWith('.css')).text;
  const js = result.outputFiles.find(output => output.path.endsWith('.js')).text.replaceAll('</script', '<\\/script');
  writeFileSync(at(`../${file.out}.html`), `<!doctype html><html lang="en" data-theme="light"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${file.title} | 979f</title><style>${css}</style><body><div id="root"></div><script>${js}</script></body></html>\n`);
  console.log(file.out, Math.round((css.length + js.length) / 1024), 'KB');
}
