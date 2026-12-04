// Builds ../prototype.html: the kit's CSS, React's DataTable, the proposal sheet and the two
// faces in one file with no network request. Run it from the repository root, after `npm ci`:
//   node design/rounds/904-pager/src/build.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here = (file) => fileURLToPath(new URL(file, import.meta.url));
const kit = (file) => here(`../../../../src/${file}`);
// The package's own name has no node_modules copy in the repository, so it points at the
// working tree, as react/kit-alias.ts does for Storybook and vitest.
const KIT = { '@apliteni/apliteni-ui': kit('index.js'), '@apliteni/apliteni-ui/css': kit('index.css'), '@apliteni/apliteni-ui/motion': kit('motion.js') };

const { outputFiles } = await build({
  entryPoints: [here('entry.tsx')],
  outdir: here('out'),
  write: false,
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2022',
  jsx: 'automatic',
  legalComments: 'inline',
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [{ name: 'kit', setup: ({ onResolve }) => onResolve({ filter: /^@apliteni\/apliteni-ui/ }, ({ path }) => ({ path: KIT[path] })) }],
});
const text = (end) => outputFiles.find(file => file.path.endsWith(end)).text;
const head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();

writeFileSync(here('../prototype.html'), `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Transactions</title>
<!-- Design round for issue 904, not for merge. The kit's CSS and React DataTable, compiled from ${head}.
The proposal sheet follows the kit sheets and changes no kit file. Every record is fabricated.
React, react-dom and scheduler: MIT License, Copyright (c) Meta Platforms, Inc. and affiliates.
IBM Plex Sans: Copyright IBM Corp. Poppins: Copyright Indian Type Foundry. Both: SIL Open Font License 1.1. -->
<style>${readFileSync(here('fonts.css'), 'utf8')}</style>
<style>${text('.css')}</style>
</head>
<body>
<div id="root"></div>
<script>${text('.js')}</script>
</body>
</html>
`);
