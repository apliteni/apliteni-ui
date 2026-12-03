// Builds the two #969 result prototypes from a checkout with a built react/dist:
//   node design-969/build-result.mjs <checkout>
// Each kit import of the story resolves to react/dist, and the CSS is the package's own.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const repo = path.resolve(process.argv[2] ?? '.');
const dist = path.join(repo, 'react/dist/index.js');
const story = path.join(repo, 'react/src/LoadMore.stories.tsx');
const kit = {
  name: 'built-kit',
  setup(b) {
    b.onResolve({ filter: /LoadMore\.stories$/ }, () => ({ path: story }));
    // The story and its filter bar import kit parts from react/src: take them from react/dist.
    b.onResolve({ filter: /^\.\.?\/.*/ }, (a) => {
      const to = path.resolve(a.resolveDir, a.path);
      return to.startsWith(path.join(repo, 'react/src/')) && to !== story.replace(/\.tsx$/, '') ? { path: dist } : undefined;
    });
    b.onLoad({ filter: /LoadMore\.stories\.tsx$/ }, () => ({
      contents: `${readFileSync(story, 'utf8')}\nexport { Requests };\n`, loader: 'tsx', resolveDir: path.dirname(story) }));
  },
};
const css = await build({ stdin: { contents: '@import "./src/index.css"; @import "./react/dist/index.css";', resolveDir: repo, loader: 'css' },
  bundle: true, write: false, minify: true, loader: { '.woff2': 'dataurl', '.svg': 'dataurl', '.png': 'dataurl' } });
for (const [auto, file, title] of [[false, 'load-more-result.html', 'Load more result'], [true, 'infinite-list-result.html', 'Infinite list result']]) {
  const out = await build({ entryPoints: [here('src/result.tsx')], bundle: true, write: false, minify: true, format: 'iife', jsx: 'automatic',
    nodePaths: [path.join(repo, 'node_modules')], plugins: [kit],
    alias: { '@apliteni/apliteni-ui/motion': path.join(repo, 'src/motion.js'), '@apliteni/apliteni-ui': path.join(repo, 'src/index.js') },
    define: { AUTO: String(auto), 'process.env.NODE_ENV': '"production"' }, loader: { '.svg': 'dataurl', '.png': 'dataurl' } });
  const js = out.outputFiles[0].text;
  const html = `<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}, #969</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=Poppins:wght@500;600&display=swap">
<style>${css.outputFiles[0].text}</style><style>body { margin: 0; padding: 1rem; }</style></head>
<body><div id="root"></div><script>${js.replace(/<\/script/g, '<\\/script')}</script></body></html>`;
  writeFileSync(here(`result/${file}`), html);
  console.log(file, Math.round(html.length / 1024), 'KB');
}
