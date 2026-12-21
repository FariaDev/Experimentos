// @ts-check
/* Nome das ferramentas do SSE do tutor, separado do boot para ser provado em
   Node: `session.tool.called` chega sem nome e o fallback `message.part.*`
   segue a leitura da 1.5.3 (`opencode-events.cjs:271`). Ids não-string nunca
   são convertidos — `String(objeto)` cunhava a chave falsa "[object Object]". */

/** @param {unknown} valor @returns {Record<string, unknown> | null} */
function registroSseDe(valor) {
  return valor && typeof valor === 'object' && !Array.isArray(valor)
    ? /** @type {Record<string, unknown>} */ (valor)
    : null;
}

/** @param {unknown} valor @returns {string} */
function textoFerramentaSse(valor) {
  return typeof valor === 'string' && valor !== '' ? valor : '';
}

/**
 * Fonte normalizada do evento: `session.tool.*` usa o próprio `data`;
 * `message.part.updated|delta` usa `data.part` (ou o próprio `data`, como o
 * leitor fiel) e só quando a parte é de ferramenta.
 * @param {unknown} quadro
 * @returns {{fase: 'inicio' | 'chamada', fonte: Record<string, unknown>, nomeDaParte?: boolean} | null}
 */
function ferramentaDoQuadroSse(quadro) {
  const envelope = registroSseDe(quadro);
  if (!envelope || typeof envelope.type !== 'string') return null;
  const dados = registroSseDe(envelope.data) || {};
  if (envelope.type === 'session.tool.input.started') return {fase: 'inicio', fonte: dados, nomeDaParte: false};
  if (envelope.type === 'session.tool.called') return {fase: 'chamada', fonte: dados};
  if (envelope.type !== 'message.part.updated' && envelope.type !== 'message.part.delta') return null;
  const parte = registroSseDe(dados.part) || dados;
  return parte.type === 'tool' ? {fase: 'inicio', fonte: parte, nomeDaParte: true} : null;
}

/**
 * Atualiza a memória id → nome e avisa o `session.tool.called` consumido.
 * @param {unknown} quadro quadro SSE `{type,data}`
 * @param {Map<string, string>} nomesFerramentas memória id → nome
 * @param {(nome: string, entrada: Record<string, unknown>, id: string) => void} aoChamada
 */
export function observarFerramentaTutorSse(quadro, nomesFerramentas, aoChamada) {
  const alvo = ferramentaDoQuadroSse(quadro);
  if (!alvo) return;
  const {fonte} = alvo;
  const id = alvo.nomeDaParte === true ? fonte.id || fonte.callID : fonte.id;
  if (typeof id !== 'string' || id === '') return;
  if (alvo.fase === 'inicio') {
    const nomeVisto = alvo.nomeDaParte
      ? textoFerramentaSse(fonte.tool) || textoFerramentaSse(fonte.name)
      : textoFerramentaSse(fonte.name) || textoFerramentaSse(fonte.tool);
    nomesFerramentas.set(id, nomeVisto || 'tool');
    if (nomesFerramentas.size > 256) {
      const maisAntigo = nomesFerramentas.keys().next().value;
      if (maisAntigo) nomesFerramentas.delete(maisAntigo);
    }
    return;
  }
  const nome = textoFerramentaSse(fonte.name) || textoFerramentaSse(fonte.tool) || nomesFerramentas.get(id) || '';
  nomesFerramentas.delete(id);
  if (!nome) return;
  aoChamada(nome, registroSseDe(fonte.input) || {}, id);
}
