// @ts-check
/* xournal-Bp (B'): a sonda de credencial roda numa cópia ISOLADA do login
   (só auth.json + config do provedor; nunca o opencode.db real), lê
   /api/model do `opencode serve` efêmero, escolhe um modelo grátis
   custo-zero COM imagem do provedor `opencode` e manda um turno mínimo
   com a foto sintética do Xournal++ (token 7429). Se o provedor recusar
   (credencial/limite), o veredito é `recusado` e a fatia para em (A).
   O teste fixa as regras de segurança e os vereditos puros. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

import {
  candidatoDaSonda, classificarSonda, sanitizarSonda,
} from '../scripts/sondar-credencial-xournal.mjs';

const DAQUI = path.dirname(fileURLToPath(import.meta.url));
const ROTEIRO = readFileSync(path.join(DAQUI, '..', 'scripts', 'sondar-credencial-xournal.mjs'), 'utf8');

const CANDIDATOS = [
  {provider: 'opencode-go', id: 'subq-savant-1.4-free', idCompleto: 'opencode-go/subq-savant-1.4-free'},
  {provider: 'opencode', id: 'deepseek-v4.1-flash-free', idCompleto: 'opencode/deepseek-v4.1-flash-free'},
  {provider: 'opencode', id: 'nemotron-3.5-super-vl-free', idCompleto: 'opencode/nemotron-3.5-super-vl-free'},
];

test('xournal-Bp: sonda nunca copia o opencode.db real (só auth e config)', () => {
  assert.ok(!/cpSync|rsync|ditto/.test(ROTEIRO), 'não copia diretório inteiro (nem opencode.db)');
  assert.match(ROTEIRO, /copyFileSync\(AUTH/, 'copia o auth.json para a cópia temporária');
  assert.match(ROTEIRO, /copyFileSync\(origemConfig/, 'copia o config do provedor para a cópia temporária');
  assert.match(ROTEIRO, /semBancoInicial/, 'registra a ausência do banco antes de subir o serve');
  assert.ok(!/readFileSync\([^)]*opencode\.db/.test(ROTEIRO), 'nunca lê o banco real');
  assert.match(ROTEIRO, /mkdtempSync\(path\.join\(tmpdir\(\), 'xournal-Bp-sonda-'\)\)/,
    'a cópia nasce em pasta temporária própria');
});

test('xournal-Bp: escolhe grátis+imagem do provedor opencode e recusa o caminho opencode-go', () => {
  assert.deepEqual(candidatoDaSonda(CANDIDATOS), CANDIDATOS[1],
    'sem --modelo, o primeiro grátis+imagem do provedor opencode');
  assert.deepEqual(candidatoDaSonda(CANDIDATOS, 'opencode/nemotron-3.5-super-vl-free'), CANDIDATOS[2],
    '--modelo explícito entre os provados é aceito');
  assert.throws(() => candidatoDaSonda(CANDIDATOS, 'opencode-go/subq-savant-1.4-free'),
    /opencode-go.*não é do provedor opencode/s, 'o caminho da credencial recusada não é testado pela sonda');
  assert.throws(() => candidatoDaSonda(CANDIDATOS, 'opencode/nao-provado'),
    /não está entre os grátis\+imagem provados/s, 'modelo fora do catálogo para nomeado');
  assert.equal(candidatoDaSonda([CANDIDATOS[0]]), null, 'sem candidato opencode, o veredito é recusado');
});

test('xournal-Bp: veredito aceito só com o token da imagem; falha do provedor é recusado', () => {
  assert.equal(classificarSonda({fim: 'succeeded', textoAssistente: 'A página diz QUATERNIAO 7429'}), 'aceito');
  assert.equal(classificarSonda({fim: 'failed', textoAssistente: '', erros: [{mensagem: 'Invalid credential'}]}), 'recusado');
  assert.equal(classificarSonda({fim: 'interrupted', textoAssistente: ''}), 'recusado');
  assert.equal(classificarSonda({fim: 'succeeded', textoAssistente: 'sem o token'}), 'inconclusivo');
  assert.equal(classificarSonda({fim: 'idle', textoAssistente: ''}), 'inconclusivo');
});

test('xournal-Bp: saída sanitizada não leva token, Basic, chave nem data URL', () => {
  const entrada = ['Bear' + 'er abc.def-123', 'Bas' + 'ic b3BlbmNvZGU=', 'sk-' + '1234567890',
    'data:image/png;base64,' + 'QUJDREVG',
    'chave ' + '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'].join(' ');
  const limpo = sanitizarSonda(entrada);
  assert.ok(!limpo.includes('abc.def-123') && !limpo.includes('b3BlbmNvZGU')
    && !limpo.includes('sk-' + '1234567890') && !limpo.includes('QUJDREVG')
    && !limpo.includes('0123456789abcdef'),
  `segredo vazou na sanitização: ${limpo}`);
  assert.match(limpo, /Bearer <redigido>/);
  assert.match(limpo, /Basic <redigido>/);
  assert.match(limpo, /sk-<redigido>/);
  assert.match(limpo, /data:image\/<redigido>/);
});

test('xournal-Bp: sonda usa o isolamento comum, o catálogo custo-zero+imagem e limpa só o PID lançado', () => {
  for (const marcador of ['criarBaseIsolada(', 'ambienteIsolado(', 'lancarAppIsolado', 'registrarRaizDaProva(',
    'encerrarOpencodeServeDaBaseSincrono(', 'exigirSemServeSobrevivente(']) {
    assert.ok(ROTEIRO.includes(marcador), `sonda usa ${marcador}`);
  }
  assert.match(ROTEIRO, /modelosCustoZeroDoCatalogo\(catalogo, \{imagem: true\}\)/,
    'o catálogo é filtrado pelo módulo único (custo zero + imagem)');
  assert.match(ROTEIRO, /files: \[\{type: 'file', mime: 'image\/png', uri\}\]/, 'o prompt leva a imagem como file+uri');
  assert.match(ROTEIRO, /data:image\/png;base64/, 'a imagem vai embutida como data URL');
  assert.match(ROTEIRO, /filho\.kill\('SIGTERM'\)/, 'encerra o serve pelo PID lançado');
  assert.match(ROTEIRO, /filho\.kill\('SIGKILL'\)/, 'insiste pelo PID lançado');
  const proibidos = ['pk' + 'ill', 'kill' + 'all', 'pg' + 'rep'];
  const padraoProibido = new RegExp(`\\b(?:${proibidos.join('|')})\\b`);
  assert.ok(!padraoProibido.test(ROTEIRO), 'nunca mata por nome/padrão');
  assert.match(ROTEIRO, /apagarCopia/, 'apaga a cópia temporária no fim');
  assert.match(ROTEIRO, /path\.basename\(copia\)\.startsWith\('xournal-Bp-sonda-'\)/,
    'só apaga a pasta que a própria sonda criou');
  assert.match(ROTEIRO, /writeFileSync\(path\.join\(saida, 'sonda-credencial\.json'\)/,
    'grava o resultado sanitizado fora da cópia');
  assert.match(ROTEIRO, /process\.exitCode = veredito === 'aceito' \? 0 : 3/,
    'código de saída nomeado: 0 aceito, 3 recusado/inconclusivo');
});
