# B.11 D29 pré-merge — reprep2 dos componentes reais sobre dccd53c (com GGB-03/GGB-04)

Pré-mescla da fatia D29 reprep2 (produtor real do `desk.components`:
atualizador + recheck + decisões R1/R2/R3) sobre a mainline que já
inclui o merge do GGB-03, pronta para a suíte de merge da
orquestradora. Branch `t3/b11-d29-premerge`, worktree
`/Volumes/Hd 1tb/summa-slices/d29-pre`. Este arquivo registra só o
pré-merge; a fatia em si está em
`RESULTADO-B11-UPDATER-COMPONENTES.md`,
`RESULTADO-B11-D29-RECHECK.md`, `RESULTADO-B11-D29-DECISOES.md` e
`RESULTADO-B11-D29-REPREP2.md` (transplantados junto pelo merge). A
base da sessão original `700e56b` nunca entrou: só o tip reprep2
`6f2155f` foi mesclado.

## Mapa (base → merge)

| Papel | Commit |
|---|---|
| Base comum | `d6a2642` (merge de capturas-followup na mainline) |
| Lado base (já inclui GGB-03/GGB-04) | `dccd53c` — merge `37fb329` do GGB-03 enquadramento (pré-merge `7cdfc3f` sobre `558a391`, inclui GGB-04) + ESTADO `d144e6d` + merge `dccd53c` |
| Lado mesclado | `6f2155f` — D29 reprep2 sobre `d6a2642` (7 commits: `c5aefa9` produtor real, `aa30343` RESULTADO+nota, `e4ec3e1` recheck, `13ae4d0` RESULTADO recheck+nota, `3519a93` decisões R1/R2/R3, `965e24b` alinhamento R12 só testes, `6f2155f` RESULTADO reprep2) |
| Merge | `git merge --no-ff 6f2155f` sobre `dccd53c`, sem push, sem fast-forward — merge commit `0bcb1ed93e7d7b01be5d0d014e35bef6622c7cf2` (pais `dccd53c` + `6f2155f`) |

## Conflitos e resolução em união

Um único conflito textual (`casca.html`); o resto auto-mesclou ou
entrou limpo. As uniões foram conferidas por diff nos dois sentidos
(contra `dccd53c` e contra `6f2155f`):

1. **`casca.html` (conflito, gerado — nunca editado à mão):** restaurei
   a versão da base (`git checkout --ours`) e regenerei com o gerador
   do projeto (`node scripts/gerar-shim-casca.mjs` a partir de
   `summa-nativo/tauri`): CSP
   `sha256-yLwqTU3bUzxd86s42aEQGNdFF5fGwsUOWpwC3q3rS30=` →
   `sha256-ahpavAU0cfjKik6CV3csv8+sOcLtRXsDCygSoILPKuI=` (3
   ocorrências); segunda rodada do gerador: `shim inalterado`.
   Conferência da união: contra `dccd53c` o diff é só o delta da fatia
   (368 linhas: módulo `atualizador-componentes-shim.mjs` embutido,
   produtor real no lugar do stub do followup, três
   `usesSystemNode: false` regerados); contra `6f2155f` o diff é só o
   delta da base (15 linhas: `ggb-quadro.mjs` do GGB-03/GGB-04
   embutido + hash CSP). Nenhum módulo removido de nenhum lado.
2. **`lib.rs` (auto-merge, união conferida):** contra `dccd53c` o diff
   é só o lado D29 (`mod sobre;`,
   `pub(crate) fn garantir_provedor_rustls()`, os 4 comandos
   `sobre::casca_*` no fim da lista); contra `6f2155f` o diff é só o
   lado base (`mod ggb_consentimento;`, `mod vista;`, espelho
   terminal `--geogebra-offline` em `run()`). Os dois lados presentes,
   nenhum sobrescrito.
3. **`PARIDADE.md` (auto-merge, só notas):** contra `dccd53c` o diff é
   só as 38 linhas das 4 notas datadas da fatia (D29, recheck,
   decisões, reprep2) — nenhuma caixa nova, nenhuma caixa tocada (o
   item do atualizador segue `[~]` nas quatro notas); contra
   `6f2155f` o diff é só o que a base nova já trazia (notas
   GGB-03/GGB-04 + parágrafos followup R1/R11/R8 corrigidos).
4. **`shim-boot.mjs`, `gerar-shim-casca.mjs`, `config-metodos.mjs`
   (entrada limpa, lado D29):** a base nova não tocou esses arquivos
   desde `d6a2642`; diff contra `6f2155f` vazio nos três — o
   `shim-boot` já trazia o followup R12 + capturas-followup de
   `d6a2642` e a fatia troca só o stub pelo produtor real (união já
   feita no reprep2); o gerador só adiciona
   `atualizador-componentes-shim.mjs` em `MODULOS_EMBUTIDOS` e na
   regex de imports, sem remover nenhum módulo da base.
5. **Arquivos próprios da fatia** (`atualizador-componentes-shim.mjs`,
   `sobre.rs`, `tests/casca-b11-updater-componentes.test.mjs`,
   `tests/casca-r12-followup.test.mjs` alinhado, três RESULTADOs da
   fatia + `RESULTADO-B11-D29-REPREP2.md`): sem contraparte na base,
   entrada limpa; diff contra `6f2155f` vazio — byte-idênticos ao tip.
   `fase-1/ESTADO.md` não foi editado.

## Saídas reais (npm, só nesta worktree)

Provas rodadas em `summa-nativo/tauri` desta worktree (logs em
`/tmp/d29-premerge-*.log`), sobre o merge commit `0bcb1ed`:

- `npm ci`: exit 0.
- `npm test` completo: **610 pass / 0 fail** (610 tests, 8 suites),
  exit 0.
- `npm run verify:fidelidade`: ok — **673 arquivos** conferem com
  `desk/src` v1.5.3 (nenhum byte divergiu), exit 0.
- `npm run check`: ok — sintaxe em **253 arquivos**, exit 0.
- `npm run test:parity`: ok — **3 verificadores de paridade**
  (`CORES PASSED (60000 comparações em 20000 casos)`,
  `FIND PASSED (20000 comparações em 20000 casos)`, worklog), exit 0.
- `npm run test:proof`: **ALL PROOFS CHECK** — provas verdes
  (77 módulos vendored, 75 artefatos conferidos), exit 0.
- Gerador: `gerar-shim-casca: shim inalterado
  (sha256-ahpavAU0cfjKik6CV3csv8+sOcLtRXsDCygSoILPKuI=)`.

## Pendências declaradas

- **cargo pendente para a suíte do merge** — nenhum `cargo` rodado
  neste pré-merge por instrução expressa; o `target-tauri`
  compartilhado não foi usado. Nenhum número de cargo é afirmado para
  esta árvore.
- **test:janela/test:atualizador pendentes para a suíte do merge** —
  não rodados neste pré-merge por instrução expressa; nenhum número
  deles é afirmado para esta árvore.

## Limites herdados da prep (verbatim, inalterados pelo transplante e por este pré-merge)

Texto de `RESULTADO-B11-D29-REPREP2.md`, carregado sem reescrita:

- **D29.7 segue `[~]` do Lucas:** endpoint/chave reais do atualizador
  assinado e default-on não decididos; nada inventado, feature
  `atualizador` segue desligada por padrão. O item do atualizador no
  PARIDADE continua `[~]` — as notas só registram.
- **Sem par visual do Sobre** (claro/escuro × pt/en com as linhas reais):
  nenhuma GUI aberta nas três fatias (D29.8); dono é a fatia de capturas.
- **OpenCode fora do PATH** não é detectado (sem prime por mtime da fiel);
  a linha diz "Não está instalado." mesmo havendo OpenCode fora do PATH
  do app (D29.3/D29.7). Tutor real segue transferência.
- **Retry fora dos três formatos HTTP-date** da RFC 9110 não retenta
  (a fiel, via `Date.parse`, aceitaria); custo aceito e nomeado nas
  DECISÃOs. Espera do retry é `thread::sleep` ≤ 3 s no caminho de falha
  do clique manual.
- **Plist binário** além do dict do topo com string ASCII/UTF-16BE devolve
  vazio (versão desconhecida); caso real é config exótico (o `.app`
  distribuído traz plist XML).
- **Windows/Linux:** alvo padrão, ramo plist e `<alvo> --version` fora do
  macOS seguem verificação final; `platform: 'darwin'` fixo na fiação é
  convenção da fatia. Rede real do GitHub não exercida (loopback + fakes).
- **Cache da última do Xournal++ na webview:** limpar os dados do app
  volta o "anteriormente conferido" a desconhecido até o próximo clique.

Cargo no reprep2: pendência declarada na trava congestionada, sem
repetição — a prova é a suíte do merge; o código Rust transplantado é
byte-idêntico ao da prep (`sobre.rs` com diff 0), onde a suíte fecha
139+1 (`RESULTADO-B11-D29-DECISOES.md`). Neste pré-merge a pendência
se repete pela instrução expressa (seção Pendências acima); o
`sobre.rs` mesclado segue byte-idêntico ao tip `6f2155f` (item 5).

## DECISÃOs herdadas da reprep D29 (verbatim, sem decisão nova)

Texto de `RESULTADO-B11-UPDATER-COMPONENTES.md` (DECISÃOs D29.1–D29.8),
carregado sem reescrita; R1–R3 do recheck foram implementadas no
commit `3519a93` do próprio tip mesclado (detalhe, tabela fiel ×
antes × depois e provas vermelho→verde em
`RESULTADO-B11-D29-DECISOES.md`), com os residuais nos limites acima.

- **D29.1 Produtor portado como módulo irmão + comandos Rust; renderer intacto.**
  O `collect` fiel vira `coletarComponentes` puro com costuras injetadas e a
  produção liga nos `casca_*` de `sobre.rs` — o mesmo desenho de costuras dos
  testes da fiel. *Visível: não* (antes o painel nascia vazio pelo stub; o
  formato desenhado é o da 1.5.3).
- **D29.2 Node: o bundle não tem a linha (regra #148).** `systemNode: false`
  na fábrica e nos três payloads: o atualizador do porte é o plugin Tauri e
  não usa Node do sistema — igual ao instalador fiel (DMG/.exe/AppImage). O
  ramo do Node segue no coletor e é provado por fakes (é o modo-código da
  fiel). *Visível: sim* — duas linhas no bundle contra três do Electron em
  modo-código; igual ao artefato instalável da 1.5.3.
- **D29.3 OpenCode pelo fato real do porte.** Achado = binário no PATH (a
  detecção da B.6, `config.rs:368`) e versão = `opencode --version` lido na
  hora (3 s), sem o prime-cache por mtime da fiel. *Visível: não* — as
  linhas e estados são os mesmos; difere apenas no caso-limite "binário
  removido depois de um prime", que o porte não tem (não há prime).
- **D29.4 Xournal++ instalada sem PlistBuddy.** No macOS o Rust lê o
  `Info.plist` direto e extrai o `CFBundleShortVersionString`; fora do
  macOS, `<alvo> --version` com prazo, como na fiel. Mesmo alvo, mesma
  config, mesmo vazio-quando-ilegível. *Visível: não.*
- **D29.5 Última do Xournal++ pelos GETs do Rust; cache na webview.** O
  `connect-src 'self'` da casca (`casca.html`) veda o `fetch` direto do
  GitHub no shim — a página (redirect manual) e a API rodam no Rust com
  10 s, como o `https` do processo principal fiel; a validação
  origem/repo/tag fica no JS, espelho do `releaseFromRedirect`. O cache
  de 24 h mora no `localStorage` da webview (mesma forma `{version, at}`)
  em vez do `runtime/update.json` — o porte não tem esse arquivo. *Visível:
  não* (armazenamento e latência internos; os estados são os mesmos).
- **D29.6 Mesa fora das linhas, sem computar a linha morta.** A fiel monta a
  Mesa no mapa e a filtra por `componentIds`; o porte monta direto as três
  linhas emitidas. A versão da Mesa continua dona da faixa de atualização
  (`desk.updateCheck`), fora desta fatia. *Visível: não.*
- **D29.7 Residual nomeado — nada de dado de produção inventado.** Endpoint
  e chave reais do atualizador assinado e o default-on seguem decisão do
  Lucas (`RESULTADO-ATUALIZADOR.md`: `.invalid` + assinatura desligada até
  ele liberar; *visível: não* — nada muda no painel). A detecção ampla do
  OpenCode da fiel (prime por mtime, caminhos além do PATH) e o tutor real
  são transferência: se o binário viver fora do PATH do app, a linha diz
  "Não está instalado." mesmo havendo OpenCode na máquina (*visível: sim*,
  dono transferência). Nenhum endpoint, chave ou versão foi chutado: binário
  ausente ⇒ `encontrado: false`; GET falho ⇒ última desconhecida; tag não
 estável ⇒ nunca vira versão.
- **D29.8 Sem captura GUI nova (precedente do followup R12 §4).** A prova é
  de contrato: coletor puro nos dois idiomas com fakes nomeados + o caminho
  real `desk.components` pelo `shim-boot` inteiro. O par visual
  claro/escuro × pt/en do Sobre segue dono da verificação/fatia de
  capturas. *Visível: não* (método de prova, não de produto).
