# RESULTADO — check da CI contra semente fora do módulo travado (guarda-sementes-ci)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/guarda-sementes-ci`, branch
`t3/guarda-sementes-ci`, base `5a3186df` (merge de `t3/estado-travado`
`ef66c046` com `t3/sem-semente-porte` `9f00a094`). Sem build, sem abrir
app/fiel, sem recapturar; `ESTADO.md`, `PARIDADE.md` e `casca-real/src`
intocados; sem push, sem stash, sem subagentes, sem trailer.

## 1. Definição verificável de "função de semente"

Escopo varrido: `scripts/` (recursivo, `.mjs`/`.js`/`.cjs`), `casca-real/*.mjs`
(só o topo) e `src-tauri/src/` (recursivo, `.rs`). Fora do escopo:
`tests/` (fixtures de teste), `casca-real/src` (cópia fiel, coberta pelo
`verify:fidelidade`), `node_modules`. Único lugar permitido:
`scripts/semente-estado-travado.mjs`.

Um símbolo é semente quando cai em qualquer uma das três regras:

1. **Nome** — declaração de função (`function`, `const/let/var = (...) => {`,
   `const/let/var = function`, Rust `fn`) ou const de objeto/array
   (`const x = {` / `[`) cujo identificador contém `semear`, `semente` ou
   `seed` (sem diferenciar caixa) ou termina em `Semeado`/`Semeada`.
   Cobre `semear*`, `planoSemeado`, `sementeLeitor`, `sementeServidor`,
   `deskSeed`, `estadoSemente`, `lojaSemeada`, `resetarSemente`,
   `conferirSementeSintetica`, `semearSentinelasSinteticas`, `sementeConfig`
   e a `fn semear` do Rust.
2. **Escrita de dado de estudo** — corpo próprio da função (sem funções
   aninhadas) chama primitiva de escrita (`writeFileSync`, `writeFile`,
   `appendFileSync`, `appendFile`, `copyFileSync`, `cpSync`,
   `createWriteStream`, `renameSync`, `gravarJson`/`gravarArquivo`/`gravar`/
   `escreverJson`/`escreverArquivo`/`salvarJson`, `gravarStore`/
   `gravarStoreCartao`/`gravarStoreStats`, `invoke('casca_estudo_gravar')`;
   Rust `fs::write`, `write_all`, `write_str`, `File::create`, `fs::copy`)
   cujos argumentos citam arquivo de dado de estudo (`review.json`,
   `review-schedule.json`, `pdf-notes.json`, `study-stats.json`,
   `cards.json`, `activities.json`, `tutor-sessoes.json`,
   `chat-library.json`), ou `desk.json`/`estado.json` quando o corpo também
   menciona `studyPlan`, ou cópia (`cpSync`/`cp`/`copyFileSync`/`fs::copy`)
   cujos argumentos citam `livros`/`virgem`/`template`/`seed_origem`/`semente`.
3. **Nível do módulo** — escrita com os mesmos critérios da regra 2 fora de
   função declarada (bloco inline de semente), símbolo `(nível do módulo)`.

Preferência por escrita: a regra 2 pegou coisas que o nome sozinho não pegaria
(`capturar-153-b11f6.mjs` `preparar`, 17 blocos inline de `tutor-sessoes.json`/
`chat-library.json`/`cards.json`/cópia de `VIRGEM`/`TEMPLATE`).

## 2. Onde o check roda na CI

Workflow `.github/workflows/summa-nativo-tauri-builds.yml`, job
`instaladores (${{ matrix.label }})` (macos-15, windows-latest, ubuntu-22.04),
sem job novo:

- step **"Testes npm (suíte Node nos três sistemas)"** → `npm test` →
  `tests/guarda-sementes.test.mjs` (7 testes);
- step **"Verificadores de paridade (fidelidade, sintaxe, paridade)"** →
  `npm run check` → `"check": "node scripts/verificar-sintaxe.mjs && node
  scripts/guarda-sementes.mjs"` em `summa-nativo/tauri/package.json`.

Mensagem de erro (vermelho):

```
arquivo:linha: símbolo é semente (motivos) fora de scripts/semente-estado-travado.mjs; mova ao módulo travado ou justifique em scripts/guarda-sementes-allowlist.json (caminho, símbolo, motivo, dono).
guarda-sementes: N semente(s) fora do módulo travado, M entrada(s) órfã(s), E erro(s) de allowlist.
```

Sai 1 se houver achado fora da allowlist, entrada órfã (allowlist que não
corresponde a achado algum, inclusive símbolo já migrado) ou allowlist inválida
(JSON torto, `versao !== 1`, campo vazio, duplicata). Sai 0 com tudo no módulo
travado ou na allowlist.

## 3. Allowlist (`scripts/guarda-sementes-allowlist.json`, versão 1, 112 entradas)

Formato `{versao: 1, entradas: [{caminho, simbolo, motivo, dono}]}`, cada
entrada com os quatro campos preenchidos; duplicatas e órfãs reprovam.

| Categoria | Entradas | Dono | Motivo |
|---|---:|---|---|
| Exceções legítimas no porte/shim (`casca-real/*.mjs`) | 11 | porte | `config-shim.mjs` `sementeConfig` = equivalente ao `seedConfig` da fiel (`config.cjs:330-337`): `config.json` vazio/default, sem dado de estudo (confirmado em `RESULTADO-SEM-SEMENTE-PORTE` §1.5); 10 funções de persistência real do usuário, não semente de boot: `apoio-shim.mjs` `gravarLojaSessoes`; `cartao-atividades-shim.mjs` `gravarAtividades`, `gravarSessaoCartoes`; `estudo-shim.mjs` `persistirNotas`, `gravarReviewStore`, `gravarAgendaStore`, `gravarStoreStats`; `shim-boot.mjs` `definirSelecaoTutor`, `gravarLojaTutorRetomada`, `backupPreguicoso` (callback `adotarMaterial` importa anotações do material adotado) |
| Fixtures de teste Rust (`src-tauri/src/`) | 3 | porte | `estudo.rs` `quarentena_preserva_corrompido_com_carimbo_fiel`, `quarentena_renomeia_diretorio_no_lugar_da_loja` e `migracao_testes.rs` `semear`: montam arquivos temporários de teste, não semente de par |
| Guardas de leitura/isolamento no harness | 4 | harness | `isolamento-captura.mjs` `ARQUIVOS_DA_SEMENTE`, `conferirSementeSintetica`; `provar-tauri-b11porte.mjs` `conferirSementeSintetica`; `retrato-dados-reais.mjs` `semearSentinelasSinteticas` (sentinela de CI só com `CI=true`): leem/conferem, não gravam semente de par |
| Casos de transição | 2 | orquestradora | `capturar-153-b11f3.mjs` `semearRuntime` (wrapper que só chama `montarEstadoTravado('revisao-b7a')`; candidato a renomear); `provar-tauri-anotacao-remover.mjs` `semeadaNoDisco` (leitura de conferência; roteiro será recapturado) |
| Dívida B do inventário (`scripts/`, 85 arquivos) | 92 | orquestradora | sementes B de `RESULTADO-INVENTARIO-SEMENTES-HARNESS` §1.3/§1.4 fora do módulo (`semear*`, `planoSemeado`, `sementeLeitor`, `sementeServidor`, `deskSeed`, `estadoSemente`, `lojaSemeada`, `preparar` de `b11f6`, `resetarSemente`, 17 blocos `(nível do módulo)`); motivo registra a detecção e a migração pendente para o módulo travado na recaptura da parte 1 |

Total: 112 entradas (98 em `scripts/`, 11 em `casca-real/`, 3 em
`src-tauri/src/`).

## 4. Achados (o que sobrou fora do módulo — decisão da orquestradora)

- **Porte/shim limpo das sementes do inventário §3:** não existe
  `semearRevisao`, `semearNotas`, `semearStats`, `semearPrevia`,
  `garantirLivroSemeado`, `semearPlanoSeVazio` nem `planoSemeado` em
  `casca-real/*.mjs` nem em `src-tauri/src/`; só sobraram `sementeConfig`
  (equivalente ao `seedConfig` fiel) e persistência real do usuário.
- **Harness (`scripts/`) com 98 símbolos fora do módulo:** 92 são dívida B
  conhecida do inventário (não é destino final; migrar para
  `montarEstadoTravado`/`conferirEstadoTravado` na recaptura da parte 1), 4
  são guardas legítimas e 2 são transição (`semearRuntime` do `b11f3` e
  `semeadaNoDisco` do `anotacao-remover`).
- **Pegos por escrita e não por nome:** `capturar-153-b11f6.mjs` `preparar`
  (grava `desk.json`/`estado.json` com `studyPlan`), 17 blocos
  `(nível do módulo)` em `provar-atualizador-local`, `provar-opencode-real-copia`,
  `provar-tauri-b11`, `b11f4`, `b11f5`, `b11f10`, `b11f12`, `b11follow`,
  `b11pend`, `b11porte`, `b11r2`, `b6`, `b8`, `opencode-catalogo`,
  `tutormesa`, `tutorreal`, `xournal-e2e`.
- Nenhum código do harness foi apagado nesta fatia (não havia código morto
  óbvio entre os achados).

## 5. Vermelho / verde

- **Vermelho (árvore atual antes da allowlist):** `node scripts/guarda-sementes.mjs`
  → exit 1, 112 achados; exemplo:
  `scripts/provar-tauri-tutorreal.mjs:71: (nível do módulo) é semente (escrita de tutor-sessoes.json) fora de scripts/semente-estado-travado.mjs; mova ao módulo travado ou justifique em scripts/guarda-sementes-allowlist.json (caminho, símbolo, motivo, dono).`
  Rodapé: `guarda-sementes: 112 semente(s) fora do módulo travado, 0 entrada(s) órfã(s), 0 erro(s) de allowlist.`
- **Testes comportamentais novos** (`node --test tests/guarda-sementes.test.mjs`):
  `tests 7 / pass 7 / fail 0` (exit 0) — arquivo temporário com escrita de
  `review.json` fora do módulo falha nomeando `arquivo:linha`, símbolo e a
  saída; nome de semente sem escrita e `desk.json` com `studyPlan` falham;
  mesma semente dentro de `scripts/semente-estado-travado.mjs` passa; fora do
  módulo com entrada completa na allowlist passa; allowlist com campo vazio e
  entrada órfã falham; bloco inline e `fn` de semente no Rust falham; árvore
  atual passa com a allowlist.
- **Verde (árvore atual com allowlist):**
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs; 112 entrada(s) na allowlist conferem; 53 declarações no módulo travado.` (exit 0)

## 6. Gates

- **`npm test` inteiro em bash** (`node --test tests/*.test.mjs`, rodado após
  a última edição): `tests 1052 / suites 9 / pass 1049 / fail 0 / cancelled 0
  / skipped 3 / todo 0`, `duration_ms 39127`, exit 0.
- **`npm run check`**: `check: sintaxe ok em 402 arquivos.` e
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs; 112 entrada(s) na allowlist conferem; 53 declarações no módulo travado.`, exit 0.
- **`npm run verify:fidelidade`**: `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`, exit 0.

## 7. Lacunas

- O check é estático/heurístico: não pega escrita via helper genérico fora da
  lista de primitivas, caminho montado dinamicamente, método de objeto
  `{ semear() {} }`, e atribui escrita dentro de callback/arrow aninhada à
  função externa (caso `backupPreguicoso`, allowlistado com motivo). No shim
  ele não distingue sozinho semente de persistência real; por isso a allowlist
  explícita.
- `tests/` e `casca-real/src` ficam fora do escopo (fixtures de teste em
  `tests/` podem semear sem allowlist; `casca-real/src` é coberto pelo
  `verify:fidelidade`).
- As 92 entradas B na allowlist são dívida rastreada (dono orquestradora), não
  exceção legítima; ao migrar cada uma na recaptura da parte 1, a entrada fica
  órfã e o check reprova pedindo a remoção.
- Sem build/app/captura (por pedido); o check não foi rodado num runner real
  Windows/Linux (normalização de caminho usa `path.relative` + `/`, testado só
  no macOS).
