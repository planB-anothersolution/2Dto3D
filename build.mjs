// src/app.html に Three.js を埋め込み、1つのHTMLにまとめる
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const OUT = 'arukeru.html';
const r = await build({ entryPoints: ['src/three-entry.js'], bundle: true, minify: true, format: 'iife', globalName: 'THREE', legalComments: 'inline', write: false });
const three = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
writeFileSync(OUT, readFileSync('src/app.html', 'utf8').replace('/*THREE*/', () => three));
console.log(OUT, 'を作成しました');
