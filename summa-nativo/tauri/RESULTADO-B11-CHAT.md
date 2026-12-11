# B.11 — primeira fatia (fechamento de paridade): B8#3, B8#4, B8#6

Escopo entregue: injeção da imagem marcada do `tool_end`, texto completo
de instruções ao provedor no canal real, e comportamento da compactação
igual dos dois lados. Fora do escopo, intocados: B8#9, B8#10, B7#2/#4,
B9#* (seguem com os donos no PARIDADE.md).

Veredito em uma linha por item:

- **B8#3 — fechado por teste e captura 1.5.3; par do porte aguarda
  recaptura** (ver "Disco" no fim): o tradutor espelha o serviço fiel e
  sintetiza a marca; a bolha e o alt nascem no renderer transplantado,
  idêntico ao da 1.5.3.
- **B8#4 — fechado**: o `openCodePrompt` fiel inteiro (base, motor,
  citações, ofertas com a cerca `plot`, regra da web, perfil) é montado
  palavra por palavra e publicado no canal de instruções da sessão;
  byte-igual ao da 1.5.3 nos cenários conferidos.
- **B8#6 — fechado com correção da causa**: a 1.5.3 não mostra bolha de
  resumo (o histórico do servidor a pula); a bolha do porte era a
  divergência, não o fake. Os dois fakes guardam o texto do resumo e os
  dois lados não mostram bolha — capturas nos dois temas nos dois lados.

## B8#3 — imagem marcada do `tool_end`

Caminho fiel (1.5.3, cópia de consulta `/tmp/summa-nativo-ref/desk/src`):

- `pdf/marked-pages.mjs:74` (`imageBlocksOf`): extrai `{data, mimeType,
  page?, file?}` do resultado (MCP ou forma SDK com `source` base64);
  o `source` do bloco NÃO é reaproveitado.
- `pdf/marked-pages.mjs:104` (`markedImagesOf`): só `ler_pdf`
  (`isPdfReadTool`, `:65`) com `args.marcas` não vazio; página = página
  do bloco ou `args.pagina` + índice; arquivo = bloco ou basename de
  `args.caminho`; `source = markSource(page, file)` (`:24`,
  `mesa-pdf-mark:<página>:<arquivo>`).
- `agents/service.cjs:97-104`: no `tool_end`, o serviço troca os blocos
  crus do resultado pelas marcadas (`e.images`); sem marcadas, o evento
  vai sem `images` — o bloco cru nunca chega ao renderer.
- `agents/service.cjs:178` + `marked-pages.mjs:136`
  (`markedImageMessage`): a bolha persistida é mensagem própria do
  ASSISTENTE com blocos de imagem e `source` com `#call=<id>`
  (`withMarkCall`, `:57`), reinserida depois da chamada no histórico.
- `chat/chat-events.mjs:228` + `chat/chat-turn.mjs:316`
  (`paintMarkedPageImages`): o renderer pinta a bolha no próprio
  `tool_execution_end`, com `imageSources` = os `source` das marcadas; o
  alt ("Página 2 de … com marcas do tutor") sai de
  `chat/chat-message-view.mjs:71` (`markedPageAlt`/`markOf`).

Causa real encontrada na primeira implementação do porte: emitia uma
mensagem sintética de usuário (`mesa-img-<id>`), que o renderer nem
pinta (o transplantado não tem ramo de usuário no stream), e copiava o
bloco cru com o `source` que viesse do fake — que não vem, então o alt
saía vazio. A captura do porte pré-correção (`capturas/casca-b11-imagem-claro.png`,
binário anterior a esta correção) mostra a bolha sem o texto do alt,
enquanto o par 1.5.3 (`capturas/153-b11-imagem-claro.png`) mostra o alt.

Porte (`casca-real/tutor-fake.mjs`), espelho um a um:

- `blocosDeImagemDoConteudo`: o mesmo `imageBlocksOf` (inclui a forma
  SDK aninhada e `page`/`file`; sem `source`).
- `imagemMarcadaParaInjetar`: o mesmo `markedImagesOf` (regex
  `(?:^|_)ler_pdf$`, `marcas` não vazio, página/arquivo com os mesmos
  fallbacks, marca sintetizada por `fonteDaMarca` = `markSource`).
- `ferramentaTerminada`: o `tool_execution_end` sai com `images` SÓ
  quando há marcadas — igual ao serviço; removidas a fila pendente e as
  emissões `mesa-img-*`.
- `converterHistoricoTutor`: reinsere a bolha como mensagem do
  assistente (`role: 'assistant'`, imagem pura, `source` com
  `#call=<chamada>`, `toolCallId`), espelho do `_insertMarkedImageMessage`.

Provas:

- `tests/casca-tutor-b11.test.mjs` — "tradutor B.11: mesa_ler_pdf com
  marcas carrega a imagem marcada no tool_end": bloco SEM
  source/page/file; asserta a marca sintetizada
  (`mesa-pdf-mark:2:Aula.pdf`), página e arquivo derivados da chamada,
  nenhuma mensagem sintética, e a ordem (tool_end antes do texto final).
- "imagem sem marcas ou de outra ferramenta nunca injeta": sem o campo
  `images` no tool_end (o serviço fiel também suprime o cru).
- "histórico B.11: a página marcada volta como mensagem do assistente":
  bolha reinserida com `mesa-pdf-mark:2:Aula.pdf#call=call_hist`.
- Integração contra o fake servindo: o fake entrega a imagem no quadro
  SSE e o tradutor a marca no tool_end (o fake não emite `source` no
  quadro; a síntese cobre).
- Par 1.5.3 × porte da imagem nos dois temas:
  `capturas/153-b11-imagem-{claro,escuro}.png` (alt visível) e
  `capturas/casca-b11-imagem-{claro,escuro}.png` (porte do binário
  anterior à correção do alt — recaptura pendente de disco, ver fim).

## B8#4 — instruções completas no canal real

Caminho fiel: `agents/desk-prompts.cjs` (`openCodePrompt`, base do desk
com `FIGURE_RULES` e limites da cerca `plot`, prompt do motor em inglês,
citação, ofertas e perfil via `withProfile`) + `tutor-contract.cjs`
(resolução do perfil: curso → vault → templates embutidos) +
`desk/src/extensions/mesa-figure/guide.mjs` (oferta da figura) e
`figures/plot-spec.mjs`/`plot-expr.mjs` (limites e funções da cerca).

Porte:

- `casca-real/instrucoes-tutor.mjs` (novo): `instrucoesCompletasTutor`
  transpõe a composição inteira, palavra por palavra (base com a cerca
  `plot` e seus limites 4000/6/40/6/6, prompt do motor, citação e
  ofertas incl. revisão, regra da web quando ligada, perfil
  TUTOR.md/LEARNER.md e a neutralização de transcrição).
- `src-tauri/src/tutor.rs`: comando `casca_tutor_perfil` espelha o
  `resolveTutorContract` (cursor de curso → vault → templates; corte de
  64 KiB; curso `mesa-free` sem perfil). Os templates são cópias
  byte-iguais dos da 1.5.3 em `src-tauri/templates/{TUTOR,LEARNER}.md`
  (`include_str!`, fonte única).
- `casca-real/apoio-shim.mjs` (`publicarInstrucoes`) monta o texto via
  `montarInstrucoesTutor({invoke, ...fatos})` e publica no canal real de
  instruções da sessão (PUT fatiado de 7000 bytes, como na 1.5.3);
  `casca-real/shim-boot.mjs` fornece os fatos de `estadoEmMemoria`.

Verificação de fidelidade: o texto do porte foi conferido byte a byte
contra o `openCodePrompt` da cópia de consulta (6007 caracteres no
cenário padrão) e nos cenários pt-BR + Xournal++ + web + sem revisão,
inglês e idioma desconhecido — iguais nos quatro.

Provas (`tests/casca-tutor-b11.test.mjs`): trechos integrais com
arquivo:linha da fonte em cada bloco (abertura/papel, idioma,
ferramentas, cerca `plot`, motor, citação, ofertas, perfil na ordem
TUTOR→LEARNER terminando no LEARNER integral, ausência da regra da web
sem busca), variantes de idioma/Conferir/revisão/web, o comando pedido
ao `casca_tutor_perfil` com os argumentos certos (mock de `invoke`), e a
integração contra o fake servindo: PUT fatiado + GET de leitura
confere o texto enviado byte a byte no canal de instruções.

Limite honesto: no `shim-boot`, `courseDir`/`vaultPath` ainda são `''`
(o estado em memória não os conhece), então na GUI isolada o perfil vem
dos templates embutidos; o resolvedor aceita os diretórios quando a
ligação existir. A transcrição importada entra sempre vazia
(`transcript: ''`), como o corte nomeado da B.8 — a neutralização está
no texto, o conteúdo, não.

## B8#6 — compactação sem bolha dos dois lados

Caminho fiel: o resumo existe no servidor (registro de compactação),
mas o `normalizeHistory` (`agents/opencode-history.cjs`) pula o item —
a 1.5.3 nunca mostra bolha de resumo, nem ao vivo nem no histórico. A
captura 1.5.3 confirma: o log do fake mostra o POST de compactação e o
registro com o texto, e a tela não tem bolha alguma.

DECISÃO B.11 nº 1 (substitui a DECISÃO B.8 nº 6): a bolha que o porte
emitia era a divergência, não a falta dela. Correção na causa, não no
sintoma: removida a bolha viva em `apoio-shim.mjs` (o `compact:` só
resolve `{summary, tokensBefore}` como o `pi-compact` fiel), removida a
injeção do resumo nos seis pontos de `historicoConvertido(serverId)`, e
o `converterHistoricoTutor` pula o registro de compactação como o
`normalizeHistory`.

Fakes alinhados: o fake compartilhado
(`~/Library/Caches/summa-nativo/fakes/fake-opencode.mjs`, fora do repo)
passou a guardar o texto do resumo no registro (manual e automática,
com backup em `/tmp/fake-opencode-antes-b11.mjs`); os passos roteirizados
passam o `content` da ferramenta adiante (o que alimenta o B8#3).

Provas: teste de integração "o registro do fake guarda o resumo; o
histórico fiel o pula (sem bolha)" e o par de capturas nos dois temas,
dos dois lados — `capturas/153-b11-compactacao-{claro,escuro}.png` e
`capturas/casca-b11-compactacao-{claro,escuro}.png`: compactação real
executada (log do fake com o POST), composer limpo, nenhuma bolha de
resumo nas duas pontas.

## Real × stub (nesta fatia)

| Peça | Antes | Agora | Prova |
|---|---|---|---|
| Imagem marcada no `tool_end` | bloco cru repassado; mensagem sintética de usuário | só marcadas, com marca sintetizada, no `tool_execution_end` | testes B.11 (unidade + integração) |
| Bolha da imagem no histórico | ausente (resultado vira texto) | reinserida como mensagem do assistente com `#call=` | teste de histórico B.11 |
| Instruções ao provedor | subconjunto | `openCodePrompt` integral no canal real, perfil via comando Rust | testes B.11 + byte-igual vs 1.5.3 |
| Bolha de resumo de compactação | emitida pelo porte | removida (fiel não tem); registro pulado no histórico | integração B.11 + 4 capturas |
| Registro de compactação do fake | sem o texto do resumo | guarda o texto (manual e auto) | integração B.11 |

Seguem stubs nomeados de outras fatias, intocados: `courseDir`/`vaultPath`
vazios no shim-boot (perfil por template), `transcript: ''`, catálogo MCP
(B8#9), `roundExamId` (B8#10).

## DECISÃOs

- **Nº 1 (B8#6 revertida):** sem bolha de resumo nos dois lados — prova
  na 1.5.3 (captura + `normalizeHistory`); substitui a DECISÃO B.8 nº 6.
- **Nº 2 (B8#3 corrigida):** o serviço fiel não injeta mensagem: ele
  marca o `tool_end` e o renderer pinta; a primeira implementação do
  porte (mensagem sintética de usuário) foi removida por não ter
  equivalente fiel e por perder o alt.
- **Nº 3 (registro, sem troca de código):** `tauri` em
  `src-tauri/Cargo.toml` fica `features = []` (a feature
  `custom-protocol` é gerenciada pelo CLI do Tauri 2). Consequência
  provada nesta fatia: `cargo build` puro produz binário SEM os assets
  embutidos (janela branca; sonda no contexto registrou zero assets);
  a prova de GUI exige `tauri build` ou
  `--features tauri/custom-protocol` explícito.

## Regressão (saídas reais)

`tests/casca-tutor-b11.test.mjs` + `tests/casca-tutor-b8.test.mjs`
(rodam sem dependências, contra o fake compartilhado):

```
✔ tradutor B.11: mesa_ler_pdf com marcas carrega a imagem marcada no tool_end
✔ tradutor B.11: imagem sem marcas ou de outra ferramenta nunca injeta
✔ histórico B.11: a página marcada volta como mensagem do assistente depois da chamada
✔ instruções B.11: o texto completo do openCodePrompt fiel, com perfil
✔ instruções B.11: variantes de idioma, Conferir, revisão e web do fiel
✔ instruções B.11: montar pede o perfil ao comando casca_tutor_perfil
✔ integração B.11: o fake entrega a imagem marcada e o tradutor a marca no tool_end
✔ integração B.11: as instruções publicadas chegam ao fake no canal de instruções
✔ integração B.11: o registro do fake guarda o resumo; o histórico fiel o pula (sem bolha)
✔ tradutor B.8: tool.called/success viram execução + parte toolCall no fim
✔ tradutor B.8: tool.failed vira tool_execution_end com erro
✔ tradutor B.8: permission.asked é auto-recusada com aviso fiel
✔ tradutor B.8: compactação manual resolve com o resumo; falha rejeita em PT
✔ tradutor B.8: settle cancela permissões pendentes sem resposta
✔ integração B.8: turno com ferramenta + compactação manual contra o fake servindo
✔ tradutor (adendo B8c): sessão morta após recusa mostra o texto do catálogo, não o genérico
ℹ tests 16 · pass 16 · fail 0
```

`npm test` COMPLETO e `cargo test` pela trava: NÃO rodados nesta
fatia — bloqueio de disco (seção seguinte): `node_modules/` e `dist/`
foram limpos por espaço antes, e restaurá-los (npm ci + build do vite)
mais o build completo do Rust exigem começar ACIMA do piso de disco,
regra que a fatia não pode violar. Saídas reais do que foi tentado:

`npm test` sem `node_modules`:

```
Error [ERR_MODULE_NOT_FOUND]: Cannot find package '@tauri-apps/api'
    imported from .../summa-nativo/tauri/casca-real/shim-boot.mjs
✖ tests/casca-shim.test.mjs (e casca-b10, casca-b9, casca-ggb, casca-pdf, casca-tutor)
```

`npm run test:janela`: `FALHA preflight: binário release não encontrado.`
(o bundle release foi limpo do target compartilhado por espaço).

`npm run test:atualizador`: `harness falhou: ... "ausente:
.../atualizador-teste-work/pacote-0.1.0.app"; esperado "artefato
preservado (.app 0.1.0)"` (o artefato preservado foi limpo por espaço).

Nenhuma dessas falhas é do código desta fatia (os testes que rodam sem
dependências passam 16/16; as quatro suítes bloqueadas falham por
artefato ausente, antes de qualquer assertiva). Reabrir a regressão
completa é o primeiro passo quando o disco voltar acima do piso —
junto com a recaptura do par da imagem do porte.

## Disco e limpeza

Piso: 26.214.400 KiB livres (`df -k /`). A fatia começou com
26.799.440 KiB; durante os builds de prova caiu a 25.536.988 e depois a
25.026.452 KiB (leituras do orquestrador). Limpeza feita SÓ de cache
nosso reconstruível: artefatos de build do target compartilhado
(`build/`, `deps/`, `incremental/`, libs), `dist/` e `node_modules/`
da worktree, cache do npm, cache de registro do cargo, e a cópia
isolada da 1.5.3 em `/tmp/summa-nativo-base` (345 MiB aparentes;
liberou ~0 pela APFS — blocos clonados de snapshot). Nunca
`tmutil thinlocalsnapshots` nem snapshot do sistema; a cópia de
consulta `/tmp/summa-nativo-ref` ficou intocada.

Números finais da fatia: ANTES da limpeza da cópia isolada,
26.111.556 KiB; leitura final, 26.107.104 KiB — segue ABAIXO do piso
por ~107.000 KiB, preso em clones/snapshots do sistema que esta fatia
não pode tocar. Por isso: nenhum build pesado novo depois desse ponto, e
a recaptura do par de imagem do porte (exige rebuild com
`--features tauri/custom-protocol`) ficou pendente, registrada como
limite acima. Assim que o disco voltar acima do piso (rotação de
snapshot), a sequência é: `npm ci` + `npm run build` (dist), rebuild
pela trava, recapturar `casca-b11-imagem-{claro,escuro}.png`, rodar
`npm test` + `cargo test` + `test:janela` + `test:atualizador`
LIMPANDO node_modules/dist/target ao fim.

Lock liberada, nenhum processo da fatia vivo, cópia isolada apagada,
checksums e provas em `~/Library/Caches/summa-nativo/casca-b11-prova/`
(logs do fake e da GUI; as capturas commitadas estão em `capturas/`).

## Adendo do orquestrador (10:25 UTC do Duet): suíte completa e recaptura do par de imagem

O Lucas autorizou apagar os snapshots locais; com o disco de volta a
53.494.524 KiB livres, a suíte que faltava rodou no merge `b52cc48`
(sem tocar a trava do build, conforme a decisão do Duet):

- bundle assinado: `.app` 17,47 MiB, dmg 8,13 MiB (sha do binário
  conferido entre o bundle e a cópia de prova);
- `npm run test:janela`: **8/8 em 38,0 s**;
- `npm run test:atualizador`: **3/3 PASS** (artefatos 0.1.0/0.1.1
  reconstruídos conforme o §6 do RESULTADO-ATUALIZADOR, como na B.10).

A recaptura do par de imagem primeiro repetiu o sintoma (foto do porte
byte-idêntica à anterior, alt vazio), então o orquestrador sondou o
runtime com duas sondas temporárias (já revertidas; nenhum código de
produto mudou):

1. Log no `tool_execution_end` do tradutor (shim):
   `tool_end images=[{source:"mesa-pdf-mark:2:sintetico-b11.pdf",
   mimeType:"image/png",dataLen:709}]` — a marca sintetizada chega ao
   renderer.
2. Texto visível no `paintImageAlts` do renderer transplantado:
   `PROBE-ALTS sources=["mesa-pdf-mark:2:sintetico-b11.pdf"] shots=1
   alts=["Página 2 de sintetico-b11.pdf com marcas do tutor"]` — o
   atributo `alt` é atribuído com o mesmo texto da 1.5.3.

A causa era a fixture do cenário (`PNG_1PX_B64` nos dois scripts de
captura): decodificando o base64, o chunk IDAT tem CRC inválido e os
chunks seguintes são lixo — um PNG corrompido de 531 bytes. Ele quebra
nos dois motores; o Chromium pinta o texto do `alt` da imagem quebrada
sobre o ícone, o WKWebView não pinta (o atributo está no DOM, provado
pela sonda 2). Os testes Node não viam o problema porque não decodificam
o PNG.

Correção só na fixture: os dois scripts passaram a usar um PNG válido
de 160×48 (511 bytes, CRCs conferidos por decodificação no script de
geração). Par recapturado dos dois lados nos dois temas
(`casca-b11-imagem-*` × `153-b11-imagem-*`, esta última de uma cópia
isolada por `ditto` do dmg oficial 1.5.3, já apagada): a bolha da
página marcada é a mesma nos quatro, com a imagem carregada. No uso
real as imagens marcadas são PNGs válidos de renderização do PDF, então
o comportamento visível é o da imagem carregada, igual dos dois lados;
a igualdade do `alt` no DOM está provada pela sonda.

Com o par, o B8#3 sai de `[x] por teste` para `[x]` no PARIDADE.

