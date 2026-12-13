import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const at = path => fileURLToPath(new URL(path, import.meta.url));
const FONTS_END = '/* fonts-end */';
const BOOKMARK = `  bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',\n`;

const prototypeParts = {
  name: 'prototype-parts',
  setup(api) {
    api.onResolve({ filter: /^\.\/SidebarNav$/ }, args =>
      args.importer.endsWith('/react/src/AppShell.tsx') ? { path: at('./SidebarNav.proto.tsx') } : undefined);
    api.onLoad({ filter: /\/src\/assets\/icons\.js$/ }, args => {
      const source = readFileSync(args.path, 'utf8');
      if (!source.includes("\n  star: '")) throw new Error('icons.js: the star glyph line moved');
      return { contents: source.replace("\n  star: '", `\n${BOOKMARK}  star: '`), loader: 'js' };
    });
  },
};

const result = await build({
  entryPoints: [at('./proto.tsx')],
  outdir: at('./out'),
  write: false,
  bundle: true,
  minify: true,
  format: 'iife',
  jsx: 'automatic',
  target: 'esnext',
  define: { 'process.env.NODE_ENV': '"production"' },
  alias: { '@apliteni/apliteni-ui/motion': at('../../../src/motion.js'), '@apliteni/apliteni-ui': at('../../../src/index.js') },
  plugins: [prototypeParts],
});
const text = extension => result.outputFiles.find(file => file.path.endsWith(extension)).text;
const previous = readFileSync(at('../variant-a.html'), 'utf8');
if (!previous.includes(FONTS_END)) throw new Error('variant-a.html: the fonts-end mark is missing');
const fonts = previous.slice(0, previous.indexOf(FONTS_END));

for (const variant of ['a', 'b', 'c']) {
  const head = fonts.replace(/<title>.*?<\/title>/, `<title>Sidebar bookmarks, variant ${variant.toUpperCase()}</title>`)
    .replace(/<html lang="en"( data-variant="\w")?/, `<html lang="en" data-variant="${variant}"`);
  const page = `${head}${FONTS_END}\n${text('.css')}</style><body><div id="root"></div><script>${text('.js')}</script></body></html>\n`;
  writeFileSync(at(`../variant-${variant}.html`), page);
  console.log(`variant-${variant}.html ${(page.length / 1024).toFixed(0)} KiB`);
}
