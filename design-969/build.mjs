// Builds the two self-contained #969 prototypes: node design-969/build.mjs
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const alias = { '@apliteni/apliteni-ui/motion': here('../src/motion.js'), '@apliteni/apliteni-ui': here('../src/index.js') };
const kit = await build({ entryPoints: [here('../src/index.css')], bundle: true, write: false, minify: true,
  loader: { '.woff2': 'dataurl', '.svg': 'dataurl', '.png': 'dataurl' } });
const fonts = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=Poppins:wght@500;600&display=swap">';
for (const [pattern, layout, file, title] of [['more', 'row', 'load-more-a.html', 'Load more A'], ['more', 'centre', 'load-more-b.html', 'Load more B'],
  ['more', 'head', 'load-more-c.html', 'Load more C'], ['infinite', 'row', 'infinite-list-a.html', 'Infinite list A']]) {
  const out = await build({ entryPoints: [here('src/proto.tsx')], bundle: true, write: false, minify: true, format: 'iife',
    outdir: '/tmp/general-ui-969-apliteni-ui/out', alias, jsx: 'automatic', define: { PATTERN: JSON.stringify(pattern), LAYOUT: JSON.stringify(layout), 'process.env.NODE_ENV': '"production"' },
    loader: { '.svg': 'dataurl', '.png': 'dataurl' } });
  const js = out.outputFiles.find((f) => f.path.endsWith('.js')).text;
  const css = out.outputFiles.find((f) => f.path.endsWith('.css'))?.text ?? '';
  const glue = readFileSync(here('src/glue.css'), 'utf8');
  const html = `<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}, #969 prototype</title>${fonts}<style>${kit.outputFiles[0].text}</style><style>${css}</style><style>${glue}</style></head>
<body><div id="root"></div><script>${js.replace(/<\/script/g, '<\\/script')}</script></body></html>`;
  writeFileSync(here(file), html);
  console.log(file, Math.round(html.length / 1024), 'KB');
}
