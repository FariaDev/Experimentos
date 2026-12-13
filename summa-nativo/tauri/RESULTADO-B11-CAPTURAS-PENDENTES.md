# RESULTADO B.11 — capturas pendentes (exportChat, R6, R9, B8 blob)

> **Repreparo 2 sobre `d6a2642` (2026-12-12):** este resultado foi
> transplantado do commit da prep `e20515e` (branch
> `t3/b11-capturas-pendentes-rebase-prep`, sobre `e74e13e`) para a
> branch `t3/b11-capturas-pendentes-reprep2` como `392c4fc`, sem
> recaptura — PNGs, logs e scripts byte a byte iguais aos da prep.
> Mapa, provas do transplante e limites herdados em
> `RESULTADO-B11-CAPTURAS-PENDENTES-REPREP2.md`. As DECISÕES nº 1–4
> abaixo seguem verbatim da prep.

Branch `t3/summa-tauri-b11-capturas` (base `d1fc3ad`). Fiel: cópia isolada
1.5.3 em `/tmp/summa-b11pend-prova/ref153` (nunca a instalada), `--user-data-dir`
e runtime sintéticos próprios. Porte: bundle próprio em
`/tmp/summa-b11pend-prova/bundle-meu.app`. Janela lógica dos dois lados:
1191×763 (2382×1526 px @2x), exceto a janela mini do fiel quando ligada.
Toda foto abaixo foi olhada por mim antes de aceitar.

Scripts desta fatia: `scripts/capturar-153-b11pend.mjs`
(fiel, CDP) e `scripts/provar-tauri-b11pend.mjs` (porte; frentes
export/mini/quadro/blob/estatico). Sondas novas no shim-boot:
`exportpend` e `quadropend` (atrás de `SUMMA_NATIVO_LADO_PROVA`),
`casca.html` regenerado com `node scripts/gerar-shim-casca.mjs`
(união config-shim + pdf-grants-shim + link-confirm-shim intacta).
Builds pela trava `comum/pesado.sh`, `CARGO_TARGET_DIR` compartilhado.
O binário do porte nas fotos: mini/estático com o build das 05:31;
blob com o build das 06:09 (build3, única diferença dele para o anterior:
regex `/export/i` da sonda de exportar).

## 1. exportChat — fluxo completo com diálogo de salvar

**Lado fiel 1.5.3 isolada: completo nos dois temas.**

| Foto | Tema | Tamanho | O que mostra (olhada) |
|---|---|---|---|
| `capturas-prova-b11pend/153-claro-export-dialogo.png` | claro | 2382×1526 | NSSavePanel compacto sobre a mesa sintética "Estudo (B.1)": Save As `Mesa — Estudo (B.1) — 2026-12-12…`, Where: `Summa` (pasta sintética do vault temporário, sem barra lateral, nenhuma pasta real) |
| `capturas-prova-b11pend/153-escuro-export-dialogo.png` | escuro | 2382×1526 | Idem sobre a mesa escura; o painel nativo segue a aparência do sistema (claro) |
| `capturas-prova-b11pend/153-claro-export-toast.png` | claro | 2382×1526 | Toast "Sessão exportada: Mesa — Estudo (B.1) — 2026-12-12 05.57.md" |
| `capturas-prova-b11pend/153-escuro-export-toast.png` | escuro | 2382×1526 | Idem |

Log (`153-{tema}-export.log`): item real do ⋯ clicado
("Exportar sessão em Markdown"), arquivo gravado em
`vault-sintetico/Summa/` nos dois temas, toast conferido.
O painel não mostra pastas reais: destino semeado sintético, painel
compacto sem sidebar. **Nenhuma pasta do usuário foi fotografada nas
capturas aceitas** (ver incidente abaixo).

**Lado porte: NÃO capturado — bloqueio de produto (DECISÃO nº 1).**
Nesta base o porte ainda é pré-correção (`be7b582`/`9f24987`, fila
serializada do orquestrador): o caminho real `casca_estudo_gravar`
recusa `exportacao-chat.md`, não há `casca_exportar_chat` nem diálogo
nativo. Capturar o porte agora fotografaria o toast de erro, não o
fluxo. Por ZERO-mudança-de-produto, a frente parou aqui.

**DECISÃO nº 1 — exportChat porte.** Dono: orquestrador no merge da
correção `9f24987` + recaptura do porte. Ao mesclar, recapturar com
`provar-tauri-b11pend.mjs export {claro,escuro}` (sonda `exportpend`
já pronta: clica o item real do ⋯ e registra o toast; falta entrar na
allowlist Rust — ver DECISÃO nº 4). O par fiel acima é reutilizável
sem recaptura. Só então a caixa `[x]` do exportChat volta, como já
registrado no PARIDADE.

## 2. R6 miniMode — janela mini ligada/desligada

**Lado fiel: completo nos dois temas.**

| Foto | Tema | Tamanho | O que mostra (olhada) |
|---|---|---|---|
| `capturas-prova-b11pend/153-claro-mini-desligada.png` | claro | 2382×1526 | Mesa cheia sintética |
| `capturas-prova-b11pend/153-claro-mini-ligada.png` | claro | 720×960 (inner 360×448) | Janela mini no canto: só conversa, pin + expandir no topo |
| `capturas-prova-b11pend/153-escuro-mini-desligada.png` | escuro | 2382×1526 | Mesa cheia escura |
| `capturas-prova-b11pend/153-escuro-mini-ligada.png` | escuro | 720×960 (inner 360×448) | Mini escura, mesmo layout |

Log (`153-{tema}-mini.log`): toggle pelo item real do menu,
`mini ligada (inner 360x448): sim`, volta restaura 1191×731.

**Lado porte: gap fotografado nos dois temas.** Gesto real ⌘⇧M
(`gestos cmdshift 46`) via `provar-tauri-b11pend.mjs mini {tema}`:

| Foto | Tema | Tamanho | O que mostra (olhada) |
|---|---|---|---|
| `capturas-prova-b11pend/tauri-claro-mini-desligada.png` | claro | 2382×1526 | Mesa semeada (idêntica ao estático) |
| `capturas-prova-b11pend/tauri-claro-mini-ligada.png` | claro | 2382×1526 | Layout CSS mini entra (coluna só conversa, pin/expandir), mas a janela **não encolhe** |
| `capturas-prova-b11pend/tauri-escuro-mini-desligada.png` | escuro | 2382×1526 | Mesa escura semeada |
| `capturas-prova-b11pend/tauri-escuro-mini-ligada.png` | escuro | 2382×1526 | Idem no escuro |

Log (`tauri-{tema}-mini.log`): `STUB desk.miniMode {"on":true}` nos
dois temas — o renderer chama, o host é stub; sem resize nem
alwaysOnTop. Veredito: comportamento atual do porte ≠ fiel; a metade
visual (layout) já existe, a metade de janela falta.

**DECISÃO nº 2 — R6.** Dono: fatia R6 (correção `47e31a9` na fila).
Após o merge, recapturar `mini {claro,escuro}`: esperado 720×960.

## 3. R9 quadro — peça da matéria abre na aba do quadro da Livre

**Lado fiel: completo nos dois temas.**

| Foto | Tema | Tamanho | O que mostra (olhada) |
|---|---|---|---|
| `capturas-prova-b11pend/153-claro-quadro.png` | claro | 2382×1526 | Aba Livre ativa, peça "Busca linear" aberta na aba do quadro (código + vetor 3·1·4·1·5, passo 1/2) |
| `capturas-prova-b11pend/153-escuro-quadro.png` | escuro | 2382×1526 | Idem no escuro |

Log (`153-{tema}-quadro.log`): peça publicada pela rota real do
executor, abertura via `openPieceInQuadro`
(`./src/study/quadro/quadro-open.mjs`), quadro da Livre com a peça.

**Lado porte: NÃO capturado — bloqueio de produto (DECISÃO nº 3).**
`desk.quadroOpenFromCourse` é stub Proxy no porte; o clique real em
"Abrir no quadro" não abre a peça. A sonda `quadropend` está pronta
no shim (publica a peça sintética e segue o caminho do botão), mas
não dispara: fora da allowlist Rust (DECISÃO nº 4). Como evidência do
estado atual, fotos estáticas do porte semeado (mesmo tamanho):
`capturas-prova-b11pend/tauri-{claro,escuro}-estatico.png`
(2382×1526; mesa "Estudo (B.1)" sem peça — olhadas).

**DECISÃO nº 3 — R9.** Dono: fatia R9 (correção `0db2392` na fila).
Após o merge (shim delegando ao host do quadro), recapturar
`quadro {claro,escuro}` com a sonda `quadropend`.

**DECISÃO nº 4 — allowlist de sondas.** `lado_prova_de`
(`src-tauri/src/janela.rs`) só deixa passar 13 modos conhecidos;
`exportpend`/`quadropend` devolvem `""` e a sonda nunca roda
(comprovado: run do export não gerou nenhuma linha `sondaExportPend`
no log). Estender a lista é mudança de produto (Rust + teste de
costura), fora do mandato zero-produto desta fatia. Dono: fatias de
correção do exportChat/R9, ao mesclar — adicionar os dois modos à
lista e ao teste `lado_prova_sem_env_e_vazio_e_so_os_modos_conhecidos_passam`.
As sondas já estão no shim-boot/`casca.html` e inertes sem o modo.

## 4. B8 blob — prévia com imagem `blob:` (par fechado)

**Par mesmo-tamanho dos dois temas, confirmado no DOM dos dois lados.**

| Lado | Foto | Tamanho |
|---|---|---|
| Fiel 1.5.3 | `capturas/casca-b11-blob-153-{claro,escuro}.png` | 2382×1526 |
| Porte | `capturas/casca-b11-blob-figura-{claro,escuro}.png` (substituídas nesta fatia) | 2382×1526 |

Fiel (olhadas): documento de prévia em tela cheia — "Imagem da
atividade", xadrez magenta/limão, legenda "xadrez magenta e limao
(sonda blob B8, dados sintéticos)".
Porte (olhadas): mesma prévia (título, xadrez, legenda) como overlay
sobre a mesa semeada "Estudo (B.1)" — composição limpa, sem o
assistente de primeira execução que estragava as fotos anteriores.
DOM confirmado pelo caminho do script (não sonda manual):
`provar-tauri-b11pend.mjs blob {claro,escuro}` →
`figura-ok: true png=true pixelMagenta=true previewed=true` nos dois
temas (`capturas-prova-b11pend/tauri-{tema}-blob.log`; cópias em
`capturas-prova-b11pend/tauri-{tema}-blob.png`).
Janela lógica do porte = padrão de abertura 1191×763 (bounds semeados
no estado), não 3200×1606.
**Veredito: a condição que mantinha B8#9 em `[~]` (par do porte
recapturado pelo script, mesmo tamanho) está cumprida.** Nota
datada adicionada ao PARIDADE; a caixa continua `[~]` até decisão do
orquestrador no merge — esta fatia não flipa caixa sozinha.

## Incidente de isolamento (transparência)

Na primeira tentativa do diálogo do fiel, sem `--user-data-dir`, o
Electron leu o `userData` real: as fotos mostravam a matéria real do
usuário e um Return salvou
`Mesa — Alemão — 2026-12-12 05.55.md` (59 bytes, só cabeçalho, sem
conteúdo de conversa) no vault real
`/Users/would/Documents/Obsidian Vault/Summa/`.
Remediação imediata: arquivo exportado apagado, as duas fotos
vazadas apagadas, e toda captura seguinte passou a exigir
`--user-data-dir` temporário + guarda dura (aborta antes de
fotografar se a matéria sintética "Estudo (B.1)" não estiver
visível). Resíduo sem restauração possível: no boot, o app fiel
reescreveu o próprio `desk.json`/`study-stats.json` do runtime real
(estado interno dele mesmo, nenhuma edição manual). Nenhuma foto
aceita nesta fatia mostra dado real; as únicas ocorrências de tema
real foram as duas fotos apagadas na hora.

## Provas corridas

- `npm run verify:fidelidade` → `ok — 673 arquivos conferem com desk/src v1.5.3`.
- `npm test` → **441 pass, 0 fail** (antes da limpeza).
- `node --check` nos dois scripts novos e no shim-boot: OK.
- `casca-real/src/` intocado (o diff é só shim-boot + sondas,
  `casca.html` regenerado e os scripts/fotos desta fatia).
- Cargo: sem teste rodado (nenhum Rust tocado nesta fatia).

## Limites honestos

- exportChat e R9 no porte: sem par — bloqueios de produto com dono
  nomeado (DECISÕES nº 1, 3, 4). As fotos fiéis dos dois fluxos estão
  prontas e reutilizáveis.
- R6 no porte: par de gap, não de paridade (DECISÃO nº 2).
- O diálogo fiel do escuro aparece claro (aparência do sistema),
  comportamento nativo do painel, não defeito.
- Fotos de mesa estática do porte têm locale `en` (estado semeado sem
  `uiLanguage`), igual ao boot fiel do diálogo; os fluxos fiéis
  aceitos estão em pt-BR.
- Resíduo do incidente acima (`desk.json`/`study-stats.json` reais
  reescritos pelo próprio app no boot vazado); apagado o exportado e
  as fotos, sem como restaurar o conteúdo anterior desses dois
  arquivos de estado.
