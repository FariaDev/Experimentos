// @ts-check
/* Servidor MCP `mesa` da casca Tauri (B.8): o mesmo desenho do cliente real
   (`desk/src/extensions/mesa-geogebra/client.mjs` + `mesa-activity/client.mjs`
   da 1.5.3) — um arquivo de ponte {port, token} e HTTP loopback ao dono do
   app, que responde executando na janela. Aqui o dono é o Rust, que repassa
   cada pedido à casca (`casca-mesa-pedido`) e espera a resposta da ponte.
   JSON-RPC por linha no stdio, como o servidor real (`server.mjs`).

   Recorte B.8: geogebra, quiz, perguntar, salvar_nota,
   previsualizar_atividade, criar_atividade, ver_peca. As demais ferramentas
   do catálogo 1.5.3 (calcular, buscar_material, ver_progresso, criar_pdf,
   listar_materiais, propor_revisao, ver_figura, criar_peca) ficam fora —
   DECISÃO B.8 nº 9 no RESULTADO-B8.md. */

import http from 'node:http';
import fs from 'node:fs';

/** Lê o arquivo da ponte (`{port, token}`); sem ele, o servidor não tem dono. */
function lerPonte() {
  const caminho = process.env.SUMMA_MESA_BRIDGE || process.env.LEARNING_DESK_GGB_BRIDGE || '';
  const bruto = JSON.parse(fs.readFileSync(caminho, 'utf8'));
  return {port: Number(bruto.port), token: String(bruto.token || '')};
}

/** POST loopback ao dono do app; o corpo é o resultado que a casca montou. */
function chamarDono(caminho, corpo) {
  return new Promise((resolve, reject) => {
    const ponte = lerPonte();
    const dados = JSON.stringify(corpo || {});
    const pedido = http.request(
      {hostname: '127.0.0.1', port: ponte.port, path: caminho, method: 'POST', timeout: 30000,
       headers: {'content-type': 'application/json', 'content-length': Buffer.byteLength(dados), 'x-summa-token': ponte.token}},
      (resposta) => {
        const partes = [];
        resposta.on('data', (parte) => partes.push(parte));
        resposta.on('end', () => {
          const texto = Buffer.concat(partes).toString('utf8');
          let valor = null;
          try { valor = JSON.parse(texto); } catch { /* corpo vazio */ }
          if (resposta.statusCode >= 200 && resposta.statusCode < 300) resolve(valor);
          else reject(new Error(`ponte ${caminho} respondeu HTTP ${resposta.statusCode}: ${String(valor?.error || texto).slice(0, 200)}`));
        });
      },
    );
    pedido.on('timeout', () => pedido.destroy(new Error(`ponte ${caminho} sem resposta em 30 s`)));
    pedido.on('error', reject);
    pedido.end(dados);
  });
}

/**
 * Uma chamada de ferramenta → conteúdo MCP. Os textos de sucesso espelham os
 * do guia real (`mesa-geogebra/guide.mjs`, `summa-mcp/tools.mjs`): o modelo lê
 * a mesma frase nos dois lados.
 * @param {string} nome
 * @param {Record<string, any>} args
 * @returns {Promise<{content: any[], isError?: boolean}>}
 */
async function chamarFerramenta(nome, args) {
  const texto = (/** @type {string} */ valor, /** @type {boolean} */ erro = false) => ({
    content: [{type: 'text', text: valor}], ...(erro ? {isError: true} : {}),
  });
  try {
    if (nome === 'geogebra') {
      const acao = String(args.action || 'run');
      const caminho = acao === 'state' ? '/state' : acao === 'screenshot' ? '/screenshot' : '/run';
      const dados = await chamarDono(caminho, {command: String(args.command || ''), continuar: args.continuar === true});
      if (acao === 'screenshot') {
        const png = String(dados?.png || '').replace(/^data:image\/png;base64,/, '');
        return {content: [{type: 'image', data: png, mimeType: 'image/png'}, {type: 'text', text: 'Captura do GeoGebra anexada.'}]};
      }
      if (acao === 'state') return texto(`Estado do GeoGebra: ${JSON.stringify(dados?.state ?? dados ?? null)}`);
      return texto(dados?.error ? `O GeoGebra recusou o comando: ${dados.error}` : `Comando executado. ${typeof dados?.state === 'string' ? dados.state : ''}`.trim());
    }
    if (nome === 'quiz' || nome === 'perguntar') {
      const dados = await chamarDono('/card', {kind: nome, args});
      return texto(`Cartão criado: ${dados?.id || ''}`.trim());
    }
    if (nome === 'salvar_nota') {
      const dados = await chamarDono('/card', {kind: 'note', args});
      return texto(`Nota salva: ${dados?.titulo || args.titulo || ''}`.trim());
    }
    if (nome === 'previsualizar_atividade') {
      const dados = await chamarDono('/activity/preview', {spec: args});
      const erros = Array.isArray(dados?.errors) ? dados.errors : [];
      return texto(
        `Prévia medida (previaId "${dados?.previaId || ''}"): altura ${dados?.height ?? 0}px` +
        (erros.length ? `; erros: ${erros.join(' | ')}` : '; sem erros.'),
      );
    }
    if (nome === 'criar_atividade' || nome === 'criar_peca') {
      const dados = await chamarDono('/activity/publish', {previaId: args.previaId || '', spec: args, piece: nome === 'criar_peca'});
      return texto(`Quadro publicado: ${dados?.id || ''} v${dados?.version ?? 1}`.trim());
    }
    if (nome === 'ver_peca') {
      const dados = await chamarDono('/piece', {pecaId: String(args.pecaId || '')});
      return texto(JSON.stringify(dados ?? null));
    }
    return texto(`Ferramenta ${nome} fora do recorte B.8 do MCP mesa na casca Tauri.`, true);
  } catch (erro) {
    return texto(`Ferramenta ${nome} indisponível: ${erro instanceof Error ? erro.message : String(erro)}`, true);
  }
}

const FERRAMENTAS = [
  {name: 'geogebra', description: 'Executa comandos de construção no GeoGebra da Mesa (ação run), lê o estado (state) ou captura a tela (screenshot).', inputSchema: {type: 'object', properties: {action: {type: 'string', enum: ['run', 'state', 'screenshot']}, command: {type: 'string'}, continuar: {type: 'boolean'}}}},
  {name: 'quiz', description: 'Mostra um cartão de múltipla escolha na Mesa.', inputSchema: {type: 'object', properties: {question: {type: 'string'}, options: {type: 'array'}, correct: {}, explanation: {type: 'string'}}}},
  {name: 'perguntar', description: 'Mostra um cartão de perguntas abertas na Mesa.', inputSchema: {type: 'object', properties: {questions: {type: 'array'}}}},
  {name: 'salvar_nota', description: 'Salva uma nota no curso do aluno.', inputSchema: {type: 'object', properties: {titulo: {type: 'string'}, conteudo: {type: 'string'}}}},
  {name: 'previsualizar_atividade', description: 'Mede uma atividade HTML antes de publicar (prévia com altura e erros de console).', inputSchema: {type: 'object', properties: {kind: {type: 'string'}, title: {type: 'string'}, html: {type: 'string'}, css: {type: 'string'}, js: {type: 'string'}}}},
  {name: 'criar_atividade', description: 'Publica a atividade medida como quadro da conversa.', inputSchema: {type: 'object', properties: {previaId: {type: 'string'}, kind: {type: 'string'}, title: {type: 'string'}, html: {type: 'string'}, css: {type: 'string'}, js: {type: 'string'}}}},
  {name: 'ver_peca', description: 'Lê o conteúdo de uma peça publicada.', inputSchema: {type: 'object', properties: {pecaId: {type: 'string'}}}},
];

/** Uma linha JSON-RPC → resposta (ou null para notificação). */
async function tratarLinha(linha) {
  let rpc;
  try { rpc = JSON.parse(linha); } catch { return null; }
  if (rpc.method === 'initialize' && rpc.id !== undefined) {
    return {jsonrpc: '2.0', id: rpc.id, result: {protocolVersion: '2025-06-18', capabilities: {tools: {}}, serverInfo: {name: 'mesa', version: 'b8'}}};
  }
  if (rpc.method === 'tools/list' && rpc.id !== undefined) {
    return {jsonrpc: '2.0', id: rpc.id, result: {tools: FERRAMENTAS}};
  }
  if (rpc.method === 'tools/call' && rpc.id !== undefined) {
    const params = rpc.params || {};
    const resultado = await chamarFerramenta(String(params.name || ''), params.arguments || {});
    return {jsonrpc: '2.0', id: rpc.id, result: resultado};
  }
  return null;
}

let resto = '';
let fila = Promise.resolve();
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  resto += chunk;
  let fim = resto.indexOf('\n');
  while (fim >= 0) {
    const linha = resto.slice(0, fim);
    resto = resto.slice(fim + 1);
    if (linha.trim()) {
      fila = fila.then(async () => {
        const resposta = await tratarLinha(linha);
        if (resposta) process.stdout.write(JSON.stringify(resposta) + '\n');
      }).catch(() => { /* linha ruim não derruba o servidor */ });
    }
    fim = resto.indexOf('\n');
  }
});
