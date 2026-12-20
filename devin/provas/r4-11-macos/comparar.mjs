import assert from 'node:assert/strict';
import {readdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import pngjs from '../../../summa-nativo/tauri/node_modules/pngjs/lib/png.js';

const pasta = process.argv[2] || path.dirname(fileURLToPath(import.meta.url));
const {PNG} = pngjs;
const pares = readdirSync(pasta).filter(nome => nome.endsWith('-fiel.png'))
  .map(nome => nome.slice(0, -'-fiel.png'.length));
assert(pares.length, 'Nenhum par encontrado.');
for (const nome of pares) {
  const ler = lado => PNG.sync.read(readFileSync(path.join(pasta, `${nome}-${lado}.png`)));
  const a = ler('fiel');
  const b = ler('porte');
  assert.deepEqual([a.width, a.height], [b.width, b.height], nome);
  const diff = new PNG({width: a.width, height: a.height});
  let diferentes = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    const mudou = [0, 1, 2, 3].some(k => a.data[i + k] !== b.data[i + k]);
    diferentes += Number(mudou);
    const cinza = Math.round(230 + 0.09 * (a.data[i] + a.data[i + 1] + a.data[i + 2]) / 3);
    diff.data.set(mudou ? [230, 0, 85, 255] : [cinza, cinza, cinza, 255], i);
  }
  const total = a.width * a.height;
  writeFileSync(path.join(pasta, `${nome}-diff.png`), PNG.sync.write(diff));
  console.log(`${nome} ${a.width}×${a.height} ${diferentes}/${total} ${(100 * diferentes / total).toFixed(4)}%`);
}
