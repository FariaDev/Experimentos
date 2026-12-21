// F4 (A4+M1+A5 + guarda de casca_copia_config_gravar): contrato curado do
// shim e do host. Exportar não manda runtime/materiaisDir/estudoDir/cursoNome
// (o host deriva do curso_id); importar/preparar não mandam runtime; os
// pickers nativos entregam ao host os campos backup e pacote; a config do
// backup continua passando só runtime+texto e o Rust valida o destination.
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

function assinaturaRust(fonte, comando) {
  const marca = `pub fn ${comando}(`;
  const inicio = fonte.indexOf(marca);
  assert.ok(inicio >= 0, `Rust sem comando ${comando}`);
  const fim = fonte.indexOf('{', inicio);
  assert.ok(fim > inicio, `Rust sem assinatura de ${comando}`);
  return fonte.slice(inicio, fim);
}

const ESPERADOS_SHIM = [
  ['casca_pacote_exportar', ['cursoId', 'incluirConversas', 'nomeArquivo', 'pastaDestino'], ['runtime', 'materiaisDir', 'estudoDir', 'cursoNome']],
  ['casca_pacote_preparar', ['arquivo', 'nome', 'pastaDestino'], ['runtime']],
  ['casca_pacote_importar', ['arquivo', 'nome', 'pastaDestino'], ['runtime']],
];

for (const arquivo of ['casca-real/backup-metodos-shim.mjs', 'casca.html']) {
  test(`F4 contrato: ${arquivo} manda só os campos curados de pacote`, () => {
    const fonte = ler(arquivo);
    for (const [comando, chaves, proibidas] of ESPERADOS_SHIM) {
      const blocos = [];
      let pos = 0;
      for (;;) {
        const resto = fonte.slice(pos);
        const inicio = resto.indexOf(`invoke('${comando}', {`);
        if (inicio < 0) break;
        const inicioAbs = pos + inicio;
        const fim = fonte.indexOf('})', inicioAbs);
        assert.ok(fim > inicioAbs, `${arquivo}: bloco de ${comando} sem fechamento`);
        blocos.push(fonte.slice(inicioAbs, fim + 2));
        pos = fim + 2;
      }
      assert.ok(blocos.length > 0, `${arquivo}: fonte sem invoke de ${comando}`);
      for (const bloco of blocos) {
        for (const chave of chaves) {
          assert.ok(bloco.includes(`${chave}:`), `${arquivo}: ${comando} sem ${chave}\n${bloco}`);
        }
        for (const chave of proibidas) {
          assert.ok(!bloco.includes(`${chave}:`) && !bloco.includes(`${chave},`),
            `${arquivo}: ${comando} ainda manda ${chave}\n${bloco}`);
        }
      }
    }
  });
}

for (const arquivo of ['casca-real/backup-shim.mjs', 'casca.html']) {
  test(`F4 contrato: ${arquivo} mantém casca_copia_config_gravar em runtime+texto`, () => {
    const bloco = blocoInvoke(ler(arquivo), 'casca_copia_config_gravar');
    assert.ok(bloco.includes('runtime') && bloco.includes('texto'), `${arquivo}: ${bloco}`);
    assert.ok(!bloco.includes('destination'), `${arquivo}: destination vai só dentro do texto JSON: ${bloco}`);
  });
}

for (const arquivo of ['casca-real/shim-boot.mjs', 'casca.html']) {
  test(`F4 contrato: ${arquivo} entrega os pickers de backup e pacote com campo`, () => {
    const fonte = ler(arquivo);
    const pasta = fonte.indexOf("tipo: 'pasta-criar'");
    assert.ok(pasta >= 0, `${arquivo}: sem picker pasta-criar`);
    const linhaPasta = fonte.slice(pasta, fonte.indexOf('\n', pasta));
    assert.ok(linhaPasta.includes("campo: 'backup'"), `${arquivo}: picker de backup sem campo backup: ${linhaPasta}`);
    const pacote = fonte.indexOf("tipo: 'mesa-materia'");
    assert.ok(pacote >= 0, `${arquivo}: sem picker mesa-materia`);
    const linhaPacote = fonte.slice(pacote, fonte.indexOf('\n', pacote));
    assert.ok(linhaPacote.includes("campo: 'pacote'"), `${arquivo}: picker de pacote sem campo pacote: ${linhaPacote}`);
  });
}

test('F4 contrato: backup-metodos-shim não deriva mais estudoDir no JS', () => {
  const fonte = ler('casca-real/backup-metodos-shim.mjs');
  assert.ok(!fonte.includes('pastaEstudoDoCurso'));
  assert.ok(!fonte.includes('materiaisDir'));
  assert.ok(!fonte.includes('cursoNome'));
  const backup = ler('casca-real/backup-shim.mjs');
  assert.ok(!backup.includes('pastaEstudoDoCurso'));
});

test('F4 contrato Rust: comandos com guarda, assinaturas curadas e EstadoPacote gerenciado', () => {
  const pacote = ler('src-tauri/src/pacote.rs');
  const copia = ler('src-tauri/src/copia.rs');
  const lib = ler('src-tauri/src/lib.rs');
  const concessoes = ler('src-tauri/src/concessoes.rs');
  const janela = ler('src-tauri/src/janela.rs');

  for (const [comando, proibidos] of [
    ['casca_pacote_preparar', ['runtime', 'materiais_dir', 'estudo_dir', 'curso_nome']],
    ['casca_pacote_importar', ['runtime', 'materiais_dir', 'estudo_dir', 'curso_nome']],
    ['casca_pacote_exportar', ['runtime', 'materiais_dir', 'estudo_dir', 'curso_nome']],
  ]) {
    const assinatura = assinaturaRust(pacote, comando);
    assert.ok(assinatura.includes('webview'), `${comando}: sem webview`);
    assert.ok(assinatura.includes('concessoes'), `${comando}: sem EstadoConcessoes`);
    assert.ok(assinatura.includes('estado'), `${comando}: sem EstadoConfig`);
    if (comando === 'casca_pacote_importar') assert.ok(assinatura.includes('estado_pacote'));
    if (comando === 'casca_pacote_exportar') assert.ok(assinatura.includes('curso_id'));
    for (const proibido of proibidos) {
      assert.ok(!assinatura.includes(`${proibido}:`), `${comando}: assinatura aceita ${proibido}`);
    }
    const inicio = pacote.indexOf(`pub fn ${comando}(`);
    const corpo = pacote.slice(inicio, pacote.indexOf('\n}', inicio));
    assert.ok(corpo.includes(`garantir_remetente(&webview, "${comando}")`), `${comando}: sem garantir_remetente`);
  }
  for (const trecho of ['EstadoPacote', 'preparar_pacote_em', 'importar_pacote_em', 'exportar_pacote_em', 'estudo_dir_do_curso']) {
    assert.ok(pacote.includes(trecho), `pacote.rs sem ${trecho}`);
  }
  assert.ok(pacote.includes('registrar_import') && pacote.includes('importId'));
  assert.ok(lib.includes('.manage(pacote::EstadoPacote::novo())'), 'lib.rs sem manage(EstadoPacote)');
  assert.ok(copia.includes('pub(crate) fn gravar_config_em'));
  assert.ok(copia.includes('pub(crate) fn pasta_backup_autorizada'));
  const assinaturaConfig = assinaturaRust(copia, 'casca_copia_config_gravar');
  assert.ok(assinaturaConfig.includes('webview') && assinaturaConfig.includes('concessoes'));
  const inicioConfig = copia.indexOf('pub fn casca_copia_config_gravar(');
  const corpoConfig = copia.slice(inicioConfig, copia.indexOf('\n}', inicioConfig));
  assert.ok(corpoConfig.includes('garantir_remetente(&webview, "casca_copia_config_gravar")'));
  assert.ok(concessoes.includes('conceder_pasta_fluxo') && concessoes.includes('conceder_pacote'));
  assert.ok(janela.includes('campo == Some("backup")') && janela.includes('campo == Some("pacote")'));
});
