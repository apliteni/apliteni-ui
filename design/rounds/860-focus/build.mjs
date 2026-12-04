// Builds prototype.html: one self-contained page with the kit's own sheets, the React kit and the fonts inline.
// Run from the repository root, after `npm ci`:  node design/rounds/860-focus/build.mjs
import { build } from 'esbuild';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (file) => fileURLToPath(new URL(file, import.meta.url));
const kit = (file) => fileURLToPath(new URL(`../../../${file}`, import.meta.url));
const font = (file) => `data:font/woff2;base64,${readFileSync(here(`src/fonts/${file}`)).toString('base64')}`;

const bundle = async (entry, loader) => {
  const { outputFiles } = await build({
    entryPoints: [entry], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', loader, jsx: 'automatic',
    outdir: here('out'), define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'none',
    alias: { '@apliteni/apliteni-ui/motion': kit('src/motion.js'), '@apliteni/apliteni-ui': kit('src/index.js') },
  });
  return outputFiles[0].text;
};

// The kit's rules for the system high-contrast mode, written again under the attribute that
// the in-page switch sets. The page then draws them without the system mode.
// A system colour keyword has its normal value outside the system mode. The copy takes each
// one from the palette in styles.css.
const SYSTEM = { HighlightText: 'highlight-text', Highlight: 'highlight', CanvasText: 'text', Canvas: 'canvas', ButtonText: 'text', GrayText: 'gray' };
const systemColours = (body) => body.replace(new RegExp(`\\b(${Object.keys(SYSTEM).join('|')})\\b`, 'g'), (word) => `var(--hc-${SYSTEM[word]})`);
const forcedRules = (css) => {
  const out = [];
  const query = '@media (forced-colors: active)';
  for (let at = css.indexOf(query); at !== -1; at = css.indexOf(query, at + 1)) {
    const open = css.indexOf('{', at);
    let depth = 1;
    let end = open + 1;
    for (; depth > 0; end += 1) depth += css[end] === '{' ? 1 : css[end] === '}' ? -1 : 0;
    const body = css.slice(open + 1, end - 1).replace(/\/\*[\s\S]*?\*\//g, '');
    for (const rule of body.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const selectors = rule[1].split(',').map((s) => `:root[data-contrast] ${s.trim()}`).join(',');
      out.push(`${selectors}{${systemColours(rule[2].replaceAll('forced-color-adjust: none;', ''))}}`);
    }
  }
  return out.join('\n');
};

const kitCss = `${readFileSync(kit('src/index.css'), 'utf8')}`;
const sheets = await bundle(here('src/sheets.css'), { '.css': 'css' });
const sources = [kit('react/dist/index.css'), ...[...kitCss.matchAll(/@import "\.\/([^"]+)"/g)].map((m) => kit(`src/${m[1]}`))];
const forced = forcedRules(sources.map((file) => readFileSync(file, 'utf8')).join('\n'));
const script = await bundle(here('src/app.tsx'), { '.tsx': 'tsx' });
const measured = existsSync(here('contrast.json')) ? readFileSync(here('contrast.json'), 'utf8') : 'undefined';

const html = `<!doctype html>
<html lang="en" data-theme="light" data-focus="ring">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Keyboard focus styles</title>
<style>
@font-face { font-family: 'IBM Plex Sans'; font-style: normal; font-weight: 100 700; font-display: block; src: url(${font('plex-sans-latin.woff2')}) format('woff2'); }
@font-face { font-family: 'Poppins'; font-style: normal; font-weight: 700; font-display: block; src: url(${font('poppins-700-latin.woff2')}) format('woff2'); }
${sheets}
${forced}
</style>
</head>
<body>
<div id="app"></div>
<script>globalThis.FOCUS_CONTRAST = ${measured.trim()};</script>
<script>${script.replaceAll('</script', '<\\/script')}</script>
</body>
</html>
`;
writeFileSync(here('prototype.html'), html);
console.log(`prototype.html ${(html.length / 1024).toFixed(0)} KiB, ${forced.split('\n').length} high-contrast rules`);
