import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

// Run: KIT_ROOT=<kit checkout at 0.254.0 or later> NODE_PATH=<its node_modules> node design/979e/5-payout-wide/src/build.mjs [variant]
// Each variant is one file. The hash of a file names a state, never a variant.
const { build } = createRequire(import.meta.url)('esbuild');
const at = path => fileURLToPath(new URL(path, import.meta.url));
const kit = process.env.KIT_ROOT;
if (!kit) throw new Error('Set KIT_ROOT to a kit checkout that has WizardCheck (0.254.0 or later).');
const fonts = readFileSync(at('../../src/fonts.css'), 'utf8');
const only = process.argv.slice(2);

const FILES = [
  { out: 'a-in-step', title: 'Payout setup A: details in the step' },
  { out: 'b-strip', title: 'Payout setup B: details strip' },
  { out: 'c-side-column', title: 'Payout setup C: side column' },
];

for (const file of FILES.filter(({ out }) => only.length === 0 || only.some(key => out.startsWith(key)))) {
  const result = await build({
    entryPoints: [at('./page.tsx')], outdir: at('./out'), write: false, bundle: true, minify: true, format: 'iife',
    jsx: 'automatic', target: 'esnext',
    define: { 'process.env.NODE_ENV': '"production"', VARIANT: JSON.stringify(file.out[0]) },
    nodePaths: (process.env.NODE_PATH ?? '').split(':').filter(Boolean),
    alias: {
      '@apliteni/apliteni-ui/motion': `${kit}/src/motion.js`, '@apliteni/apliteni-ui': `${kit}/src/index.js`,
      '@kit/css': `${kit}/src/index.css`, '@kit/react': `${kit}/react/src/index.ts`,
    },
  });
  const css = fonts + result.outputFiles.find(output => output.path.endsWith('.css')).text;
  const js = result.outputFiles.find(output => output.path.endsWith('.js')).text.replaceAll('</script', '<\\/script');
  writeFileSync(at(`../${file.out}.html`), `<!doctype html><html lang="en" data-theme="light"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${file.title} | 979e</title><style>${css}</style><body><div id="root"></div><script>${js}</script></body></html>\n`);
  console.log(file.out, Math.round((css.length + js.length) / 1024), 'KB');
}
