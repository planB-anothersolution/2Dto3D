// src/app.html に Three.js とデモ（src/tour.js）を埋め込み、1つのHTMLにまとめる
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const OUT = 'index.html';
const r = await build({ entryPoints: ['src/three-entry.js'], bundle: true, minify: true, format: 'iife', globalName: 'THREE', legalComments: 'inline', write: false });
const three = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
writeFileSync(OUT, readFileSync('src/app.html', 'utf8').replace('/*THREE*/', () => three).replace('/*TOUR*/', () => readFileSync('src/tour.js', 'utf8')));
console.log(OUT, 'を作成しました');
