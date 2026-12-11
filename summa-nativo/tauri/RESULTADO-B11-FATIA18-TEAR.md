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

## Adendo — nº2-estado (state-parity): BUG `ESTADO-CRU`, registrado sem correção

O diferencial roda sobre o código **real** do porte, extraído por âncoras de
`casca-real/shim-boot.mjs` e executado em VM (padrão da fatia 14): o método
`save` do desk e a função `dadosIniciais` do load, com o oráculo
`oldSave`/`oldLoad` relido de `/tmp/summa-nativo-ref/desk/tests/state-parity.mjs:21-44`
(mais o bloco CANONICAL das linhas 166–172 para o load). Entradas fora do
domínio geradas como as do oráculo (undefined, null, NaN, ±Infinity, strings
numéricas, listas e objetos vazios, inteiros fora de faixa, draft de
100001+). Sonda temporária, arquivo apagado ao fim; código integral no
Apêndice 2 e falhas salvas em `.tear-failures/sonda-estado_*.jsonl`.

O caminho do porte, confirmado por leitura: o `save` faz merge cru
(`shim-boot.mjs:1486`, `{...estadoEmMemoria, ...estado}`) e manda o JSON ao
`casca_gravar_estado` (`src-tauri/src/lib.rs:351-366`), que só valida JSON
parseável de até 1 MB e escreve cru em `estado.json`. No load, o `init`
mergeia cru sobre o estado sintético (`shim-boot.mjs:1356`) e o
`dadosIniciais` devolve esse `state` sem normalizar o layout; o caminho B7
(`config-metodos.mjs`) também não menciona clamp nem os campos (grep por
`chatWidth|pdfSplit|calcHeight|clamp` → zero). A fiel normaliza nos dois
lados (`saveState` → núcleo Bend no save; `deskLayout` no load).

**Resultado: 10 de 10 propriedades divergiram** (`tests 10 / pass 0 / fail 10`),
uma por campo — divergência nenhuma é artefato da sonda, exceto a classe
`undefined` do save, onde o merge apaga o campo do JSON (é exatamente o
comportamento do código real sob entrada undefined). Tokens (replay: recriar
a sonda do Apêndice 2 e rodar, na pasta `summa-nativo/tauri`,
`PBT_REPLAY=<token> node --test --test-name-pattern '<nome>$' tests/tear-sonda-estado.test.mjs`;
o token de 701 foi reexecutado e reproduziu `actual: 701, expected: 700`):

| Propriedade (minimal) | Actual → esperado | Token |
|---|---|---|
| save draft (null) | `null` → `''` | `tpbt1_VFBCVAEAS3YrkHBVbVcCAAIAAwYAAwAAAgMAAgMBAaZE42A` |
| save theme ('roxo', corrente 'auto') | `'roxo'` → `'auto'` | `tpbt1_VFBCVAEAyLVSRfpFkaUCAwwAAAMABAAAAQMAAQABAQMBAWPR7vg` |
| save referenceVisible (undefined) | `undefined` → `false` | `tpbt1_VFBCVAEAFjs4a4PgIpQBAAkAAgAAAQMAAVRsOzM` |
| save chatWidth (undefined) | `undefined` → `390` | `tpbt1_VFBCVAEAKhvQSu92orMCAAIAABQAAwAAAgMAAgMBAWF6kRk` |
| save calcHeight (undefined) | `undefined` → `300` (corrente) | `tpbt1_VFBCVAEA_KcRq6jCvJ4CAAIAABQAAwAAAgMAAgMBAcglp6w` |
| save pdfSplit (undefined) | `undefined` → `0.6` (corrente) | `tpbt1_VFBCVAEAkJUg2W-JXvUCAAIAABYAAwAAAgMAAgMBAS-qg3c` |
| load corrompido (chatWidth null no disco) | `null` → `390` | `tpbt1_VFBCVAEAqhEKEBmzOO8DAAYAAAMAARQABQAAAQMAAQABAgMBAgMCAWwExeE` |
| save chatWidth 701 | `701` → `700` | `tpbt1_VFBCVAEALtv5oF4xd3EBAMwhAAEAAAH7CFTx` |
| save draft 100001 chars | 100001 chars → 100000 | `tpbt1_VFBCVAEAaSGQWAQ1MHgBAKCcAQABAAABZSRkKA` |
| save chatWidth '450' | `'450'` → `450` | `tpbt1_VFBCVAEAE6rj3HshANIBAAQAAgAAAQMAAaDo2a8` |

Trechos verbais da saída real:

```text
✖ sonda-estado save: número fora de faixa grava cru acima do teto
    Verdict: AssertionFailed (seed: 15246933068470463517) — shrunk from 1 atoms to 1 atoms in 1 trials
    Replay natively: PBT_REPLAY=tpbt1_VFBCVAEALtv5oF4xd3EBAMwhAAEAAAH7CFTx node --test --test-name-pattern 'sonda-estado save: número fora de faixa grava cru acima do teto$'
      actual: 701,  expected: 700

✖ sonda-estado save: string numérica grava como string
    Verdict: AssertionFailed (seed: 8873620425909515)
      actual: '450',  expected: 450

✖ sonda-estado load: arquivo corrompido normaliza como o deskLayout fiel
    Verdict: AssertionFailed (seed: 4518572590821805308)
      actual: null,  expected: 390
```

Leitura honesta das classes: (i) `undefined` apaga o campo no merge do save;
(ii) fora de faixa grava cru; (iii) string numérica grava como string;
(iv) `NaN`/`Infinity` viram `null` no JSON; (v) draft longo grava inteiro
(teto da fiel: 100000). As bordas F32 **dentro** da faixa
(`0.200000002`/`0.799999999`) NÃO divergem — cru e clamp coincidem aí; o
problema é a ausência inteira de clamp/default/coerção, não a borda. Duas
observações fora da conta dos 6 campos: o merge do porte também persiste
campos extras que o `oldSave` descartaria (o save do porte é o estado
inteiro por desenho B.1; não conto como divergência de layout) e o
`estadoSintetico` do porte nasce com `pdfSplit: 50` (`shim-boot.mjs:214`)
onde a fiel usa fração (`.5`) — no caminho legado sondado, um `estado.json`
sem `pdfSplit` carrega `50` em vez de `0.5`.

**Correção não feita nesta fatia** (adendo explícito): normalizar no save do
shim (espelho do `saveState` fiel) e/ou no load é fatia própria — toca
`shim-boot.mjs`, fora do escopo autorizado aqui. Nome do achado para a fatia
seguinte: `ESTADO-CRU`.

## Adendo — nº3-livre (freeworkspaces-parity): superfície ausente nos shims

Não há teste: a aba Livre não está implementada em nenhum shim `*.mjs` do
porte. Prova (comandos rodados nesta worktree, saídas literais):

```text
$ grep -rin "freeworkspaces\|free-workspaces\|candidateName\|candidateFolder\|cutDraft\|maxDraftChars\|freeCourseId" summa-nativo/tauri/casca-real/*.mjs
(zero linhas)

$ ls summa-nativo/tauri/casca-real/*.cjs
(zero arquivos — o free-workspaces.cjs não existe ao lado do src/)

$ grep -rn "wireBootHosts\|boot-host" summa-nativo/tauri/casca-real/*.mjs
casca-real/shim-boot.mjs:502:     (`roundRefusal` de `boot-host.mts`, lido de `roundsLocked`). */
(só um comentário; o shim-boot nunca chama wireBootHosts)

$ grep -rn "freeworkspaces.core\|free-workspaces" casca-real/*.mjs scripts/*.mjs tests/*.mjs
(zero linhas — nenhum shim, gerador ou teste importa o núcleo nem o host)
```

O que existe, fora dos shims: o núcleo gerado byte-fiel
(`casca-real/src/generated/freeworkspaces.core.js`, manifesto de fidelidade
linha 971) e a fiação completa da aba Livre dentro do `boot-host.mts`
byte-fiel (`requireLocal('../free-workspaces.cjs')` na linha 217,
`createFreeSessionHost`, `freeId` e cia.) — caminho que o `shim-boot.mjs` do
porte não liga (nenhum import de `boot-host`, nenhum `wireBootHosts`; o
campo `free: {}` do estado sintético, `shim-boot.mjs:218`, não tem
implementação atrás). O `nucleos.tutornotes.maxTitle()` usado em
`cartao-atividades-shim.mjs:597` é outro núcleo (tutornotes), não o de
espaços livres. Como o adendo manda não editar `casca-real/src/` e não
inventar superfície, fica a prova de ausência: quando a fatia da aba Livre
fiar `free-workspaces.cjs` (ou publicar o núcleo em `nucleos-casca.mjs`), as
comparações do oráculo fiel (`desk/tests/freeworkspaces-parity.mjs:21-51`:
8 constantes, `cutDraft`, sequência `candidateName`/`candidateFolder`
-Limites.pdf/-2/-3/-10, tetos de sanitize, `CON`→`_CON`, payload
`kind: 'free'`) viram propriedades PBT diretas sobre essa superfície.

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

## Apêndice 2 — código da sonda nº2-estado (não commitado)

```js
// @ts-check
/* SONDA TEMPORÁRIA do adendo à fatia 18 (nº2-estado; não commitar): diferencial
   do save/load do porte contra o oráculo fiel de
   /tmp/summa-nativo-ref/desk/tests/state-parity.mjs (oldSave linhas 22-31,
   oldLoad linhas 32-44, bloco CANONICAL linhas 166-172), relido aqui.
   O código sob teste é o REAL de casca-real/shim-boot.mjs, extraído por
   âncoras e rodado em vm (padrão fatia 14): o método `save` do desk
   (merge em estadoEmMemoria → JSON → invoke casca_gravar_estado) e a
   função `dadosIniciais` do load. Saída registrada no RESULTADO. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {gen, property} from '@anomaly/tear/pbt';
import {propTest} from '@anomaly/tear/pbt/node';

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const fonteShim = readFileSync(path.join(RAIZ, 'casca-real/shim-boot.mjs'), 'utf8');

/* ---- oráculo fiel (cópia literal das regras de state-parity.mjs) ---- */
const clamp = (/** @type {number} */ lo, /** @type {number} */ hi, /** @type {number} */ value) =>
  Math.max(lo, Math.min(hi, value));
/** @param {any} current @param {any} value */
function oldSave(current, value) {
  return {
    draft: typeof value.draft === 'string' ? value.draft.slice(0, 100000) : '',
    theme: ['auto', 'light', 'dark'].includes(value.theme) ? value.theme : (current.theme || 'auto'),
    referenceVisible: !!value.referenceVisible,
    chatWidth: clamp(300, 700, Number(value.chatWidth) || 390),
    calcHeight: clamp(72, 900, Number(value.calcHeight) || current.calcHeight || 220),
    pdfSplit: clamp(.2, .8, Number(value.pdfSplit) || current.pdfSplit || .5),
  };
}
/** @param {any} saved @param {any} rawTheme */
function oldLoad(saved, rawTheme) {
  return {
    draft: saved.draft || '',
    theme: ['light', 'dark'].includes(rawTheme) ? rawTheme : 'auto',
    referenceVisible: saved.referenceVisible !== false,
    chatWidth: saved.chatWidth || 390,
    calcHeight: saved.calcHeight || 220,
    pdfSplit: clamp(.2, .8, Number(saved.pdfSplit) || .5),
  };
}

/** O layout corrente semeado nos dois lados (current do oráculo = memória). */
const BASE = {draft: 'base', theme: 'dark', referenceVisible: false, chatWidth: 500, calcHeight: 300, pdfSplit: .6};

/* ---- extração do código real ---- */
/** O método `save` do desk, texto exato do arquivo (sem a chave). */
function trechoSave() {
  const inicio = fonteShim.indexOf('save: async (');
  assert.ok(inicio > 0, 'âncora do save');
  const fim = fonteShim.indexOf('\n  saveConfig:', inicio);
  assert.ok(fim > inicio, 'âncora do saveConfig');
  const trecho = fonteShim.slice(inicio + 'save: '.length, fim);
  return trecho.replace(/,\s*$/, '');
}
/** `semearPlanoSeVazio` + `dadosIniciais`, texto exato do arquivo. */
function trechoDadosIniciais() {
  const inicio = fonteShim.indexOf('function semearPlanoSeVazio(');
  assert.ok(inicio > 0, 'âncora do semearPlanoSeVazio');
  const fim = fonteShim.indexOf('\n/** @type {Record<string, unknown>} */\nlet estadoEmMemoria', inicio);
  assert.ok(fim > inicio, 'âncora do fim de dadosIniciais');
  return fonteShim.slice(inicio, fim);
}

/** Monta o contexto vm com o save real e a memória semeada em `base`. */
async function montarSave(base) {
  /** @type {Array<{comando: string, estadoJson: string}>} */
  const gravados = [];
  const contexto = vm.createContext({
    estadoEmMemoria: {...base},
    invoke: async (/** @type {string} */ comando, /** @type {any} */ args) => {
      gravados.push({comando, estadoJson: String(args?.estadoJson ?? '')});
      return null;
    },
    registrarChamada: () => {},
    dispararOuvintes: () => {},
    falhasSaveSeguidas: 0,
    avisoSaveStuckAtivo: false,
    console,
  });
  vm.runInContext(`var saveMetodo = (${trechoSave()});`, contexto);
  return {contexto, gravados};
}

/** Grava `valor` pelo save real e devolve o layout do JSON que ia ao disco. */
async function gravarLayout(base, valor) {
  const {contexto, gravados} = await montarSave(base);
  await contexto.saveMetodo(valor);
  assert.equal(gravados.length, 1, 'o save grava uma vez');
  assert.equal(gravados[0]?.comando, 'casca_gravar_estado', 'o save chama o comando cru do Rust');
  return JSON.parse(gravados[0]?.estadoJson ?? '{}');
}

/** Roda o `dadosIniciais` real sobre o estado salvo corrompido. */
function carregarLayout(salvo) {
  const contexto = vm.createContext({
    estadoSintetico: () => ({...BASE, studyPlan: {tasks: [], notes: '', exams: []}, pdfs: []}),
    obterEstudoB7: () => ({planoSemeado: () => ({tasks: [{id: 'x'}], notes: '', exams: []})}),
    nomeDoPdf: (/** @type {unknown} */ caminho) => String(caminho),
    capacidadesTutor: () => null,
    configCasca: {capturarDisponivel: false},
    idioma: 'pt-BR',
    DESCRITOR_TUTOR: '',
    sessaoDoTutor: () => '',
    console,
  });
  vm.runInContext(trechoDadosIniciais(), contexto);
  const dados = contexto.dadosIniciais(salvo, null, {ligado: false, binario: ''});
  return dados.state;
}

/** Domínios de lixo do oráculo fiel (state-parity.mjs:68-72), via gens. */
const NUMEROS_LIXO = gen.constantFrom(
  undefined, null, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY,
  -5, 0, 1, 300, 390, 500, 700, 1000, 5000, '450', '0', 'abc', '', true, false,
);

/** Valor completo válido com um campo trocado pelo gerado. */
function valorCom(campo, gerado) {
  return {
    draft: 'rascunho', theme: 'auto', referenceVisible: true,
    chatWidth: 390, calcHeight: 220, pdfSplit: .5, [campo]: gerado,
  };
}

/** Grava e confere UM campo do JSON contra o oldSave do oráculo. */
async function conferirCampoSave(campo, gerado) {
  const valor = valorCom(campo, gerado);
  const gravado = await gravarLayout(BASE, valor);
  const esperado = oldSave(BASE, valor)[campo];
  assert.equal(gravado[campo], esperado, `${campo} gerado=${JSON.stringify(gerado) ?? String(gerado)}`);
}

propTest('sonda-estado save: draft fatia em 100000 e não-string zera', property(
  gen.oneOf(
    gen.constantFrom('', 'oi', 'rascunho 🙂', null, 42, true),
    gen.int({min: 0, max: 120000}).map((n) => 'a'.repeat(n)),
  ),
  async (draft) => { await conferirCampoSave('draft', draft); },
));

propTest('sonda-estado save: theme fora da whitelist cai no corrente', property(
  gen.constantFrom('auto', 'light', 'dark', 'roxo', '', 'AUTO', 'dark ', 0, 1, true, null, undefined),
  gen.constantFrom('auto', 'light', 'dark'),
  async (theme, temaCorrente) => {
    const base = {...BASE, theme: temaCorrente};
    const valor = valorCom('theme', theme);
    const gravado = await gravarLayout(base, valor);
    assert.equal(gravado.theme, oldSave(base, valor).theme, `theme=${JSON.stringify(theme)} corrente=${temaCorrente}`);
  },
));

propTest('sonda-estado save: referenceVisible coage para booleano', property(
  gen.constantFrom(undefined, null, true, false, 0, 1, '', 'true', 'x'),
  async (ref) => { await conferirCampoSave('referenceVisible', ref); },
));

propTest('sonda-estado save: chatWidth grampeia em [300,700] com padrão 390', property(
  gen.oneOf(NUMEROS_LIXO, gen.int({min: -1000, max: 5000})),
  async (chatWidth) => { await conferirCampoSave('chatWidth', chatWidth); },
));

propTest('sonda-estado save: calcHeight grampeia em [72,900] com padrão no corrente', property(
  gen.oneOf(NUMEROS_LIXO, gen.int({min: -1000, max: 5000})),
  async (calcHeight) => { await conferirCampoSave('calcHeight', calcHeight); },
));

propTest('sonda-estado save: pdfSplit grampeia em [0.2,0.8] com padrão no corrente', property(
  gen.oneOf(
    gen.constantFrom(
      undefined, null, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY,
      -1, 0, .1, .2, .200000002, .35, .5, .7, .799999999, .8, .9, 1, '0.5', 'abc', '', true, false,
    ),
    gen.float64({min: -1, max: 2}),
  ),
  async (pdfSplit) => { await conferirCampoSave('pdfSplit', pdfSplit); },
));

/** O esperado canônico do load (deskLayout fiel, state-parity.mjs:166-172). */
function esperadoCanonico(campo, cru) {
  if (campo === 'chatWidth') return clamp(300, 700, Number(cru) || 390);
  if (campo === 'calcHeight') return clamp(72, 900, Number(cru) || 220);
  if (campo === 'pdfSplit') return clamp(.2, .8, Number(cru) || .5);
  if (campo === 'draft') return typeof cru === 'string' ? cru.slice(0, 100000) : '';
  if (campo === 'theme') return ['light', 'dark'].includes(cru) ? cru : 'auto';
  return cru !== false;
}

/** O layout do estadoSintetico do porte (shim-boot.mjs:211-214). */
const SINTETICO = {draft: '', theme: 'auto', referenceVisible: true, chatWidth: 390, calcHeight: 220, pdfSplit: 50};

propTest('sonda-estado load: arquivo corrompido normaliza como o deskLayout fiel', property(
  gen.constantFrom('chatWidth', 'calcHeight', 'pdfSplit', 'draft', 'theme', 'referenceVisible'),
  gen.oneOf(
    NUMEROS_LIXO,
    gen.constantFrom('roxo', 'light', 'dark', 'auto', 'x'.repeat(100001), 42, .1, .95, .200000002, .799999999),
    gen.int({min: -1000, max: 5000}),
  ),
  (campo, cru) => {
    // O que o disco teria (JSON) e o merge cru do init (shim-boot.mjs:1356):
    // {...estadoSintetico(), ...salvo} sem clamp, depois o state cru do
    // dadosIniciais. O esperado é o deskLayout canônico sobre o mesmo cru.
    const salvoDisco = JSON.parse(JSON.stringify({...BASE, [campo]: cru}));
    const corrente = {...SINTETICO, ...salvoDisco};
    const carregado = carregarLayout(corrente);
    const esperado = esperadoCanonico(campo, salvoDisco[campo]);
    assert.equal(carregado[campo], esperado, `${campo} cru=${JSON.stringify(cru) ?? String(cru)}`);
  },
));

propTest('sonda-estado save: número fora de faixa grava cru acima do teto', property(
  gen.int({min: 701, max: 5000}),
  async (chatWidth) => { await conferirCampoSave('chatWidth', chatWidth); },
));

propTest('sonda-estado save: draft além de 100000 grava inteiro', property(
  gen.int({min: 100001, max: 120000}).map((n) => 'a'.repeat(n)),
  async (draft) => { await conferirCampoSave('draft', draft); },
));

propTest('sonda-estado save: string numérica grava como string', property(
  gen.constantFrom('450', '0', 'abc', '720'),
  async (chatWidth) => { await conferirCampoSave('chatWidth', chatWidth); },
));
```


