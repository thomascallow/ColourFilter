import { build } from 'esbuild';
import fs from 'node:fs';

const common = { bundle: true, minify: true, format: 'iife', target: ['chrome100', 'safari15', 'edge100'], legalComments: 'none', logLevel: 'info' };

fs.rmSync('dist', { recursive: true, force: true });

// Browser extension (Chrome, Edge, Safari via converter)
fs.mkdirSync('dist/extension', { recursive: true });
await build({ ...common, entryPoints: ['src/extension/content.js'], outfile: 'dist/extension/content.js' });
await build({ ...common, entryPoints: ['src/extension/background.js'], outfile: 'dist/extension/background.js' });
fs.cpSync('extension', 'dist/extension', { recursive: true });

// GitHub Pages site: landing page + bookmarklet bundle + palette tester
fs.mkdirSync('dist/site', { recursive: true });
await build({ ...common, entryPoints: { scf: 'src/bookmarklet/entry.js', demo: 'src/site/demo.js' }, outdir: 'dist/site' });
fs.copyFileSync('src/site/index.html', 'dist/site/index.html');
fs.writeFileSync('dist/site/.nojekyll', '');
