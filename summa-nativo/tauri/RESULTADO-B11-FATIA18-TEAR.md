# B.11 fatia 18 — tear no porte Tauri: resultado

O tear entrou no porte como devDependency oficial (`@anomaly/tear` 0.3.1) e
ganhou 12 propriedades PBT em `node:test` mais 1 modelo MBT com rodadas
concorrentes. O tear achou **um bug real** — o B2 da revisão da fatia 10
(`enviarTextoCartao` enviava com a rodada travada): corrigido em 3 linhas com
as propriedades como regressão. Um segundo achado (reordenação de quadros no
tradutor do tutor) ficou registrado como limite nomeado com tokens, porque o
comportamento é idêntico ao host fiel 1.5.3. Suíte final verde: `npm test`
213/213, `test:tear` 200/200, `verify:fidelidade` e `check` verdes.

## O que foi instalado

| Peça | Versão exata (lockfile) | Onde |
|---|---|---|
| `@anomaly/tear` (devDependency, `"^0.3.1"` em [package.json](/Users/would/.t3/worktrees/Experimentos/t3-ccdfe8aa-8a97659ee1fd984a/summa-nativo/tauri/package.json:35)) | 0.3.1 | `summa-nativo/tauri/package.json` + `package-lock.json` |
| CLI nativa `@anomaly/tear-cli-darwin-arm64` (a desta máquina) | 0.3.1 | optionalDependencies do pacote acima |
| CLI nativa `@anomaly/tear-cli-win32-x64`, `@anomaly/tear-cli-linux-x64` (runners do CI) | 0.3.1 | idem, presentes no lock |
| Bun (runtime dos modelos `tear test`, já presente na máquina) | 1.4.2 | PATH local; no CI, `oven-sh/setup-bun@v2` fixado em 1.4.2 |

- `npm ci` a partir de `node_modules` apagado: instala e os quatro alvos
  (PBT + modelo) passam de novo — saída na seção Suíte final.
- `.tear-failures/` entrou no `.gitignore` do `tauri/` (o tear salva os
  contraexemplos minimizados ali; só a sonda, removida, deixou entradas).
- **Rust não entrou**: não há caso claro no nosso crate. A máquina de estados
  do atualizador (check → download → install → relaunch, assinatura) vive no
  crate externo `tauri-plugin-updater`; o nosso `src-tauri/src/lib.rs` só
  fia os comandos (`verificar_atualizacao`/`instalar_atualizacao` sobre
  `UpdaterExt`, com o resultado formatado no JSON fiel). Testar via tear ali
  seria testar o plugin de terceiros, não o porte — ver Limites.
- O pacote `tear` no npm (0.0.0, 2016) é de outro autor e sem relação;
  o oficial é `@anomaly/tear`, conforme o README do repo `anomalyco/tear`.

## Recon

### O repo anomalyco/tear

Consultado via `gh repo view anomalyco/tear` + README raw + a skill de agente
que o repo distribui (`skills/tear/SKILL.md`, branch `dev`). Duas camadas:

- **PBT** (`@anomaly/tear/pbt` + adapter do runner, aqui `/pbt/node` para
  `node:test`): gera entradas, encolhe a falha ao contraexemplo mínimo e
  imprime token `tpbt1_…` com comando de replay nativo
  (`PBT_REPLAY=<token> node --test --test-name-pattern '<nome>$'`).
- **MBT** (`tear test <arquivo>.tear.ts`, via CLI + Bun): um host local
  embrulha o código real; o tear sorteia sequências de ações de uma tape com
  semente, roda rodadas concorrentes (`concurrency`) e confere invariantes
  nomeados a cada passo. Falha sai encolhida com token
  `tear test … --replay tpbt1_…`.

O `tear doctor` nesta máquina: `PASS tear doctor — Host: macos/aarch64,
bun: 1.4.2, node: v26.13.1` (engines do pacote: node >= 18; CI usa node 22).

### A Summa Electron 1.5.3 já usa tear? Não.

Só leitura em `/tmp/summa-nativo-ref` (nada editado lá):

- `grep -rin tear desk/package.json` → **zero**. As devDependencies da 1.5.3
  são `@eslint/js`, `@playwright/test`, `@stryker-mutator/core`,
  `electron-vite`, `eslint`, **`fast-check` 4.11.0**, `globals`, `typescript`,
  `vite` — ou seja, a fiel já faz property-based com fast-check; tear, não.
- Não há `Cargo.toml` na raiz nem em `desk/` (o "Rust" da 1.5.3 é Bend em
  `core/*.bend`): nada de `tear-host`/`tear-pbt` para espelhar.
- `grep -rin tear core/ desk/tests/` → só falsos positivos do substring:
  `core/conferir.bend:135-136` (`noteAria` / `check.noteAria`),
  `desk/tests/macos-switch-backfill.test.mjs:8,14` (`adoptEarlierMacosSwitch`)
  e um comentário `Teardown` em `desk/tests/settings-ime-ui.mjs:4`.
- `grep` exato por `'tear'`/`"tear"`/`@anomaly/tear`/`anomalyco/tear` em
  `*.json|*.toml|*.mjs|*.ts|*.rs` de toda a árvore (fora `node_modules`) →
  **zero**.

Conclusão do recon: introduzir o tear no porte é adoção nova (pedida do
Lucas), no espírito dos verificadores da fatia 17; não há padrão da fiel para
espelhar além do que a skill do tear ensina.

## Testes criados

Quatro áreas, cada uma na camada que a skill do tear prescreve (propriedade
quando o certo se diz por entrada; modelo quando depende do histórico):

| Área | Arquivo | Propriedades / modelo |
|---|---|---|
| (a) lateral: máquina de entrega sob interleavings | [tests/tear-lateral.tear.ts](/Users/would/.t3/worktrees/Experimentos/t3-ccdfe8aa-8a97659ee1fd984a/summa-nativo/tauri/tests/tear-lateral.tear.ts) | MBT `lateral-entrega`: host local sobre `criarLateral(deps)` com fake determinístico do tutor (prompt aceito + quadro de fecho). Ações: prompt (×2 textos), warm, abort, save, suspender; `concurrency: 2`, `maxSteps: 12`. Asserções: `prompt-enviado-sem-erro` (:195), `prompt-recusado-com-erro` (:199), `um-prompt-em-voo` (:204), `delivery-status-valido` (:205), `delivery-quieta` (:210), `falas-anexadas-batem-com-envios` (:213), `rascunho-veio-de-save` (:215) |
| (b) rodada travada (`roundsLocked`) | [tests/tear-rodada.test.mjs:127](/Users/would/.t3/worktrees/Experimentos/t3-ccdfe8aa-8a97659ee1fd984a/summa-nativo/tauri/tests/tear-rodada.test.mjs:127) | PBT ×3: fases do núcleo só travam em `Tentando` (:127); sequências travar/destravar intercaladas com prompt do lateral, prompt principal e texto do cartão (:137, com `.example([['travar','promptCartao']])` de regressão do B2); lote `Promise.all` travado sem tocar o tutor (:178, `.example([true])`) |
| (c) tradutor SSE do tutor | [tests/tear-tutor.test.mjs:57](/Users/would/.t3/worktrees/Experimentos/t3-ccdfe8aa-8a97659ee1fd984a/summa-nativo/tauri/tests/tear-tutor.test.mjs:57) | PBT ×5 sobre `criarTradutorTutor`: fila pré-aceite sai após `agent_start` (:57); deltas em ordem concatenam (:76); `ended` completa o sufixo e duplicado não duplica (:90); mensagens alternadas particionam sem perder texto (:109); `tool.called` duplicado não duplica a peça (:127) |
| (e) fatos async de passividade | [tests/tear-passividade.test.mjs:56](/Users/would/.t3/worktrees/Experimentos/t3-ccdfe8aa-8a97659ee1fd984a/summa-nativo/tauri/tests/tear-passividade.test.mjs:56) | PBT ×4 sobre `criarPassividade`: dois `mtimeXopp` em voo resolvendo fora de ordem não se cruzam (controle diferencial sequencial) (:56); só número finito vira mtime (:88); dispensa fora do escopo recusa sem gravar (:105); registrar duas vezes no dia eleva `raised` (:131) |

A área (d) atualizador ficou de fora pela justificativa da seção de
instalação (máquina de estados no plugin externo; nosso Rust é só fiação).

As fábricas existentes foram usadas sem editar código das fatias 11/12 nem
`casca-real/src/` (byte-fiel): `criarLateral` e o tradutor são importados
como estão; os fakes dos testes repetem o padrão roteirizado da fatia 10
(loja em memória, `recusaRodada` injetável, contador de POSTs), com o quadro
de fecho do turno alimentado no fake do lateral para o turno liquidar entre
envios. `shim-boot.mjs` não foi tocado.

Script novo no `package.json`: `"test:tear": "tear test tests/tear-lateral.tear.ts --runs 200"`.

## Saída real dos testes tear

### Modelo (a) — verde, 200 corridas

```text
$ npm run test:tear
PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)
```

(1,7 s de relógio nesta máquina.) A primeira corrida de fumaça, com
`--runs 20`, também passou 20/20 antes do plant abaixo.

### Prova de que o modelo fracassa (bug plantado, já revertido)

Plante temporário em `podeEnviarLateral` (`casca-real/sidechat-shim.mjs:134`,
`return true`), corrida e reversão com `git checkout` — árvore limpa depois:

```text
$ npx tear test tests/tear-lateral.tear.ts --runs 50
FAIL test lateral-entrega (tests/tear-lateral.tear.ts) — 0/1 passed, 1 failed (9 steps)
  failed: assert:um-prompt-em-voo (assert)
    check assertion um-prompt-em-voo failed at step 1: maxSimultaneos=2
    shrunk from 9 to 1 steps in 10 trials
  steps:
    1. [prompt {"text":"pergunta-0-a"} | prompt {"text":"pergunta-0-a"}]
       reply: [{"sent":true,...}, {"sent":false,"retryable":false,"uncertain":true,"appended":true,"error":"O envio foi interrompido antes da confirmação; a mensagem não é repetida automaticamente."}]
       failure: assert:um-prompt-em-voo (um-prompt-em-voo): maxSimultaneos=2
  replay: tear test tests/tear-lateral.tear.ts --test lateral-entrega --replay tpbt1_VFBCVAEBsxiADk5zZUMBAAAGAAAAAgECAAAGANvFVCI
```

O token reproduziu a mesma falha (`FAIL test lateral-entrega replay — reproduced the failure (1 steps)`, mesma asserção `um-prompt-em-voo`). Com o plant revertido, as 200 corridas voltam a passar (saída acima). Um primeiro plant no guarda redundante da linha 652 não falhou — o portão que vale é o de `podeEnviarLateral` (linha 668); registrado para não repetir a sonda no lugar errado.

### PBT (c) e (e) — verde

```text
$ node --test tests/tear-tutor.test.mjs tests/tear-passividade.test.mjs
✔ tradutor: quadro pré-aceite sai depois do agent_start, na ordem
✔ tradutor: deltas em ordem fecham com o texto concatenado
✔ tradutor: ended completa o sufixo e duplicado não duplica
✔ tradutor: mensagens alternadas particionam os deltas sem perder texto
✔ tradutor: tool.called duplicado não duplica a peça
✔ passividade: mtimes em voo resolvendo fora de ordem não se cruzam
✔ passividade: só número finito vira mtime; o resto vira null
✔ passividade: dispensa fora do escopo recusa sem gravar
✔ passividade: registrar duas vezes no dia eleva o raised do contexto
ℹ pass 9 / fail 0
```

### Prova de que o PBT fracassa (bug plantado, já revertido)

Plante temporário `JANELA_REGISTRO_DIAS = 0` em `casca-real/passividade-shim.mjs:13`:

```text
✖ passividade: registrar duas vezes no dia eleva o raised do contexto
    Verdict: AssertionFailed (seed: 9181528815652781651) — shrunk from 4 atoms to 4 atoms in 2 trials
    Replay natively: PBT_REPLAY=tpbt1_VFBCVAEAfyyIcGGpjYQEACkAAAIAAAIAAAIAAwAAAwQAAwADAfK4XNo node --test --test-name-pattern 'passividade: registrar duas vezes no dia eleva o raised do contexto$'
```

Revertido com `git checkout`; a propriedade voltou a passar na suíte final.

## Bugs achados

### B2 — texto do cartão escapava da rodada travada (corrigido)

O tear achou o B2 já nomeado em `REVISAO-B11-FATIA10.md`, por dois caminhos
independentes, antes de qualquer correção:

```text
✖ rodada: submissões intercaladas recusam travadas e passam destravadas
    Verdict: AssertionFailed (seed: 3138980402211005542) — shrunk from 20 atoms to 5 atoms in 26 trials
    Replay natively: PBT_REPLAY=tpbt1_VFBCVAEAHKx2IHswSZoFAAEAAAUAAQIABAUAAAIABgAABQEABQIAAgMBAQICAgMDAUhxUvM node --test --test-name-pattern 'rodada: submissões intercaladas recusam travadas e passam destravadas$'
    [cause]: AssertionError: promptCartao travado recusa
      actual:   { sent: true, id: 'sc-00000000-0000-4000-8000-000000000001', engine: 'opencode', streaming: false }
      expected: { sent: false, retryable: false, error: 'Sem dicas até você entregar' }

✖ rodada: lote concorrente travado recusa tudo sem tocar o tutor
    Verdict: AssertionFailed (seed: 18092089471144565414) — shrunk from 1 atoms to 1 atoms in 1 trials
    Replay natively: PBT_REPLAY=tpbt1_VFBCVAEA-6EFxpb1a_ABAQIAAQAAAeXxees node --test --test-name-pattern 'rodada: lote concorrente travado recusa tudo sem tocar o tutor$'
    [cause]: AssertionError: lateral 2 recusa   (o envio do cartão no Promise.all)
      actual:   { sent: true, ... }
      expected: { sent: false, retryable: false, error: 'Sem dicas até você entregar' }
```

Correção (3 linhas em `enviarTextoCartao`, `casca-real/sidechat-shim.mjs:982-985`):
o mesmo portão que `sidechatPrompt` já aplicava — consulta `deps.recusaRodada()`
e devolve `{sent: false, retryable: false, error: recusa}` antes de
`enviarInterno`. Regressão: as próprias propriedades tear, com os dois
contraexemplos mínimos pinados via `.example(...)`. Depois da correção, os
dois tokens acima rodam verdes no replay (`fail 0`), e a propriedade completa
passa nas 100 corridas aleatórias.

Sobreposição conhecida: a fatia 13 (escopo próprio B1–B4) toca o mesmo arquivo
e o mesmo B2. Este commit (`d9355bb`) não é emenda dela — no merge, o diff do
B2 coincide e resolve trivialmente; B1/B3/B4 seguem intocados aqui.

### Sonda ordem-do-fio — limite nomeado, sem correção (paridade com a fiel)

Sonda temporária (arquivo apagado, código no Apêndice) sobre o tradutor do
tutor, fora da suíte commitada:

```text
✖ sonda: ended antes dos deltas
    Verdict: AssertionFailed (seed: 9511565906223608562)
    Minimal counterexample: ["a"]   →   'aa' !== 'a'
    Replay: PBT_REPLAY=tpbt1_VFBCVAEAyKbzeFIlJUEDAAEAAAMAAAIABAAAAwEAAwIAAgMBAQiotbI

✖ sonda: delta duplicado no fio
    Verdict: AssertionFailed (seed: 7055965867769419814)
    Minimal counterexample: ["a"]
    Replay: PBT_REPLAY=tpbt1_VFBCVAEAKV75_Xw1SMoDAAEAAAMAAAIABAAAAwEAAwIAAgMBAbATEno
```

Leitura: se `session.text.ended` (texto inteiro) chega **antes** dos deltas
que ele resume, os deltas tardios somam de novo por cima (`'a'` vira `'aa'`);
um delta duplicado no fio também duplica. **Não corrigi**: o comportamento é
byte-a-byte o do host fiel 1.5.3 — `desk/src/agents/opencode-events.cjs`,
`textEnded` (linhas 128–143: prefixo → delta do sufixo; igual → nada;
divergente → substitui em silêncio) e `textDelta` (linhas 100–126: anexa sem
deduplicar) têm a mesma semântica do `fimDeTexto`/`deltaDe` do porte
(`casca-real/tutor-fake.mjs:577-591`). Colocar uma guarda de deduplicação só
no porte faria o número divergir da fiel sob o mesmo fio. A premissa real é
de transporte: SSE numa conexão só é ordenado e sem reentrega; se um dia o
transporte reconectar com replay, a correção pertence aos dois lados juntos
(fiel + porte), não a esta fatia. Registrado aqui com tokens, como pedido —
não escondido nem virado teste verde falso.

Nenhum outro bug: modelo (a) 200/200, PBT (c)/(e) verdes de primeira, e a
propriedade de fases (b) verde de primeira.

## CI

Passo aditivo em `.github/workflows/summa-nativo-tauri-builds.yml` (+14
linhas, logo depois do `npm test`): `oven-sh/setup-bun@v2` com
`bun-version: "1.4.2"` + `npm run test:tear` nos três sistemas. As
propriedades PBT (12) já correm dentro do `npm test` existente, sem Bun.

- YAML validado localmente com dois parsers (ruby e js-yaml): ok.
- Os três runners têm pacote CLI publicado correspondente no lock
  (darwin-arm64 = macos-15, win32-x64, linux-x64 — versões conferidas na
  seção de instalação). **Não afirmo verde nos três**: sem push nesta fatia
  (regra da casa), a prova local é só macOS arm64; o resultado terminal do
  workflow é a conferência do push do orquestrador. Se algum runner falhar
  por binário/Bun, o passo nomeado é `Testes tear de modelo (200 corridas
  determinísticas)` e o log dele diz qual peça faltou.

## Limites honestos

- **(d) atualizador não coberto pelo tear** — a máquina de estados é do
  `tauri-plugin-updater` (crate externo); o Rust nosso só fia comandos. Um
  host Rust do tear testaria o plugin, não o porte. Cobertura do atualizador
  segue a do `updater-teste/` existente.
- **Modelo só local**: o MBT roda como host local (sem `--schedule`, sem
  hosts de processo). A concorrência é a das rodadas do tear (2 ações no
  mesmo tick) sobre microtasks do JS — não há atores nem rede real atrás,
  por desenho (determinístico é o ponto).
- **Roteiro do fake do tutor no modelo**: prompt sempre aceito + fecho
  imediato do turno. Recusa HTTP, timeout e turno que nunca fecha não foram
  modelados (a fatia 10 já cobre recusa/uncertain pontualmente).
- **Sonda ordem-do-fio sem teste commitado**: achado registrado acima com
  tokens; as entradas ficaram em `.tear-failures/sonda_*.jsonl` (ignorado
  pelo git). Para reproduzir, recrie a sonda do Apêndice e rode o replay.
- **Sementes**: as corridas aleatórias do PBT sorteiam semente nova a cada
  execução nos dois ambientes; qualquer falha futura sai com token, como as
  deste documento — comportamento esperado do tear, não flakiness aleatória
  sem rastro.
- **Bun no CI via action de terceiro** (`oven-sh/setup-bun`): é a via oficial
  documentada para Bun no GitHub Actions; pinada em 1.4.2 (a versão provada
  localmente). Nenhum outro sistema fora os três do workflow é afirmado.

## Suíte final e limpeza

```text
$ npm test                  → ℹ tests 213 / pass 213 / fail 0   (201 anteriores + 12 tear)
$ npm run test:tear         → PASS test lateral-entrega — 200/200 passed, 0 failed (2400 steps)
$ npm run verify:fidelidade → ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu)
$ npm run check             → sintaxe ok em 143 arquivos
$ rm -rf node_modules && npm ci && npm run test:tear   → instala do lock e passa 200/200;
                              PBTs rodados de novo após o ci: 12/12
```

Limpeza conferida ao fim: `git status` limpo fora os commits desta fatia;
nenhum `tear`/`bun` residual (`ps` sem processo meu); trava do `pesado.sh`
nunca tomada (nenhum build cargo nesta fatia); sonda temporária apagada;
disco antes de qualquer passo pesado: `df` com 45.832.692 KiB livres em `/`
(piso 26.214.400). Nenhuma captura de GUI foi feita (esta fatia não tem prova
visual); havia prova alheia rodando no início (`provar-tauri-b11f12`), não
disputada.

## Commits desta fatia (sem trailer, sem push)

```text
058d68d summa-nativo/tauri: instala tear 0.3.1 (devDependency) para testes determinísticos
27a0631 summa-nativo/tauri: teste tear modelo do lateral (entrega sob concorrência)
d9355bb summa-nativo/tauri: tear acha B2 — texto do cartão respeita a rodada travada
8934b3d summa-nativo/tauri: propriedades tear do tradutor do tutor e da passividade
6bef9ef summa-nativo/tauri: CI roda os testes tear de modelo nos três sistemas
+ este RESULTADO
```

## Apêndice — código da sonda ordem-do-fio (não commitado)

```js
// @ts-check
import assert from 'node:assert/strict';
import {gen, property} from '@anomaly/tear/pbt';
import {propTest} from '@anomaly/tear/pbt/node';
import {criarTradutorTutor} from '../casca-real/tutor-fake.mjs';

const PEDACOS = gen.array(gen.constantFrom('a', 'bc', 'xyz'), {minLength: 1, maxLength: 4});

function montar() {
  const emitidos = [];
  const tradutor = criarTradutorTutor({emitir: (e) => emitidos.push(e), conversationId: 'c', agora: () => 0});
  return {tradutor, emitidos};
}
function textoFinal(emitidos) {
  const fechos = emitidos.filter((e) => e.type === 'message_end');
  const ultimo = fechos[fechos.length - 1];
  const conteudo = Array.isArray(ultimo?.message?.content) ? ultimo.message.content : [];
  return conteudo.filter((p) => p?.type === 'text').map((p) => String(p.text || '')).join('');
}

propTest('sonda: ended antes dos deltas', property(PEDACOS, (pedacos) => {
  const completo = pedacos.join('');
  const {tradutor, emitidos} = montar();
  tradutor.abrirTurno('r');
  tradutor.receberSse('session.text.ended', {assistantMessageID: 'm1', text: completo});
  for (const p of pedacos) tradutor.receberSse('session.text.delta', {assistantMessageID: 'm1', delta: p});
  tradutor.receberSse('session.step.ended', {});
  assert.equal(textoFinal(emitidos), completo);
}));

propTest('sonda: delta duplicado no fio', property(PEDACOS, (pedacos) => {
  const {tradutor, emitidos} = montar();
  tradutor.abrirTurno('r');
  for (const p of pedacos) {
    tradutor.receberSse('session.text.delta', {assistantMessageID: 'm1', delta: p});
    tradutor.receberSse('session.text.delta', {assistantMessageID: 'm1', delta: p});
  }
  tradutor.receberSse('session.step.ended', {});
  assert.equal(textoFinal(emitidos), pedacos.join(''));
}));
```


