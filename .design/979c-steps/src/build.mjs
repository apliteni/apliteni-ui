import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const at = path => fileURLToPath(new URL(path, import.meta.url));
const FONTS_END = '/* fonts-end */';
const PAGES = [
  ['c1', '1-wizard-step-row', 'Wizard step row'],
  ['c2', '2-wizard-final-check', 'Wizard final check'],
  ['c3', '3-waiting-steps', 'Waiting steps'],
  ['c4', '4-timeline-busy-days', 'Timeline busy days'],
];

const fontsFile = process.env.FONTS_FROM ?? at(`../${PAGES[0][1]}.html`);
if (!existsSync(fontsFile)) throw new Error(`${fontsFile}: set FONTS_FROM to a built prototype page that holds the embedded fonts`);
const previous = readFileSync(fontsFile, 'utf8');
if (!previous.includes(FONTS_END)) throw new Error(`${fontsFile}: the fonts-end mark is missing`);
const fonts = previous.slice(0, previous.indexOf(FONTS_END));

for (const [entry, name, title] of PAGES) {
  if (!existsSync(at(`./${entry}.tsx`))) continue;
  const result = await build({
    entryPoints: [at(`./${entry}.tsx`)],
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
  const head = fonts.replace(/<title>.*?<\/title>/, `<title>${title}</title>`).replace(/<html lang="en"( data-variant="\w")?/, '<html lang="en"');
  const page = `${head}${FONTS_END}\n${text('.css')}</style><body><div id="root"></div><script>${text('.js').replaceAll('</script', '<\\/script')}</script></body></html>\n`;
  writeFileSync(at(`../${name}.html`), page);
  console.log(`${name}.html ${(page.length / 1024).toFixed(0)} KiB`);
}
