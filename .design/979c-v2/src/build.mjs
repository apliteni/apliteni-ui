import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const at=p=>fileURLToPath(new URL(p,import.meta.url));
const result=await build({entryPoints:[at('./app.tsx')],outdir:at('./out'),write:false,bundle:true,minify:true,format:'iife',jsx:'automatic',target:'esnext',define:{'process.env.NODE_ENV':'"production"'},alias:{'@apliteni/apliteni-ui/motion':at('../../../src/motion.js'),'@apliteni/apliteni-ui':at('../../../src/index.js')}});
const css=readFileSync(at('./fonts.css'),'utf8')+result.outputFiles.find(f=>f.path.endsWith('.css')).text;
const js=result.outputFiles.find(f=>f.path.endsWith('.js')).text.replaceAll('</script','<\\/script');
for(const name of ['t1a','t1b','t1c','t2a','s1','t2b','s4','s2','s3','menu','colour','filters','start']) writeFileSync(at(`../${name}.html`),`<!doctype html><html lang="en" data-theme="light"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name} | Round 2</title><style>${css}</style><body><div id="root"></div><script>${js}</script></body></html>`);
