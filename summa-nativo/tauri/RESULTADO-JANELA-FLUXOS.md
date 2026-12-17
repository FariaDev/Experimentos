# RESULTADO — janela-fluxos: os 6 fluxos do verify:flow no test:janela

Data: 2026-12-17. Worktree `/Volumes/Hd 1tb/summa-slices/guarda-sementes-ci`,
branch `t3/janela-fluxos` (base `bd40613b`), sem push.

## 1. Mapa fiel → caso do porte

Fiel lido em `~/Developer/summa/desk/scripts/verify-flow.mts` (só leitura):

| Fluxo fiel (arquivo:linha) | Preparo fiel | Asserções fiéis | Caso no porte (`testes-janela/executar.mjs`) |
|---|---|---|---|
| `primeira-abertura` (`:285-291`, `prepararPrimeiraAbertura :183-190`, `primeiraAbertura :192-211`) | runtime sem config, cofre `Documents/Obsidian Vault`, `pdfs/Lista 1.pdf` | `body[data-first-run=true]`; avança boas-vindas/passeio, digita nome, escolhe a pasta pelo diálogo mock, chega em `#setup-card[data-step=ready]`; `#setup-data-path === runtime/Documents/Summa`; `#first-run-data-obsidian` existe | `primeira-abertura` (`executar.mjs:504`), prep. `prepararPrimeiraAberturaCasca` (`:93`) |
| `configuracoes` (`:292-297`, `abrirConfiguracoes :158-164`) | curso básico semeado | `statusOnline`; `ControlOrMeta+,`; `#settings-dialog[open]`; aba Avisos; `#settings-sec-avisos` visível | `configuracoes` (`:539`) |
| `modelo-recusado` (`:311-317`, `prepararConversaRecusada :140-149`, `esperarTurnoRecusado :226-240`) | conversa com escolha salva `openai/gpt-6.2-astra` | envia prompt; `article.work` com título `Turno interrompido` e texto `Modelo indisponível; troquei para o padrão. Envie de novo.`; `#stop` oculto | `modelo-recusado` (`:558`) |
| `conta-recusada` (`:318-324`, mesmos helpers) | escolha salva `xai/grok-4.7` | idem com `Reconecte o Grok em Configurações → Pastas e programas e envie de novo.` | `conta-recusada` (`:581`) |
| `erro-generico` (`:325-330`, mesmos helpers) | curso básico | prompt `falha do provedor`; `Turno interrompido` com `O OpenCode não respondeu neste turno.`; `#stop` oculto | `erro-generico` (`:601`) |
| `compactacao-falha` (`:331-337`, `esperarFalhaDeCompactacao :244-282`) | curso básico; fake com `AUTO_COMPACT=failed`, `AFTER=1`, `MESSAGE=insufficient credits zzz`, reply fixa | observa `#toast`; envia mensagem; espera resposta `Resposta de verificação de fluxo.`; `article.work` contém `O OpenCode não conseguiu compactar o contexto. Abra uma sessão nova para continuar.`; `#stop` oculto; frase **não** apareceu em toast; texto cru `insufficient credits zzz` **não** aparece em `#messages` | `compactacao-falha` (`:625`) |

Adaptações ao driver do porte:

- O porte não tem Playwright/WebDriver no macOS (`testes-janela/TENTATIVA-DRIVER.md`). Os
  gestos são reais via `scripts/gestos.swift` (CGEvent na janela do pid), chamados pelo
  método `SessaoApp.gesto` (`executar.mjs:326`): cliques em frações calibradas
  (`FRACOES_CASCA`, `:40`) e digitação por teclas virtuais (`typekey`/`key return`).
- As observações de DOM vêm do espelho de teste da casca (`SUMMA_CASCA REAL desk.espelho*`),
  ligado só com `SUMMA_NATIVO_DEBUG=1` (`casca-real/shim-boot.mjs:8828`, campo novo
  `ConfigCasca.debug` em `src-tauri/src/lib.rs:418,472`). Ele publica três linhas compactas
  (UI/primeira abertura+Configurações, diário do turno, mensagens+toasts), sem semear estado.
- O equivalente do `prepare` fiel vive no harness: `semearCascaTutor` (`executar.mjs:81`)
  reusa a semente travada `semearCascaJanela` e grava a escolha salva em
  `estudo/tutor-sessoes.json` (o equivalente porte do modelo no descritor/`desk.json` fiel);
  `prepararPrimeiraAberturaCasca` (`:93`) cria o estado sem config, o cofre do Obsidian no
  HOME isolado e o PDF sintético. Nenhuma semente foi adicionada ao shim/porte.
- O porte não tinha o caminho de recusa de modelo/conta, erro genérico de provedor nem o
  aviso de compactação automática falha no lado host do tutor (o adaptador fiel mora no
  processo Electron). Foi portado o mínimo observável no tradutor do tutor:
  - `casca-real/tutor-falhas.mjs`: classificação pura (recusa de modelo, conta
    `invalid_grant`/401, detalhe/frase curta de falha de provedor, frase de reconexão com
    provedor).
  - `casca-real/tutor-fake.mjs:769-793`: `session.execution.failed` vira `turn_mark`
    (recusa de modelo/conta) ou `desk_error` não fatal (erro genérico); compactação
    automática falha vira `desk_error` `OPENCODE_COMPACT_FAILED` e a concluída vira
    `desk_warn` `OPENCODE_COMPACTED` (`:666,678`). `session.error` ficou como estava
    (teste npm existente de B8c preservado).
  - `casca-real/shim-boot.mjs:766-810`: `recuperarModeloRecusado` consulta
    `GET /api/model/default`, aplica o padrão com `POST /api/session/:id/model`, persiste a
    seleção e emite `desk_warn` `OPENCODE_MODEL_UNAVAILABLE` com a frase do catálogo e o
    modelo para o chip.
  - `casca-real/apoio-shim.mjs:757,1068`: `abrirTurno` recebe o modelo `provider/id` do
    turno para a frase de conta citar o provedor (Grok/ChatGPT).
  - `scripts/gerar-shim-casca.mjs`: embute `tutor-falhas.mjs` antes de `tutor-fake.mjs`;
    `casca.html` regenerado pelo gerador.

## 2. O que cada caso assere (verdeiro no porte)

1. `primeira-abertura`: `firstRun=true`; avança o wizard por cliques reais até `step=name`;
   digita `Calculo I` e Enter; escolhe a pasta sintética pelo diálogo costurado; chega em
   `step=ready`; `dataPath === $HOME_ISOLADO/Documents/Summa`; `obsidianOption=true`.
2. `configuracoes`: espera `tutorOn=true` (status online); `⌘,` real; `setOpen=true`;
   clique real na aba Avisos; `setSec === 'avisos'`.
3. `modelo-recusado`: prompt real `Responda apenas ok.` com `FAKE_OPENCODE_FAIL=model-not-found`;
   `Turno interrompido` com a frase `Modelo indisponível; troquei para o padrão. Envie de novo.`;
   `#stop` oculto; `estudo/tutor-sessoes.json` com `selecao=opencode/deepseek-v4.1-flash-free`
   (o padrão do fake foi realmente aplicado e persistido).
4. `conta-recusada`: `FAKE_OPENCODE_FAIL=auth-invalid-grant` e modelo salvo `xai/grok-4.7`;
   `Turno interrompido` com `Reconecte o Grok em Configurações → Pastas e programas e envie de novo.`;
   `#stop` oculto.
5. `erro-generico`: prompt real `falha do provedor` (ramo do fake sem classe conhecida);
   `Turno interrompido` com `O OpenCode não respondeu neste turno.`; `#stop` oculto; texto cru
   `Erro de teste do provedor.` ausente da conversa observada.
6. `compactacao-falha`: turno bom com reply fixa; compactação automática falha depois do
   turno; `article.work` contém a frase fixa de compactação; `#stop` oculto; frase ausente
   da lista de toasts observados; `insufficient credits zzz` ausente de mensagens e do diário.

## 3. Vermelho/verde por caso

Verde: `SUMMA_TESTE_SO` dos 6 (rodada dedicada) e depois a suíte inteira 16/16 (seção 4).
Vermelhos obtidos desligando o gatilho de cada comportamento, com o mesmo binário e o
mesmo harness (sem mudar tolerância/critério):

| Caso | Gatilho desligado no vermelho | Saída real do vermelho |
|---|---|---|
| `primeira-abertura` | cofre do Obsidian criado fora do nome esperado (`Outro Cofre`) | `✗ primeira-abertura (22.9 s): recebido false; esperado "opção do cofre do Obsidian presente"` |
| `configuracoes` | atalho do gesto trocado (`cmd 44` em vez de `cmd 43`) | `✗ configuracoes (19.2 s): após 10 s sem diálogo de Configurações aberto; ...` |
| `modelo-recusado` | `FAKE_OPENCODE_FAIL` removido do caso (fake responde normal) | `✗ modelo-recusado (64.2 s): após 60 s sem turno recusado com a frase do modelo indisponível; ...` |
| `conta-recusada` | `FAKE_OPENCODE_FAIL` removido do caso | `✗ conta-recusada (64.2 s): após 60 s sem turno recusado com a frase de reconexão do Grok; ...` |
| `erro-generico` | prompt trocado por `ola` (não entra no ramo `falha do provedor` do fake) | `✗ erro-generico (63.5 s): após 60 s sem turno com a frase de falha do provedor; ...` |
| `compactacao-falha` | `FAKE_OPENCODE_AUTO_COMPACT=ended` (compactação passa em vez de falhar) | `✗ compactacao-falha (89.8 s): após 60 s sem linha da compactação que falhou no diário; ...` |

Saída verde dedicada dos 6 novos (binário copiado do build, `SUMMA_TESTE_SAIDA` em temp do
SSD interno):

```
✓ primeira-abertura (22.3 s) passo=ready pasta=/Users/would/Library/Caches/summa-nativo/iso-testes-janela-B2RAEW/home/Documents/Summa obsidian=true
✓ configuracoes (11.8 s) config aberto secao=avisos
✓ modelo-recusado (8.2 s) titulo="Turno interrompido após 1s" selecao=opencode/deepseek-v4.1-flash-free
✓ conta-recusada (8.2 s) titulo="Turno interrompido após 1s"
✓ erro-generico (8.4 s) titulo="Turno interrompido após 1s"
✓ compactacao-falha (7.8 s) titulo="Compactação falhou" works=1
```

## 4. Gates (saídas reais)

- `npm test` (bash, worktree): `tests 1030 / pass 1027 / fail 0 / skipped 3`
  (inclui os 5 testes novos de `tests/casca-tutor-falhas.test.mjs`).
- `npm run check`: `check: sintaxe ok em 402 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- Build pela trava (`CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri`,
  `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `../comum/pesado.sh ./node_modules/.bin/tauri build --config '{"bundle":{"macOS":{"signingIdentity":"Learning Canvas Code Signing"}}}' --bundles app`):
  `Finished 1 bundle at: .../Summa.app (25.68 MiB)`. `.app` copiado para pasta
  temporária do SSD interno; `Info.plist` com mtime `2026-12-17 04:14:43` (no instante do
  fim do build, < 180 s), conferido antes do `test:janela`.
- `../comum/pesado.sh npm run test:janela` (binário copiado, `SUMMA_TESTE_SAIDA` em
  `$TMPDIR` interno, apagado no fim):
  `16/16 casos passaram em 114.6 s; fotos em .../saida`.
  Os 10 casos antigos passaram sem mudança de critério/tolerância; `casca-livre` e
  `casca-curso` seguem verdes com o espelho novo (as linhas `SUMMA_CASCA` extras são só do
  `SUMMA_NATIVO_DEBUG=1`).

## 5. Lacunas honestas

- **Gestos e geometria:** os cliques por fração foram calibrados nesta máquina em
  1200×700 (primeira abertura) e 1191×763 (Configurações/tutor). Mudança de layout ou de
  escala pode exigir recalibrar `FRACOES_CASCA` (`executar.mjs:40`). O harness continua
  exigindo sessão gráfica (Aqua) e permissão de eventos de acessibilidade, como os casos
  antigos; em CI headless não roda.
- **Sem rede real:** os erros vêm do `fake-opencode.mjs` local (como pedido). A lista Zen
  ao vivo fica desligada pelo isolamento (`SUMMA_NATIVO_SEM_REDE=1`).
- **Recusa de modelo:** o porte simplificou o adaptador fiel: não há as épocas/guardas de
  corrida (`selectionEpoch`/`deliveryEpoch`) nem a recuperação assíncrona completa de
  `opencode-adapter-controls.mts`; a troca para o padrão, a persistência e a marca do turno
  estão cobertas, mas escolha concorrente durante a recuperação e `session.error` com
  `model-not-found-session-error` não têm caso de janela. `session.error` mantém o
  comportamento anterior do tradutor (teste npm B8c intocado), divergente do fiel nesse
  ramo específico.
- **Conta recusada / erro genérico:** a classificação portada cobre recusa de modelo,
  conta (`invalid_grant`/401) e falha sem classe; as classes `free-tier`/`free-limit`/rede/
  inalcançável do fiel não foram portadas nesta fatia (fora dos 6 fluxos). O detalhe cru do
  provedor não é gravado no `desk.log` pelo porte (o fiel grava via `adapter.log`); a
  conversa fica sem ele, que é o que o fluxo assere.
- **Compactação:** o caso cobre a compactação automática (`threshold`) que falha. O
  `/compact` manual (toast quando o cartão não está à vista) segue só com teste unitário do
  tradutor, sem caso de janela.
- **Primeira abertura:** para no passo `Pronto` (como o fiel); não clica em “Criar a
  matéria” nem verifica a criação/persistência do curso, nem a troca efetiva para o cofre do
  Obsidian. O caminho exibido depende do `HOME` isolado do harness (`$TMPDIR` interno).
- **Configurações:** assere diálogo aberto e seção Avisos visível pelo espelho de DOM; não
  compara pixels nem testa os campos da seção.
- **Espelho:** as três linhas `SUMMA_CASCA REAL desk.espelho*` são truncadas (texto do
  diário 190, mensagens 220, toasts 80) e só existem com `SUMMA_NATIVO_DEBUG=1`; servem
  como observável de DOM, não substituem pixel. O `test:janela` antigo continua medindo
  pixel nos casos de pintura.
- **Disco/máquina:** a worktree e o `CARGO_HOME` estão no HD externo disputado; o build
  levou ~13 min e alguns comandos `npm test`/`verify:fidelidade` ficaram lentos por
  contenção de I/O de outras fatias. O `.app` final e a pasta de saída foram copiados para o
  SSD interno; a pasta temporária do teste será apagada no fim.
