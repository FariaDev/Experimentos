# RESULTADO — nome-app: bundle/menu "Summa"

- 15/12 09:21 BRT — pedido lido (`pedido-nome-app.md`, `regras-comuns.md`,
  `summa-nativo/REGRAS.md` e as seis skills do pstack indicadas).
  Worktree `t3/nome-app` na base `83912ef`, árvore limpa no início.
- 15/12 09:25 BRT — diagnóstico fechado (abaixo): mudar o `productName`
  **não** mexe no caminho de dados, então **não há DECISÃO PARA O DUET**;
  a mudança mínima foi aplicada.
- 15/12 09:27 BRT — guarda nova escrita e rodada em vermelho (2 falhas
  reais, 40 ocorrências ativas do nome antigo); depois a troca em
  conjunto e o verde.
- 15/12 09:33 BRT — build assinado pela trava gerou `Summa.app` +
  `Summa_0.1.0_aarch64.dmg`; `Info.plist` conferido no `.app` real.
- 15/12 09:34 BRT — prova do menu por AX com o `.app` lançado isolado
  (`lancarAppIsolado`, base temporária, semente sintética pt-BR):
  `menubar[1] titulo=Summa`. App morto e base/cópia removidas ao fim.

## Diagnóstico

- O nome do menu do macOS vem do bundle: no `.app` antigo do cache
  compartilhado, `plutil -p .../Summa Nativo Tauri.app/Contents/Info.plist`
  mostrava `CFBundleName` e `CFBundleDisplayName` = `"Summa Nativo Tauri"`
  (os dois iguais ao `productName`), `CFBundleExecutable` =
  `"summa-nativo-tauri"` (binário do `Cargo.toml`, não o `productName`) e
  `CFBundleIdentifier` = `dev.fariaexperiments.summa-nativo-tauri`.
- A fiel 1.5.3 usa `productName: "Summa"` (ref153 `package.json:73`).
- A pasta de dados do porte **não** deriva do `productName` nem do
  identifier: `src-tauri/src/lib.rs` fixa
  `PASTA_DE_DADOS = "Summa Nativo"` e `dir_casca_de` monta
  `<base da plataforma>/Summa Nativo` (a env `SUMMA_NATIVO_CASCA_DIR`
  manda quando presente); a pasta da 1.5.3 é a constante irmã
  `PASTA_DE_DADOS_153 = "Mesa de Estudos"`, mesma base, só origem da
  migração. O único `app_config_dir()` do Rust (`config.rs`, sugestão
  de pasta da primeira abertura) é fallback de `document_dir` e segue
  o identifier, que não muda. Logo, trocar o `productName` não move
  dado nenhum — fato provado rodando o teste Rust de comportamento
  com o `tauri.conf.json` já novo (abaixo).

## Mudança

- `src-tauri/tauri.conf.json`: `productName` `"Summa Nativo Tauri"` →
  `"Summa"`. `identifier` e `bundle.active` intactos; nome do
  executável interno (`summa-nativo-tauri`, `Cargo.toml`) intacto.
- Caminhos do bundle atualizados em conjunto (`Summa Nativo Tauri.app`
  → `Summa.app`, 36 arquivos no commit):
  - `.github/workflows/summa-nativo-tauri-builds.yml` (1 caminho do
    binário macOS; os globs de artefato `.app`/`.dmg`/`.exe`/`.msi`/
    `.deb`/`.AppImage`/`.rpm` já eram curinga);
  - `testes-janela/executar.mjs`, `updater-teste/executar.mjs` (nome da
    cópia local do caso; os artefatos preservados `pacote-*.app` e o
    nome do tar servido, internos ao harness, não mudaram);
  - `tests/migracao-pasta-e2e.test.mjs` (2 caminhos candidatos);
  - `tests/casca-conferir.test.mjs` (2 fixtures de nome de janela do
    app: `'Summa Nativo Tauri'` → `'Summa'`, o dono AX real agora);
  - `README.md` do porte (caminho do exemplo de medição);
  - 28 roteiros em `scripts/` (`provar-tauri-*`, `provar-ambitus-*`,
    `provar-mediabox-n37`, `capturar-par-estatisticas-relogio`,
    `prova-isolamento-webview`): só o caminho-fonte do `.app`;
    as cópias de prova com nome próprio (`SummaTauri*.app`) seguem,
    porque o nome do menu vem do `Info.plist` de dentro, não da pasta.
- Guarda nova `tests/nome-app.test.mjs` (3 testes): `productName` é
  `"Summa"` com o identifier intacto; as constantes de pasta seguem
  `"Summa Nativo"` × `"Mesa de Estudos"` (a promessa do Duet); e nenhum
  arquivo ativo (`scripts/`, `testes-janela/`, `updater-teste/`,
  `tests/`, workflow, `tauri.conf.json`) volta a conter o nome antigo
  do bundle — com controle positivo de que o workflow aponta para
  `bundle/macos/Summa.app/Contents/MacOS/summa-nativo-tauri`.
  Exceções explícitas fora da varredura: documentos e RESULTADO-* 
  históricos, capturas antigas, `summa-nativo/fase-1` e `medidas`
  (o nome antigo segue neles como registro da época; contagem final
  só nesses arquivos).

## Provas

- Caminho de dados (comportamento, não texto): o teste Rust
  `pasta_sem_env_e_a_propria_ao_lado_da_153`, compilado já com o
  `productName` novo, passou — sem env, a pasta do porte é
  `Summa Nativo` em macOS/Linux/Windows e a da 1.5.3 segue
  `Mesa de Estudos` na mesma base. E o e2e
  `migracao-pasta-e2e` com o binário novo (dentro do `Summa.app`)
  passou: copia a semente sintética da 1.5.3 para `Summa Nativo`,
  os shims leem da cópia e a origem fica intacta.
- `Info.plist` do `.app` novo (build real, `plutil -p`):
  `CFBundleName = "Summa"`, `CFBundleDisplayName = "Summa"`,
  `CFBundleIdentifier = "dev.fariaexperiments.summa-nativo-tauri"`,
  `CFBundleExecutable = "summa-nativo-tauri"`, versão `0.1.0`.
  Artefatos: `target-tauri/release/bundle/macos/Summa.app` (25,51 MiB)
  e `bundle/dmg/Summa_0.1.0_aarch64.dmg` (11,42 MiB), assinados com
  "Learning Canvas Code Signing"; notarização não executada (sem
  credenciais no ambiente; o script imprimiu o que falta).
- Menu (AX, app isolado, semente sintética "Cálculo ILucas"):
  `menubar[1] titulo=Summa` e `janela dono=Summa titulo=Summa — Cálculo ILucas`.
  O `.app` nunca foi para `/Applications` (a pasta
  `/Applications/Summa.app` que existe lá é a 1.5.2 do usuário,
  `local.learningcanvas.mesa`, de 10/12 — não toquei nela).

## Testes (saídas reais)

- Vermelho (antes da troca), `node --test tests/nome-app.test.mjs`:
  `productName recebido: "Summa Nativo Tauri"; esperado "Summa"` e a
  lista das 40 ocorrências ativas — 2 falhas, 1 passe (a pasta de
  dados, que já estava certa).
- Verde (depois): `nome-app` + `casca-conferir` +
  `migracao-pasta-shims` + `casca-config` = 38/38;
  `guardas-ci` = 27/27; `npm run check` =
  `check: sintaxe ok em 331 arquivos`;
  `npm run verify:fidelidade` =
  `ok — 673 arquivos conferem com desk/src v1.5.3`;
  `cargo test --lib pasta_sem_env_e_a_propria_ao_lado_da_153` (pela
  trava) = `1 passed`;
  `migracao-pasta-e2e` com `SUMMA_NATIVO_BINARIO_E2E` no binário novo
  = `1 passed` (sem a env ele pula declarado, como já era).
- Build pela trava (`scripts/build-macos-assinado.sh`, `nice`,
  `CARGO_HOME`/`CARGO_TARGET_DIR` compartilhados): "Bundling
  Summa.app", `.dmg` `Summa_0.1.0_aarch64.dmg`, exit 0.

## Para a orquestradora

- `suite-mac.sh` **não** foi editado (fora do repo, como pedido):
  linhas 21–23 seguem com `Summa Nativo Tauri.app`; o caminho novo é
  `$CARGO_TARGET_DIR/release/bundle/macos/Summa.app/Contents/MacOS/summa-nativo-tauri`.
- Commit local da implementação (sem trailer, sem push):
  `26a39df8d103a435ffffce7ecff026ca6ab3cbbd`
  ("summa-nativo/tauri: productName vira Summa (bundle/menu), pasta
  de dados segue Summa Nativo"); este RESULTADO vai no commit seguinte.
  Árvore limpa ao fim (só `node_modules/` e `dist/`, ignorados).

## Lacunas

- Instaladores Windows/Linux não foram construídos nesta máquina:
  o workflow usa globs curinga para `.exe`/`.msi`/`.deb`/`.AppImage`/
  `.rpm`, e o nome de exibição deles passa a "Summa" pelo mesmo
  `productName` — a prova completa é o CI no merge.
- O harness do updater segue com artefatos preservados de teste
  (`pacote-0.1.0.app`/`pacote-0.1.1.app.tar.gz`): eles guardam o
  `Info.plist` da época do build (nome antigo de dentro); é o
  comportamento do teste histórico A.4, não um caminho quebrado —
  um build novo do updater passará a se chamar a partir de "Summa".
- O `.app` antigo (`Summa Nativo Tauri.app`) continua no cache
  compartilhado `target-tauri` (builds de outras fatias podem ler
  dali); não apaguei nada do cache compartilhado.
- Disco no fim: 43.305.980 KiB livres em `/` (df -k), carga ~2,2 —
  acima do piso do pedido (28.311.896 KiB).
