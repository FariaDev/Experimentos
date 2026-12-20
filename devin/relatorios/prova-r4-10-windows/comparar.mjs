import {readFileSync, writeFileSync} from 'node:fs';
import pngjs from '../../../summa-nativo/tauri/node_modules/pngjs/lib/png.js';

const {PNG} = pngjs;
const png = PNG.sync;
const [fiel, porte, saida, ...recorte] = process.argv.slice(2);
if (!saida || (recorte.length !== 0 && recorte.length !== 4)) {
  throw new Error('Uso: node comparar.mjs FIEL.png PORTE.png DIFF.png [X0 Y0 X1 Y1]');
}
const a = png.read(readFileSync(fiel));
const b = png.read(readFileSync(porte));
if (a.width !== b.width || a.height !== b.height) {
  throw new Error(`Janelas diferentes: ${a.width}×${a.height} e ${b.width}×${b.height}`);
}
const [x0, y0, x1, y1] = recorte.length ? recorte.map(Number) : [0, 0, a.width, a.height];
if (![x0, y0, x1, y1].every(Number.isInteger) || x0 < 0 || y0 < 0
  || x1 <= x0 || y1 <= y0 || x1 > a.width || y1 > a.height) {
  throw new Error('Recorte fora da imagem ou vazio.');
}
const diff = new PNG({width: x1 - x0, height: y1 - y0});
let diferentes = 0;
let deltaMax = 0;
for (let y = y0; y < y1; y++) {
  for (let x = x0; x < x1; x++) {
    const i = 4 * (y * a.width + x);
    const j = 4 * ((y - y0) * diff.width + x - x0);
    const delta = Math.max(...[0, 1, 2].map((c) => Math.abs(a.data[i + c] - b.data[i + c])));
    deltaMax = Math.max(deltaMax, delta);
    if (delta > 0) diferentes++;
    diff.data.set(delta ? [255, 0, 0, 255] : [
      a.data[i] >> 1, a.data[i + 1] >> 1, a.data[i + 2] >> 1, 255,
    ], j);
  }
}
writeFileSync(saida, png.write(diff));
const total = diff.width * diff.height;
console.log(JSON.stringify({recorte: [x0, y0, x1, y1], diferentes, total, percentual: 100 * diferentes / total, deltaMax}));
