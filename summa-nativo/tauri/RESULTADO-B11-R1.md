# Resultado B.11 R1 — "Fim do dia" persiste (revisão geral, P0)

Fatia R1 da revisão geral B.11 (`tauri/REVISAO-GERAL-B11.md:28-43`):
perda silenciosa de dado. Premissa **conferida e correta** nos dois
lados; nenhuma correção de rumo necessária.

## Fiel (1.5.3, `/tmp/summa-nativo-ref/desk/`)

- `preload.cjs:556` — `endDaySave: p => invoke('end-day-save', p)` e
  `resumeClear: () => invoke('resume-clear')`. Não há método de leitura
  no preload: o registro volta no payload (`data.resume`).
- `study-records-host.cjs:64-71` — valida `record` objeto
  (`invalidRequest('end-day-save','record',raw,'object')`), filtra
  `pages` por `allowed` e `xopp` por `allowedXopp`, grava via
  `resume.saveResume` / `clearResume`.
- `resume.cjs:30-31` tetos (256 KiB de arquivo, chave ≤ 120);
  `readResume:116`, `saveResume:126`, `clearResume:138`. Forma do
  núcleo (`core/resume.bend`): trim + corte 240 (texto) / 1024
  (caminho), página ≥ 1 (`wholeNat` de `src/bend-nat.mjs:50`), máx. 2
  PDFs; sem "onde parei" E "próximo passo" não há registro; escrita
  atômica tmp+rename, erro de IO sobe.
- Leitura no boot: `course-state-host.cjs:178-185` (`resumePayload`:
  relê, filtra páginas por `allowed`, `xopp` só se concedido, nunca
  escreve; Livre = null em `initialData`).
- Renderer: `src/main.mjs:138` chama `endDaySave` com `catch` que
  mantém o diálogo aberto; sucesso fecha, limpa os campos e mostra o
  cartão via `setResumeRecord(saved, {fresh: true})`.

## Porte antes

`endDaySave`/`resumeClear` ausentes em `casca-real/*.mjs` (grep 0
ocorrências; `casca.html` idem) → o Proxy do shim (`stubNomeado`,
`casca-real/shim-boot.mjs:212`) resolvia `undefined`: o diálogo fechava
como sucesso, `clearEndDay()` apagava os campos e nada ia ao disco.
O payload trazia `resume: null` fixo nos três caminhos (boot,
matéria, sessões).

## O que mudou

- **Rust** — módulo novo `src-tauri/src/retomada.rs`, comandos no
  padrão da família pending (dir isolado por parâmetro):
  `casca_retomada_ler:253`, `casca_retomada_gravar:258`,
  `casca_retomada_limpar:275` (registrados em `lib.rs`). Grava
  `resume.json` na pasta isolada da casca com a forma do núcleo, os
  tetos da fiel (256 KiB, chave 120, texto 240, caminho 1024, máx. 2
  páginas, página ≥ 1 saturada em 2^48−1), leitura tolerante e escrita
  atômica com erro nomeado. O filtro do host fiel entra antes da
  normalização: páginas só da biblioteca, `.xopp` só autorizado
  (comparação crua, sem trim — como em `study-records-host.cjs:69`).
  Erros com os textos fiéis: "Sem matéria ativa para guardar o
  registro." / "Preencha onde parei e o próximo passo." / formato
  `invalidRequest` do canal `end-day-save`.
- **Shim** — `endDaySave`/`resumeClear` reais no `deskReal`
  (`casca-real/shim-boot.mjs:2342` e `:2352`, ao lado de
  tray/pending), chamando os comandos com `cursoId` corrente
  (`cursoAtualB7`, mesmo padrão B14), biblioteca corrente e
  `conjuntoXopp.autorizados()`. Erro do Rust sobe ao renderer.
- **Leitura no payload** — `lerResumeDoPayload`
  (`shim-boot.mjs:1090`, espelho do `resumePayload` fiel: filtra
  páginas pela biblioteca corrente, `xopp` só autorizado, Livre =
  null) fiada no boot e na troca de matéria via dependência opcional
  `lerResume` (`config-metodos.mjs:260` `hidratarResume`, ramos
  legado `:168` e config `:253`) e nos três payloads de sessão do
  tutor (`apoio-shim.mjs:272` `resumeDaSessao`). Sem a dependência,
  os `null` antigos seguem (testes antigos intactos).
- `casca.html` regenerado pelo gerador (`gerar-shim-casca.mjs`).

Nada de `casca-real/src/` foi tocado (renderer byte-fiel).

## Mudança visível

**Não.** O renderer é byte-fiel e o diálogo é o mesmo DOM; o que
muda é o destino do texto: antes o sucesso era fingido e o registro
sumia; agora grava, volta no próximo boot como cartão "onde parei" e
Retomar/Esquecer limpam o disco de verdade.

## Provas (saídas reais)

- Rust (disco isolado temporário, espelho dos testes fiéis de
  `desk/tests/resume.test.mjs`): ida e volta com trim/página ≥ 1/máx.
  2 PDFs, filtro do host, corte 240, recusas sem miolo/sem matéria/
  sem objeto (sem criar arquivo), erro de escrita, leitura tolerante
  (torto/gigante/sem miolo) e limpar só a matéria:
  `cargo test retomada` pela trava → **6 passed; 0 failed**.
- JS (fake de invoke no contrato do Rust, padrão casca-b9):
  `tests/casca-b11-r1-resume.test.mjs` → salvar pelo shim persiste e
  devolve o registro (não `undefined`), `init` relê o mesmo texto
  filtrando página fora da biblioteca, limpar apaga, erro sobe →
  **4/4 pass**.
- `cargo test` completo pela trava → **108 passed; 0 failed;
  1 ignored**.
- `npm test` → **361 pass; 0 fail** (21,9 s).
  `verify:fidelidade` → `ok — 673 arquivos`.
  `check` → sintaxe ok em 187 arquivos.

## Capturas do fluxo "Fim do dia" — bloqueio honesto

Não produzidas nesta fatia. Evidências colhidas:

- O harness de par GUI (padrão `scripts/provar-tauri-b11f15.mjs` +
  `scripts/capturar-153-b11f15.mjs`) dirige o porte por gestos
  CGEvent com uma **sonda por modo** publicada pelo shim e uma
  allowlist fechada em `janela.rs:38` (`lado`, `leitor`, `acess16`
  etc.) — **não existe modo para o diálogo "Fim do dia"**; criá-lo é
  código novo de produção (sonda no shim-boot + allowlist) além da
  correção R1.
- O bundle em cache
  (`~/Library/Caches/summa-nativo/target-tauri/release/bundle/macos`)
  é de **antes** desta correção (`stat`: bundle 23:47 ×
  `retomada.rs` 23:51) — fotografar com ele provaria o estado velho.
- É preciso ainda `tauri build` pela trava e gestos por coordenada
  nos dois motores (menu Mais opções → Encerrar por hoje → preencher
  dois campos) nos dois temas, com janela de mesmo tamanho.

Dono: fatia de capturas/sonda GUI da B.11 (padrão f15). A diferença
visível esperada é nula (renderer byte-fiel); a prova do
comportamento é a ida-e-volta em teste acima.

## Limites honestos

- A biblioteca passada ao filtro do Rust é a do payload corrente
  (matéria aberta) mais os caminhos dos livros e o PDF de partida
  (`caminhosAutorizadosB7`). PDF solto por drop não entra na lista —
  espelha o filtro fiel por `allowed` (nenhum `allowed.add` no
  `pdf-drop-host.cjs` da 1.5.3): página de painel solto pode cair no
  filtro dos dois lados; os textos "onde parei"/"próximo passo"
  nunca se perdem.
- `cursoId` vem de `cursoAtualB7` (`estadoEmMemoria.courseId`, fonte
  única B14 do porte) — a mesma chave grava e lê.
- Corte de texto por caracteres Unicode (Rust) contra unidades
  UTF-16 (JS/Bend): só diverge em caracteres fora do BMP no teto.
- Payload de sessão do tutor relê o registro da matéria corrente,
  como o `data.resume` fiel dos mesmos caminhos.
