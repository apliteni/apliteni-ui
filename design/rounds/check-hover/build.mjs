// Builds prototype.html: one file with the kit's own CSS, the round's CSS, the fonts and the script.
// Run from the repository root: node design/rounds/check-hover/build.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../..');
const read = (path) => readFileSync(path, 'utf8');

// The kit entry holds only `@import "./…"` lines, so the build joins the files in that order.
const entry = resolve(repo, 'src/index.css');
const kitCss = [...read(entry).matchAll(/^@import "(\.\/[^"]+)";/gm)]
  .map(([, path]) => read(resolve(dirname(entry), path)))
  .join('\n');
// The focus ring of a table selection box comes from the React package's sheet.
const tableCss = read(resolve(repo, 'react/src/DataTable.css'));

const font = (file) => readFileSync(resolve(here, 'src/fonts', file)).toString('base64');
const fontCss = `
@font-face { font-family: 'IBM Plex Sans'; font-style: normal; font-weight: 100 700; font-display: block; src: url(data:font/woff2;base64,${font('plex-sans-latin.woff2')}) format('woff2'); }
@font-face { font-family: 'Poppins'; font-style: normal; font-weight: 700; font-display: block; src: url(data:font/woff2;base64,${font('poppins-700-latin.woff2')}) format('woff2'); }
`;

const contrastPath = resolve(here, 'contrast.json');
const contrast = existsSync(contrastPath) ? read(contrastPath) : '{"options":{}}';

const html = `<!doctype html>
<html lang="en" data-theme="light" data-hover="row">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Checkbox and radio hover: three options</title>
<style>${fontCss}</style>
<style>${kitCss}</style>
<style>${tableCss}</style>
<style>${read(resolve(here, 'src/styles.css'))}</style>
</head>
<body>
${read(resolve(here, 'src/page.html'))}
<script>globalThis.HOVER_CONTRAST = ${contrast.trim()};</script>
<script>${read(resolve(here, 'src/app.js'))}</script>
</body>
</html>
`;

writeFileSync(resolve(here, 'prototype.html'), html);
console.log(`prototype.html ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
