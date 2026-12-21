// F6a (A2): contrato curado da promoção Livre — o host gera o token/plano,
// o shim só fala token nas operações posteriores, o picker manda `campo:
// "promocao"` e os materiais do preparo não levam caminho livre do renderer.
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

for (const arquivo of ['casca-real/shim-boot.mjs', 'casca.html']) {
  test(`F6a contrato: ${arquivo} fala token/plano do host e picker campo promocao`, () => {
    const fonte = ler(arquivo);
    assert.ok(
      fonte.includes("invoke('casca_escolher', {tipo: 'pasta', titulo: 'Onde criar a nova matéria?', campo: 'promocao'})"),
      `${arquivo}: escolherPastaPromocao deve mandar campo \"promocao\"`,
    );
    const preparar = blocoInvoke(fonte, 'casca_livre_promover_preparar');
    for (const chave of ['sessaoId', 'parentDir', 'nomePastaBase', 'materiais']) {
      assert.match(preparar, new RegExp(`\\b${chave}\\b`), `${arquivo}: preparar sem ${chave}\n${preparar}`);
    }
    for (const proibida of ['dirCasca', 'token', 'plano', 'staging']) {
      assert.ok(
        !new RegExp(`\\b${proibida}\\b`).test(preparar),
        `${arquivo}: preparar ainda manda ${proibida}\n${preparar}`,
      );
    }
    for (const comando of [
      'casca_livre_promover_plano',
      'casca_livre_promover_commit',
      'casca_livre_promover_desfazer',
      'casca_livre_promover_conferir',
      'casca_livre_promover_devolver',
      'casca_livre_promover_esquecer',
    ]) {
      const bloco = blocoInvoke(fonte, comando);
      assert.match(bloco, /\{token\}/, `${arquivo}: ${comando} deve mandar só {token}\n${bloco}`);
      for (const proibida of ['plano', 'parentDir', 'stagingPath', 'folderPath', 'dirCasca', 'sessaoId']) {
        assert.ok(
          !new RegExp(`\\b${proibida}\\b`).test(bloco),
          `${arquivo}: ${comando} ainda manda ${proibida}\n${bloco}`,
        );
      }
    }
    assert.ok(
      fonte.includes("lerAlvoPromocao: (/** @type {string} */ caminho) => invoke('casca_livre_promover_alvo', {caminho}),"),
      `${arquivo}: lerAlvoPromocao (backlog 8 BAIXOS) segue com caminho`,
    );
    assert.ok(
      !fonte.includes('tokenPromocao'),
      `${arquivo}: tokenPromocao do renderer não existe mais`,
    );
  });
}

test('F6a contrato: livre-materiais.mjs usa plano.token e materiais sem path', () => {
  const fonte = ler('casca-real/livre-materiais.mjs');
  assert.ok(!fonte.includes('tokenPromocao'), 'livre-materiais não gera token');
  assert.ok(fonte.includes('const token = String(plano.token);'), 'token vem do plano do host');
  const inicio = fonte.indexOf('materiais: tituloAtual.materials.map(');
  assert.ok(inicio >= 0, 'bloco de materiais do preparo presente');
  const fim = fonte.indexOf('})),', inicio);
  assert.ok(fim > inicio, 'fechamento do map de materiais');
  const bloco = fonte.slice(inicio, fim);
  for (const chave of ['name', 'bytes', 'sha256']) {
    assert.ok(bloco.includes(chave), `material do preparo sem ${chave}:\n${bloco}`);
  }
  assert.ok(!bloco.includes('path'), `material do preparo ainda leva caminho livre:\n${bloco}`);
  const preparar = fonte.slice(fonte.indexOf('await deps.prepararPromocao({'), fonte.indexOf('});', fonte.indexOf('await deps.prepararPromocao({')));
  for (const proibida of ['token', 'dirCasca', 'plano']) {
    assert.ok(!new RegExp(`\\b${proibida}\\b`).test(preparar), `prepararPromocao ainda manda ${proibida}:\n${preparar}`);
  }
});

test('F6a contrato: store passa token ao host e esquece o plano ao limpar promotion', () => {
  const fonte = ler('casca-real/livre-promocao-store.mjs');
  for (const chamada of [
    'deps.conferirPlanoPromocao(plano.token)',
    'deps.commitPromocao(aberto.token)',
    'deps.commitPromocao(plano.token)',
    'deps.desfazerPromocaoDisco(plano.token)',
    'deps.devolverPalcoPromocao(plano.token)',
  ]) {
    assert.ok(fonte.includes(chamada), `store sem ${chamada}`);
  }
  for (const antiga of [
    'conferirPlanoPromocao(plano)',
    'commitPromocao(plano)',
    'commitPromocao(aberto)',
    'desfazerPromocaoDisco(plano)',
    'devolverPalcoPromocao(plano)',
  ]) {
    assert.ok(!fonte.includes(antiga), `store ainda passa plano: ${antiga}`);
  }
  assert.equal(
    (fonte.match(/esquecerPlanoPromocao\?\.\(plano\.token\)/g) || []).length,
    4,
    'esquecer chamado nos quatro pontos que limpam promotion (colisão, retomar, desfazer, sem diário)',
  );
});

test('F6a contrato: Rust aceita só token nas operações e prepara com estado/concessões', () => {
  const promocao = ler('src-tauri/src/promocao.rs');
  const alvos = ler('src-tauri/src/promocao_alvos.rs');
  const lib = ler('src-tauri/src/lib.rs');
  const assinatura = (fonte, comando) => {
    const inicio = fonte.indexOf(`pub fn ${comando}(`);
    assert.ok(inicio >= 0, `${comando} ausente`);
    const fim = fonte.indexOf('{', inicio);
    return fonte.slice(inicio, fim);
  };
  const preparar = assinatura(promocao, 'casca_livre_promover_preparar');
  for (const obrigatorio of ['estado: tauri::State', 'concessoes: tauri::State', 'webview: tauri::Webview',
    'sessao_id: String', 'parent_dir: String', 'nome_pasta_base: String', 'materiais: Vec<MaterialPlano>']) {
    assert.ok(preparar.includes(obrigatorio), `preparar sem ${obrigatorio}: ${preparar}`);
  }
  for (const proibido of ['dir_casca', 'dirCasca', 'token', 'plano']) {
    assert.ok(!preparar.includes(proibido), `preparar aceita ${proibido}: ${preparar}`);
  }
  for (const [fonte, comando] of [
    [promocao, 'casca_livre_promover_plano'],
    [promocao, 'casca_livre_promover_commit'],
    [promocao, 'casca_livre_promover_desfazer'],
    [promocao, 'casca_livre_promover_esquecer'],
    [alvos, 'casca_livre_promover_conferir'],
    [alvos, 'casca_livre_promover_devolver'],
  ]) {
    const sig = assinatura(fonte, comando);
    for (const obrigatorio of ['estado: tauri::State', 'webview: tauri::Webview', 'token: String']) {
      assert.ok(sig.includes(obrigatorio), `${comando} sem ${obrigatorio}: ${sig}`);
    }
    for (const proibido of ['dir_casca', 'dirCasca', 'plano', 'parent_dir', 'parentDir', 'sessao_id', 'staging']) {
      assert.ok(!new RegExp(`\\b${proibido}\\b`).test(sig), `${comando} aceita ${proibido}: ${sig}`);
    }
  }
  assert.equal(
    assinatura(alvos, 'casca_livre_promover_alvo').replace(/\s+/g, ' ').trim(),
    'pub fn casca_livre_promover_alvo(caminho: String) -> Result<AlvoPromocao, String>',
    'casca_livre_promover_alvo (backlog 8 BAIXOS) não muda',
  );
  for (const registro of [
    'promocao::casca_livre_promover_preparar,',
    'promocao::casca_livre_promover_plano,',
    'promocao::casca_livre_promover_commit,',
    'promocao::casca_livre_promover_desfazer,',
    'promocao::casca_livre_promover_esquecer,',
    'promocao_alvos::casca_livre_promover_conferir,',
    'promocao_alvos::casca_livre_promover_devolver,',
  ]) {
    assert.ok(lib.includes(registro), `lib.rs sem registro ${registro}`);
  }
});
