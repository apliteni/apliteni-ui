import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

// Run from the repository root: node design/979e/src/build.mjs [file name start]
// Each variant is one file. The hash of a file names a state, never a variant.
const { build } = createRequire(import.meta.url)('esbuild');
const at = path => fileURLToPath(new URL(path, import.meta.url));
const fonts = readFileSync(at('./fonts.css'), 'utf8');
const only = process.argv.slice(2);

const FILES = [
  ...['a', 'b'].map(key => ({ out: `1-step-row-${key}`, page: 'wizard', title: `Wizard step row ${key.toUpperCase()}`, proto: { row: key, check: 'a' } })),
  ...['b', 'c'].map(key => ({ out: `2-final-check-${key}`, page: 'wizard', title: `Wizard final check ${key.toUpperCase()}`, proto: { row: 'a', check: key } })),
  { out: '1-step-row-b2', page: 'wizard', title: 'Wizard step row B2', proto: { row: 'b', words: 'hidden', check: 'd' } },
  ...['d', 'e'].map(key => ({ out: `2-final-check-${key}`, page: 'wizard', title: `Wizard final check ${key.toUpperCase()}`, proto: { row: 'b', words: 'hidden', check: key } })),
  ...[['f', 'd'], ['g', 'e']].map(([key, check]) => ({ out: `2-final-check-${key}`, page: 'wizard', title: `Wizard final check ${key.toUpperCase()}`, proto: { row: 'b', words: 'hidden', check, edit: 'ghost' } })),
  ...['b', 'c'].map(key => ({ out: `3-waiting-steps-${key}`, page: 'waiting', title: `Waiting steps ${key.toUpperCase()}`, proto: { variant: key } })),
  ...['p1', 'p2'].map(key => ({ out: `4-small-actions-${key}`, page: 'small', title: `Small actions ${key.toUpperCase()}`, proto: { proposal: key } })),
  ...['b', 'c'].map(key => ({ out: `4-dark-picture-fill-${key}`, page: 'split', title: `Dark picture fill ${key.toUpperCase()}`, proto: { variant: key } })),
];

for (const file of FILES.filter(({ out }) => only.length === 0 || only.some(key => out.startsWith(key)))) {
  const result = await build({
    entryPoints: [at(`./pages/${file.page}.tsx`)], outdir: at('./out'), write: false, bundle: true, minify: true, format: 'iife',
    jsx: 'automatic', target: 'esnext',
    define: { 'process.env.NODE_ENV': '"production"', PROTO: JSON.stringify(file.proto) },
    nodePaths: (process.env.NODE_PATH ?? '').split(':').filter(Boolean),
    alias: { '@apliteni/apliteni-ui/motion': at('../../../src/motion.js'), '@apliteni/apliteni-ui': at('../../../src/index.js') },
  });
  const css = fonts + result.outputFiles.find(output => output.path.endsWith('.css')).text;
  const js = result.outputFiles.find(output => output.path.endsWith('.js')).text.replaceAll('</script', '<\\/script');
  writeFileSync(at(`../${file.out}.html`), `<!doctype html><html lang="en" data-theme="light"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${file.title} | 979e</title><style>${css}</style><body><div id="root"></div><script>${js}</script></body></html>\n`);
  console.log(file.out, Math.round((css.length + js.length) / 1024), 'KB');
}
