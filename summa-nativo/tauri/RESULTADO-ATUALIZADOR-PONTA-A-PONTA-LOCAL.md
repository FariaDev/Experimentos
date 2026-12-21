# Resultado — Atualizador ponta a ponta local (Duet 19:11; item 15 segue `[~]`)

Fatia `atualizador-ponta-a-ponta-local`, branch `t3/atualizador-local`
(base `6102e84`). Prova o fluxo inteiro do atualizador **como em
produção, sem produção**: chave descartável só de teste fora do repo,
servidor `localhost` próprio, builds assinados pela trava e conferência
visível contra a 1.5.3 nos dois temas. Nada de release, endpoint real,
repo da Summa ou chave real foi tocado; o passo final de publicar ficou
num comando único proposto abaixo (item 15 continua `[~]` só por
publicar, como manda o pedido).

## Método

1. **Chave descartável**: `tauri signer generate --ci` numa pasta
   temporária fora do repo (`chmod 700`, senha vazia), gerada nesta
   sessão só para a prova e **apagada na limpeza** (prova abaixo). A
   pública temporária morou só num overlay JSON também temporário
   (endpoint `http://127.0.0.1:18766/summa-nativo-teste/latest.json`,
   `dangerousInsecureTransportProtocol` do loopback de teste). Nenhuma
   das duas entrou em arquivo versionado; o overlay versionado de teste
   (`tauri.updater-teste.conf.json`) **não foi alterado**.
2. **Builds pela trava** (`comum/pesado.sh`, `nice`, `CARGO_HOME` e
   `CARGO_TARGET_DIR` absolutos), sempre com `cd` na worktree:
   - 0.1.0: `--features atualizador-teste` (inclui `prova-boot` + `prova-sondas`,
     que deixam vivas `SUMMA_NATIVO_ATUALIZADOR`/`TEMA` no build release de
     teste) + overlay temporário;
   - 0.1.1: idem + overlay versionado de versão (`tauri.updater-teste-0.1.1.conf.json`),
     assinado com a chave descartável (`TAURI_SIGNING_PRIVATE_KEY`
     apontando para o arquivo temporário).
   Artefatos preservados só na pasta temporária da prova
   (`pacote-0.1.0.app`, `pacote-0.1.1.app.tar.gz` + `.sig`, 12,02 MiB).
3. **Servidor local** próprio do harness (`updater-teste/executar.mjs`,
   estendido com o 4º caso) servindo `latest.json` estático + tar na
   porta 18766; o roteiro visual (`scripts/provar-atualizador-local.mjs`)
   sobe servidor próprio equivalente, com gotejamento do tar no cenário
   de download para a foto do estado Baixando.
4. **Lançamentos sempre isolados** (`scripts/isolamento-captura.mjs`):
   cópia temporária do `.app` em base própria, semente sintética B.7
   copiada e conferida (`Estudo (B.1)`), tema por
   `SUMMA_NATIVO_TEMA` (claro/escuro), casca real (sem virgem, sem
   calço) nos cenários visuais. `.app` nunca em `/Applications`.
5. **Fiel 1.5.3**: cópia interna preparada pelo caminho oficial
   (`scripts/preparar-fiel-cdp.mjs` a partir da cópia de consulta),
   runtime sintético por tema, foto via CDP
   (`scripts/capturar-153-atualizador-local.mjs`) com o Sobre aberto
   pelo gesto do próprio renderer (`openAbout` do módulo que o main já
   carregou). Textos/diálogos da fiel também lidos na fonte
   (`locales/pt-BR.json`, `dialogs.mjs`, núcleo gerado deles,
   `about-update.mjs`, `update-progress-ui.mjs`, `update-host.cjs`).
6. **Divergências visíveis corrigidas** no Rust/shim (nunca em
   `casca-real/src`; `casca.html` só pelo gerador) com teste
   vermelho→verde antes da correção (detalhe abaixo).

## Prova de processo (pid/plist/GETs)

`npm run test:atualizador` sobre os builds **novos** (chave descartável,
porta 18766 via `SUMMA_ATUALIZADOR_WORK`/`SUMMA_ATUALIZADOR_PORTA`):
**4/4 PASS** — atualiza 0.1.1 (pid antigo → novo, plist 0.1.1, GET do
tar), sem versão nova, assinatura inválida recusada (segue 0.1.1
ausente, plist 0.1.0) e **sem rede** (caso novo: servidor desligado
antes da subida — erro `verificar_atualizacao` tratado, nenhum
download, app utilizável na 0.1.0). O mesmo gate sobre os artefatos
antigos preservados (porta 18765, chave de teste da A.4) também
**4/4 PASS**, mantendo o `test:atualizador` verde nos dois mundos.

## Prova visual (porte × fiel, dois temas)

Saídas em `capturas-atualizador-local/` (PNG + despejos `.txt`
sanitizados: sem caminho do usuário, sem pasta temporária; URLs são só
o localhost de teste):

| Estado | Porte (claro/escuro) | Fiel (claro/escuro) |
|---|---|---|
| Disponível | `porte-disponivel-claro.png`, `porte-disponivel-escuro.png` | (fonte: `UpdateReady`) |
| Baixando | `porte-baixando-claro.png`, `porte-baixando-escuro.png` | (fonte: `UpdateDownloading`) |
| Pronta p/ reiniciar | `porte-pronta-claro.png`, `porte-pronta-escuro.png` | (fonte: `UpdateStaged`) |
| Pós-relaunch | `porte-pos-relaunch-claro.png`, `porte-pos-relaunch-escuro.png` | — |
| Assinatura recusada | `porte-assinatura-recusada-claro.png`, `porte-assinatura-recusada-escuro.png` | (fonte: `UpdateRecovered` + `update.failureSignature`) |
| Sem rede | `porte-sem-rede-claro.png`, `porte-sem-rede-escuro.png` (mesa sem pill) | `fiel-sobre-claro.png`, `fiel-sobre-escuro.png` (estado “Atualizada”) |
| Antes de aplicar | `porte-before-aplicar-claro.png`, `porte-before-aplicar-escuro.png` | — |
| Inicial | `porte-inicial-claro.png`, `porte-inicial-escuro.png` | — |

O cenário **baixar** clica de verdade: pill → “Ver no Sobre” →
“Atualizar e reiniciar” → foto Baixando (24%, passos e Cancelar) →
foto pronta (“v0.1.1 pronta · a Summa salva o que está aberto, fecha e
reabre”, Mais tarde/Reiniciar agora) → “Reiniciar agora” → foto do app
reaberto (plist 0.1.1, pid novo, sem pill). O cenário **invalida**
mostra no painel “A atualização para v0.1.1 falhou — a versão anterior
voltou (A assinatura da atualização não confere.).” com pill
“Atualização não concluída”, plist seguindo 0.1.0 e app utilizável.

### Comparação fiel × porte (textos, diálogos, estados)

- **Disponível**: fiel `UpdateReady` (“vX disponível”, notas,
  “Atualizar e reiniciar”) = porte (foto acima, idêntico nos dois
  temas; pill “Atualização disponível · v0.1.1”).
- **Baixando**: fiel `UpdateDownloading` (“Baixando vX · bytes · % ·
  falta Ns”, passos Baixar/Conferir/Fechar..., Cancelar) = porte
  (foto: “3 de 13 MB · 24% · falta 10 s”, passos idênticos).
- **Conferindo**: fiel publica `verifying` (com espera de 450 ms para
  pintar); o porte agora emite `verifying` no fim do download (antes
  pulava do Baixando ao fim — corrigido abaixo).
- **Pronta**: fiel `UpdateStaged` (“vX pronta · … Mais tarde /
  Reiniciar agora”) = porte (foto idêntica; antes o porte reiniciava
  direto sem este estado — corrigido abaixo).
- **Assinatura inválida**: fiel `UpdateRecovered` com
  `update.failureSignature` traduzido = porte (foto acima). Antes o
  porte mostrava o inglês cru do plugin — corrigido abaixo.
- **Sem rede**: fiel `UpdateFailed`/`UpdateOffline` no Sobre; porte
  falha limpo sem pill, mesa utilizável (foto) e erro tratado no
  despejo/harness. O texto do diálogo offline é o mesmo do catálogo
  fiel por construção (renderer compartilhado); a foto do diálogo
  offline do porte não foi obtida por automação (menu nativo não
  alcançável nesta sessão — ver Lacunas).
- **Atualizada (fiel fotografada)**: “✓ Atualizada. Conferido hoje às
  HH:MM. ↻” nos dois temas; o porte pinta o mesmo estado pelo mesmo
  núcleo quando a versão servida é a atual/corrente (caso
  sem-versao-nova do harness + testes B.10/B.11 de componentes).

Divergências restantes visíveis (registradas, fora do escopo de
correção desta fatia): a linha **Node (sistema)** do “O que a Summa
usa” aparece na fiel (Node embutido do Electron) e não no porte
empacotado (sem Node embutido; mesma DECISÃO já registrada nos
componentes B.11); o lead do porte mostra “Versão oficial” sob a
versão do kernel fiel (comportamento pré-existente do porte).

## Divergências corrigidas (vermelho → verde)

1. **Motivo da falha em português do catálogo, não inglês do plugin.**
   O porte guardava/publicava o erro cru (`The signature verification
   failed`). Espelhando o `publishFailure` fiel, o Rust agora mapeia
   assinatura → `update.failureSignature`, queda de rede →
   `update.failureConnection`, resto → `update.failurePrepare`, e
   publica a chave no fio de mensagens (`U+E000 + chave`) que o
   `text()` do renderer traduz — inclusive no `verificar` (resultado
   `error` guardado). Teste Rust novo
   (`test_motivo_atualizador`, 2 testes): **vermelho** com o mapeamento
   provisório (ambos falhando: chave errada para assinatura e fio sem
   a marca) → **verde** após a correção. A foto de assinatura acima é
   a prova visível.
2. **Estados `verifying` e `ready` + reinício pelo painel.** O Rust
   emite `verifying` ao fim do download (o `onVerify` fiel), publica
   `ready` ao instalar e guarda a pendência; quem reinicia é o comando
   novo `reiniciar_atualizacao`, chamado pelo `updateRestart` do shim
   (antes: recusa fixa). O harness por env
   (`SUMMA_NATIVO_ATUALIZAR_INSTALAR=1`) segue reiniciando na hora,
   como na A.4. Teste JS novo no `casca-b10` (restart com pronta chama
   o comando; sem pronta recusa pela frase fiel): **vermelho 10/11**
   antes → **verde 11/11** depois.
3. **Toast “Atualizando para v — ” com versão vazia.** Visto na foto
   da pronta antes da correção: o `updateApply` do porte devolvia só
   `{ok:true}`, sem o `ready`/`version` staged do host fiel, e o
   painel disparava o toast de reinício automático com a versão vazia.
   Agora devolve `{ok:true, ready:true, version}` (a versão que o
   comando Rust retorna). Teste do `casca-b10` ajustado: **vermelho**
   (1 falha) → **verde**; a foto da pronta pós-correção não tem toast.

Arquivos tocados (só shim/Rust/harness/scripts de prova; **nada** em
`casca-real/src`, `casca.html` regenerado pelo gerador):
`src-tauri/src/lib.rs`, `casca-real/shim-boot.mjs`, `casca.html`,
`updater-teste/executar.mjs` (+ caso sem-rede e guarda de principal),
`tests/casca-b10.test.mjs`, scripts novos de prova
(`provar-atualizador-local.mjs`, `capturar-153-atualizador-local.mjs`,
`clicar-botao-ax.swift`, `clicar-item-menu-real.swift`), helper de
menu com espera de ativação (`clicar-menu-ax.swift`), publicação
(`scripts/publicar-atualizador.mjs`, `tests/publicar-atualizador.test.mjs`,
`package.json`) e esta prova visual.

## Gates

- JS adjacentes/novos: `casca-b10` (11), `casca-b11-updater-componentes`,
  `casca-b9`, `publicar-atualizador` — **43/43** juntos.
- `npm run test:atualizador`: **4/4** nos builds novos e **4/4** nos
  artefatos antigos preservados.
- `npm run check`: sintaxe ok (342 arquivos).
- `npm run verify:fidelidade`: ok (673 arquivos, nenhum byte divergiu).
- Rust pela trava com `HOME` temporário: suíte `--lib` **338 passed,
  0 failed, 1 ignored** (inclui os 2 testes novos do motivo).
- Build normal limpo (sem features/overlay/chave de teste), conferido
  por `strings` no binário: sem endpoint/chave da prova (resultado
  abaixo na limpeza).

## Comando único proposto para publicar (passo final do Lucas)

Novo `npm run publicar-atualizador`
(`scripts/publicar-atualizador.mjs`): valida o ambiente por variáveis
(erro nomeado com o formato esperado), builda a produção assinada pela
trava com overlay temporário montado do ambiente, gera o `latest.json`
estático e copia manifesto + artefatos ao destino do ambiente. Sem
credencial nem endpoint embutidos. Um comando só:

```bash
SUMMA_ATUALIZADOR_ENDPOINT=https://HOST/summa-nativo/latest.json SUMMA_ATUALIZADOR_PUBKEY_FILE=$HOME/.config/summa-nativo/atualizador.pub TAURI_SIGNING_PRIVATE_KEY=$HOME/.config/summa-nativo/atualizador.key SUMMA_ATUALIZADOR_DESTINO_DIR=/caminho/de/transferencia npm run publicar-atualizador
```

Opcional: `SUMMA_ATUALIZADOR_NOTAS`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`
(só se a chave tiver senha) e `-- --simular` para só mostrar o plano.
Se o destino for remoto, o Lucas sobe a pasta de transferência com o
rsync/rclone que já usa (o comando deixa os três arquivos prontos e
conferíveis nela). Nada foi executado contra produção nesta fatia —
só o `--simular` com caminho de exemplo foi rodado, sem build.

## Lacunas e DECISÕES

- **DECISÃO (automação de sessão)**: o Sobre offline do porte não foi
  fotografado porque o menu nativo não é alcançável pela automação
  desta sessão (app não ativa sem Accessibility: AXPress no título,
  clique real segurado e paleta ⌘K todos medidos sem abrir o menu;
  helpers `clicar-item-menu-real.swift`/`clicar-botao-ax.swift` ficam
  para repetição). Para o usuário o caminho é o mesmo da fiel (menu
  Summa/Ajuda); o estado offline está provado no processo (harness
  sem-rede + despejo `status=error`) e o texto é o do catálogo fiel.
- **DECISÃO B.10-D9 mantida**: cancelar um download em curso segue
  recusa nomeada (o plugin não expõe cancelamento); no painel o
  “Cancelar” durante Baixando cai nessa recusa tratada, sem fingir.
- Resultado `applied` fresco da fiel (“Atualizada para vX” uma vez)
  não foi espelhado: o porte re-checa no Sobre e pinta o estado
  corrente equivalente; marcar `fresh` sem consumo prenderia o painel
  no resultado velho.
- `url`/`size` do manifesto não são expostos pelo check do porte (a
  fiel mostra “vX disponível · N MB” sem notas nesse ramo); com notas
  no manifesto os dois pintam `UpdateReady` igual.
- **Build normal limpo**: `tauri build --bundles app` sem
  features/overlay/chave de teste pela trava (4m29s); `strings` no
  binário com **0** ocorrências de `18766`, `18765`,
  `summa-nativo-teste`, `atualizador.example.invalid`, da pública
  descartável e de `Summa.app.tar.gz`; plist 0.1.0.
- **Limpeza total provada**: pasta temporária da prova (chave
  descartável, overlay, builds e cópias temporárias, cópia interna
  da fiel e
  `HOME` temporário de Rust — 937 MiB) apagada com `rm -rf`;
  conferido depois: pasta ausente, nenhum processo com o caminho da
  prova, portas 18765/18766 livres (`lsof` vazio) e zero ocorrências
  da chave descartável nos arquivos do repo. Os artefatos antigos da
  A.4 / suíte Rust compartilhados (fora da pasta da prova) não foram
  tocados. Disco ao fim: 43,2 GiB livres em `/` (máquina
  compartilhada). Hash do commit local no handoff da fatia a este
  arquivo (ele vai dentro do próprio commit).

