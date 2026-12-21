// F3 (A1): contrato curado do diário da promoção — os cinco comandos usam o
// diretório do host (sem `dirCasca`), `arquivos` só por rótulo `{desk,config}`
// (sem `caminho`) e o shim/`casca.html` regenerado falam o mesmo contrato.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const RAIZ = new URL('..', import.meta.url);
const ler = (relativo) => readFileSync(new URL(relativo, RAIZ), 'utf8').replace(/\r\n/g, '\n');

/** Bloco do objeto de argumentos de um `invoke('comando', { ... })`. */
function blocoInvoke(fonte, comando) {
  const marca = `invoke('${comando}', {`;
  const inicio = fonte.indexOf(marca);
  assert.ok(inicio >= 0, `fonte sem invoke de ${comando}`);
  const fim = fonte.indexOf('})', inicio);
  assert.ok(fim > inicio, `bloco de ${comando} sem fechamento`);
  return fonte.slice(inicio, fim + 2);
}

const ESPERADOS = [
  ['casca_livre_diario_abrir', ['arquivos', 'registro', 'token']],
  ['casca_livre_diario_marcar', ['fase', 'token']],
  ['casca_livre_diario_restaurar', ['token']],
  ['casca_livre_diario_concluir', ['token']],
];

for (const arquivo of ['casca-real/shim-boot.mjs', 'casca.html']) {
  test(`F3 contrato: ${arquivo} manda só token/fase/rótulos no diário, sem dirCasca/caminho`, () => {
    const fonte = ler(arquivo);
    for (const [comando, chaves] of ESPERADOS) {
      const bloco = blocoInvoke(fonte, comando);
      for (const chave of chaves) {
        assert.match(bloco, new RegExp(`\\b${chave}\\b`), `${arquivo}: ${comando} sem ${chave}\n${bloco}`);
      }
      assert.ok(!bloco.includes('dirCasca'), `${arquivo}: ${comando} ainda manda dirCasca\n${bloco}`);
      assert.ok(!bloco.includes('caminho'), `${arquivo}: ${comando} ainda manda caminho\n${bloco}`);
    }
    assert.ok(
      fonte.includes("listarDiarios: () => invoke('casca_livre_diarios_listar'),"),
      `${arquivo}: listarDiarios deve invocar sem argumentos`,
    );
    assert.ok(
      !fonte.includes("invoke('casca_livre_diarios_listar', {"),
      `${arquivo}: listarDiarios não pode mandar dirCasca`,
    );
    assert.ok(!fonte.includes('caminhosDiario'), `${arquivo}: caminhosDiario não deve mais existir`);
  });
}

test('F3 contrato: livre-materiais.mjs monta arquivos só por rótulo e sem caminhosDiario', () => {
  const fonte = ler('casca-real/livre-materiais.mjs');
  assert.ok(!fonte.includes('caminhosDiario'), 'livre-materiais.mjs não usa caminhosDiario');
  const inicio = fonte.indexOf('const arquivos = [');
  assert.ok(inicio >= 0, 'livre-materiais.mjs sem o bloco de arquivos do diário');
  const fim = fonte.indexOf('];', inicio);
  assert.ok(fim > inicio, 'bloco de arquivos sem fechamento');
  const bloco = fonte.slice(inicio, fim + 2);
  assert.ok(bloco.includes("{rotulo: 'desk'}"), `arquivos sem desk:\n${bloco}`);
  assert.ok(bloco.includes("{rotulo: 'config'}"), `arquivos sem config:\n${bloco}`);
  assert.ok(!bloco.includes('caminho'), `arquivos ainda carrega caminho:\n${bloco}`);
  assert.ok(!bloco.includes('descritor'), `arquivos ainda carrega descritor:\n${bloco}`);
  assert.ok(!fonte.includes('descriptorFile: caminhos'), 'registro não deriva descritor de caminhos');
  assert.ok(
    fonte.includes("configFile: 'config', deskFile: 'desk'"),
    'registro usa marcadores de rótulo (presença), não caminhos do renderer',
  );
});

test('F3 contrato: Rust do diário só aceita rótulos fechados e deriva estado/config do host', () => {
  const fonte = ler('src-tauri/src/promocao_diario.rs');
  for (const proibido of ['dir_casca', 'ArquivoDiario']) {
    assert.ok(!fonte.includes(proibido), `promocao_diario.rs ainda contém ${proibido}`);
  }
  assert.ok(fonte.includes('fn arquivo_do_rotulo(rotulo: &str)') && fonte.includes('"desk" => Some("estado.json")')
    && fonte.includes('"config" => Some("config.json")'), 'rótulos fechados devem derivar estado.json/config.json');
  assert.ok(fonte.includes('fn backup_do_rotulo(rotulo: &str)') && fonte.includes('format!("backups/{rotulo}")'),
    'backup derivado deve ser backups/<rotulo>');
  assert.ok(fonte.includes('fn caminho_do_journal_confere') && fonte.includes('normalizar_lexico'),
    'journal deve reconferir caminho normalizado contra o derivado do host');
  for (const comando of ['casca_livre_diario_abrir', 'casca_livre_diario_marcar',
    'casca_livre_diario_restaurar', 'casca_livre_diario_concluir', 'casca_livre_diarios_listar']) {
    const pos = fonte.indexOf(`pub fn ${comando}(`);
    assert.ok(pos >= 0, `comando ${comando} ausente`);
    const fim = fonte.indexOf('\n}\n', pos);
    const corpo = fonte.slice(pos, fim);
    assert.ok(corpo.includes('garantir_remetente(&webview, comando)'), `${comando} sem guarda de remetente`);
    assert.ok(corpo.includes('casca_dir_do_estado(&estado, comando)'), `${comando} sem diretório do estado do host`);
    const assinatura = fonte.slice(pos, fonte.indexOf('{', pos));
    assert.ok(!assinatura.includes('dir_casca') && !assinatura.includes('dirCasca')
      && !assinatura.includes('caminho'), `${comando} aceita caminho livre`);
  }
});
