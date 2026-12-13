# B.11 — correções dos P2 da revisão somente-leitura da mainline (caa6f4f)

Base: `refs/heads/summa-nativo/fase-1` em `caa6f4f` (branch
`t3/b11-revisor-p2-fixes`, criada por `git checkout -B` a partir da base
antes de qualquer edição). Revisão de origem:
`REVISAO-B11-MAINLINE-CAA6F4F.md` (commit `1403821`, branch
`t3/review-tauri-port-b11`), itens P2 de código nº 1, 2, 3, 5 e 7 —
mapeados abaixo aos itens 1–5 da ordem desta fatia. Um commit por
correção, sem push e sem tag. `casca-real/src/` intocado; nenhum shim
mudou, logo `casca.html` não foi regenerado. Nenhum lançamento de app
aconteceu nesta fatia (os testes usam diretórios temporários próprios);
a guarda `scripts/isolamento-captura.mjs` não foi acionada por isso.

| Item da ordem | P2 da revisão | Commit | Teste nomeado |
|---|---|---|---|
| 1 | P2-1 fase 2 pulada na falha da fase 1 | `1d87f84` | `revisor_p2_fase2_remapeia_na_falha_da_fase1` |
| 2 | P2-3 teto em escalares vs UTF-16 | `1809d50` | `validar_pedido_conta_utf16_como_o_length_fiel` (+ asserção astral do teste vizinho corrigida) |
| 3 | P2-5 rename sem retry no Windows | `5558f05` | `renomear_com_retry_*` (3 testes) |
| 4 | P2-2 fusão sem normalize | `bc235f2` | `revisor_p2_fusao_normaliza_como_o_nucleo_fiel` |
| 5 | P2-7 Markdown só-espaços aceito | `aa0c2af` | `validar_pedido_recusa_markdown_so_com_espacos_como_o_trim_fiel` |

Oráculo fiel: `/tmp/summa-nativo-ref` (somente leitura), desk v1.5.3.
Provas executadas nele antes de mexer no porte:
`/tmp/prova-oraculo-p2.cjs` e `/tmp/prova-oraculo-normalize.cjs`
(saídas em `/tmp/prova-oraculo-p2.log` e
`/tmp/prova-oraculo-normalize.log`).

## Item 1 — fase 2 do restore roda mesmo com a fase 1 falha (`1d87f84`)

Fiel (`desk/src/study-data/restore-config.cjs`): a fase 1 fica num
`try` (linhas 34–47) que só coleta o aviso; o laço dos grupos decididos
(linhas 49–60) e a gravação da fusão (linhas 61–80) ficam fora dele, com
`config` inicial = `readConfig(configFile)` e rollback só quando
`restoredConfig` (linha 74). Prova no oráculo com `restoreExternal`
falhando e um grupo decidido: `restoreWarnings` =
`["Configurações pessoais preservadas: configurações da versão ausentes ou ilegíveis"]`,
`courses[0].path` remapeado para o destino e `claudePath` salvo
preservado (`/tmp/prova-oraculo-p2.log`).

Antes: porte devolvia `Err` no primeiro erro da fase 1
(`restauracao.rs` pré-fix) e o chamador registrava só o aviso; grupos
decididos não remapeavam e nada era gravado. Vermelho capturado ao
vivo: `revisor_p2_fase2_remapeia_na_falha_da_fase1 ... FAILED`
(assertiva do `path` destino; a config final permaneceu
`/velho/curso-c1`, exit 101, `/tmp/b11p2-item1-vermelho.log`).

Depois: `restaurar_config_externa`
([restauracao.rs:847](/Users/would/.t3/worktrees/Experimentos/t3-e683810b-380518c970c50eb4/summa-nativo/tauri/src-tauri/src/restauracao.rs:847))
vira duas fases explícitas retornando `ResultadoConfigExterna`
(`gravou` + `avisos`, [restauracao.rs:834](/Users/would/.t3/worktrees/Experimentos/t3-e683810b-380518c970c50eb4/summa-nativo/tauri/src-tauri/src/restauracao.rs:834)):
a fase 1 (cópia da config da versão, diário, executáveis salvos) falha
como aviso; a base da fase 2 passa a ser a config atual normalizada
(`readConfig` inicial fiel); o laço marca `mudou` por grupo aplicado e
a fusão só é tentada se `mudou` (fase 1 ok ou grupo aplicado) — sem
grupos e com a fase 1 falha, nada é gravado, como na fiel. O rollback
da fusão agora só roda se a fase 1 restaurou (`restoredConfig` fiel).
O chamador ([restauracao.rs:1596](/Users/would/.t3/worktrees/Experimentos/t3-e683810b-380518c970c50eb4/summa-nativo/tauri/src-tauri/src/restauracao.rs:1596))
estende os avisos e só empurra `config.json` em `written` quando a
fusão gravou. Verde: o teste nomeado + os 12 vizinhos `revisor_*`
(13 no total, incluindo as asserções de aviso único exato dos casos
sem-staging/simbólico, que seguem sem gravar sem grupos).

## Item 2 — teto de caracteres conta unidades UTF-16 (`1809d50`)

Fiel (`desk/material-pdf.cjs:193`): `markdown.length` (unidades UTF-16)
contra `maxDraftChars()`; bytes UTF-8 em `Buffer.byteLength` (linha 194).
Prova no oráculo: 262144 emojis têm `length` 524288 (recusa); 131072
emojis têm 262144 (teto exato, aceita).

Antes: porte contava escalares (`chars().count()`) e o teste astral
existente afirmava que 262144 emojis cabiam (bytes no teto). Vermelho:
os dois testes `validar_pedido_conta_*` FAILED, exit 101
(`/tmp/b11p2-item2-vermelho.log`).

Depois: `let caracteres = markdown.encode_utf16().count();`
([material_pdf.rs:95](/Users/would/.t3/worktrees/Experimentos/t3-e683810b-380518c970c50eb4/summa-nativo/tauri/src-tauri/src/material_pdf.rs:95)),
com a asserção astral vizinha corrigida para a expectativa fiel
(recusa com `524288 caracteres`) e o teste de fronteira nomeado
(131072 emojis ok; 131073 recusa com `262146 caracteres`). Verde: 3
testes `validar_pedido_*` ok.

## Item 3 — retry do rename no Windows na escrita atômica (`5558f05`)

Fiel (`desk/json-file.cjs:84-110`): `renameWithWindowsRetry` só no
`win32`, só para `EPERM`/`EACCES`/`EBUSY`, até 8 tentativas esperando
`50ms × tentativa`. Prova no oráculo com deps injetadas: `EBUSY` ×3
passa na 4ª tentativa com esperas `[50,100,150]`; `EPERM` sempre falha
exatamente 8 tentativas; `darwin` não repete (1 tentativa).

Antes: o helper de escrita atômica do porte
([config.rs](/Users/would/.t3/worktrees/Experimentos/t3-e683810b-380518c970c50eb4/summa-nativo/tauri/src-tauri/src/config.rs))
renomeava uma única vez; no Windows, antivírus o derrubava com perda
da gravação.

Depois: `renomear_com_retry`
([config.rs:80](/Users/would/.t3/worktrees/Experimentos/t3-e683810b-380518c970c50eb4/summa-nativo/tauri/src-tauri/src/config.rs:80))
e a costura `renomear_com_retry_costura` (linha 90, espelhando as deps
injetáveis da fiel) usados pelo `gravar_temporario` (linha 148) — o que
cobre os dois escritores de `estado.json`, que já passavam por esse
helper (`lib.rs` `casca_gravar_estado` e `janela.rs` `gravar_mini`), e
o `gravar_atomico` de `copia.rs:193`, que passou a reutilizar a mesma
costura em vez de renomear sozinho. Verde: os 3 testes
`renomear_com_retry_*` ok (repetição com esperas crescentes, desistência
na 8ª, sem repetição fora do Windows nem em erro permanente). O
vermelho foi reproduzido sobre o pai do commit (`E0425` — a costura não
existia; `/tmp/b11p2-item3-vermelho-replay.log`), porque a fila original
desta fatia foi encerrada antes de compilar no piso de disco (abaixo).
Ver DECISÃO D1.

## Item 4 — fusão do restore normaliza como o núcleo fiel (`bc235f2`)

Provado no oráculo antes de mexer: a fiel normaliza de fato —
`known=normalize(config)` em `restore-config.cjs:67`, com
`desk/config.cjs:192-213` (fatos do host) e as decisões de
`core/config.bend` (defaults, dedup, painéis por slot). Sondas com o
`normalize` real (id numérico/id ausente com basename, duplicados,
cor `#rrggbb`, flags não-booleanas, 1 ou 3 painéis) e a fusão ponta a
ponta com o snapshot patológico (`/tmp/prova-oraculo-normalize.cjs`):
o arquivo final tem curso único `{id:"7", path:<destino exato>}` sem o
extra sem par, `desk` default com `calculator:true`, `vaultPath:""`,
`piPath` fora e o extra do bruto preservado.

Antes: o porte fundia o JSON cru dos dois lados. Vermelho reproduzido
sobre o pai do commit (a fila original foi encerrada no piso de disco):
a config final guardava 3 cursos com `id:7` numérico, `extraCurso:true`
vivo nas duplicatas e `desk.calculator:"x"`
(`/tmp/b11p2-item4-vermelho-replay.log`, exit 101).

Depois: `normalizar_config_fiel`
([restauracao.rs:638](/Users/would/.t3/worktrees/Experimentos/t3-e683810b-380518c970c50eb4/summa-nativo/tauri/src-tauri/src/restauracao.rs:638))
espelha `stringFact` (truthy → `String(valor)`, falsy → ausente),
`boolFact`, os paths do topo sem trim (quirk do núcleo), cursos com
id derivado do basename do path, nome herdando o id cru, dedup por
id/path com o primeiro vencendo, cor válida `#rrggbb` normalizada,
ocultas filtradas, flags do `desk` defaultadas em `true`, painéis por
slot cortados em 2 com defaults do autor. A normalização entra nos
pontos de leitura fiéis — a salva (`readConfig` inicial) e a restaurada
pós-cópia, para o remapeio procurar o curso por id já coagido — e na
fusão (`fundir_config_restaurada`,
[restauracao.rs:657](/Users/would/.t3/worktrees/Experimentos/t3-e683810b-380518c970c50eb4/summa-nativo/tauri/src-tauri/src/restauracao.rs:657)),
onde o antigo comentário “sem normalize” foi retirado. Verde: o teste
nomeado ponta a ponta com o mesmo snapshot patológico da prova do
oráculo, mais os 11 vizinhos `revisor_*` sem regressão. Ver DECISÃO D2.

## Item 5 — Markdown só com espaços recusa como o trim fiel (`aa0c2af`)

Fiel (`desk/material-pdf.cjs:192`): `markdown.trim() === ''` recusa
antes dos tetos; o `trim` JS apara espaços Unicode e U+FEFF. Prova no
oráculo: `'   \n\t '.trim()` e `'\uFEFF'.trim()` são `""`.

Antes: `validar_pedido` só recusava a string verdadeiramente vazia
(`is_empty`), deixando passar `"   \n"` para a janela do PDF.
Vermelho capturado ao vivo: o teste nomeado FAILED na primeira
assertiva, exit 101 (`/tmp/b11p2-item5-vermelho.log`).

Depois: a recusa usa
`trim_matches(|c| c.is_whitespace() || c == '\u{FEFF}')`
([material_pdf.rs:87](/Users/would/.t3/worktrees/Experimentos/t3-e683810b-380518c970c50eb4/summa-nativo/tauri/src-tauri/src/material_pdf.rs:87)),
na mesma posição (antes dos tetos). O teste nomeado cobre só-espaços,
só-BOM, só-NBSP (recusa) e espaços-com-conteúdo (passa). Verde: 4
testes `validar_pedido_*` ok. Mensagem de erro mantida (DECISÃO D4).

## DECISÕES

- **D1 (item 3, mapeamento Windows).** Os códigos do Node
  (`EPERM`/`EACCES`/`EBUSY`) são classificados no Rust por
  `ErrorKind::PermissionDenied` ou os códigos brutos 5
  (`ERROR_ACCESS_DENIED`), 32 (`ERROR_SHARING_VIOLATION`) e 33
  (`ERROR_LOCK_VIOLATION`)
  ([config.rs:73](/Users/would/.t3/worktrees/Experimentos/t3-e683810b-380518c970c50eb4/summa-nativo/tauri/src-tauri/src/config.rs:73)).
  Não houve execução em Windows nesta fatia: a costura espelha as deps
  injetáveis da fiel e está coberta por testes com fakes em macOS;
  a validação real em Windows fica para CI/máquina Windows. O
  `gravar_atomico` de `copia.rs` foi incluído por reutilizar a mesma
  costura (mesma classe do P2); os renames do caminho de restauração
  (`copiar_via_temporario`, escrita 0600 da fusão) permanecem sem retry
  porque a fiel também renomeia sem retry nesse caminho
  (`restore-config.cjs:72`, `renameSync` direto).
- **D2 (item 4, aproximações do normalize).** O `String.trim` do núcleo
  Bend é aproximado pelo `trim` do Rust (propriedade `White_Space`);
  a coerção número→texto de ids/paths usa a exibição do `serde_json`
  (inteiros e decimais comuns; a formatação exponencial do JS para
  magnitudes ≥ 1e21 não é espelhada); o basename segue o sabor do SO de
  compilação (`cfg!(windows)`); o `console.warn` de cor inválida da
  fiel não é emitido (sem efeito no arquivo); a ordem das chaves no
  JSON gravado não é significativa. Nada disso muda o arquivo nos
  casos provados nas sondas.
- **D3 (item 1, símbolo e diário).** A recusa precoce de `config.json`
  simbólico na fase 1 do porte continua mais estrita que a fiel (que
  copiaria na fase 1 e recusaria na fusão com rollback); sem grupos
  decididos o comportamento observável é o mesmo de antes (aviso
  único, arquivo intacto), e com grupos o porte emite o aviso da
  fase 1 mais o da fusão. É a divergência já aceita na revisão
  (P2-1: “porte mais estrito, sem regressão”), preservada. O registro
  no diário antes da cópia é maquinário de rollback do porte sem
  contrapartida na fiel; falha da fase 1 depois dele cai no fallback
  da fase 2 como as demais.
- **D4 (itens 2 e 5, textos).** As mensagens de `validar_pedido`
  seguem paráfrases pt-BR do porte (não as frases do locale fiel);
  apenas os valores comparados (unidades UTF-16, trim) passaram a ser
  os da fiel. Texto é o P2-9 sistêmico da revisão, fora desta fatia.
- **D5 (`restauracao.rs` não dividido).** O arquivo foi a 2106 linhas
  nesta fatia e, por ordem expressa, não foi dividido aqui; fica a
  nota para o orquestrador (P2-6 da revisão: extrair módulos).

Fora do escopo desta fatia (P2s da revisão não atribuídos a ela):
guarda de caminho relativo na fronteira (P2-4, pergunta em aberto,
bloqueante para o orquestrador), divisão de `restauracao.rs` (P2-6,
D5 acima), `medir` (P2-8), `ensureDataDir` (P2-9), textos pt-BR
(sistêmico), menu de contexto (P2-10),
defaults da config da casca (P2-11), `apagaTmp` parcial (P2-12),
`piPath` da config da casca (P2-13) e a limpeza do comando `testar`
(P2-14).

## Suites e disco

Comandos rodados na árvore da fatia (saídas em arquivo, pesados via
`summa-nativo/comum/pesado.sh` a partir de `src-tauri`, com
`CARGO_TARGET_DIR` no symlink compartilhado; `node_modules` por
symlink para worktree irmã com o mesmo lock, removido ao fim):

- `npm test` (`node --test tests/*.test.mjs`): exit 0 —
  `tests 569 / pass 569 / fail 0` (`/tmp/b11p2-npm-test.log`).
- `npm run verify:fidelidade`: exit 0 —
  `ok — 673 arquivos conferem com desk/src v1.5.3`
  (`/tmp/b11p2-verify.log`).
- `cargo test --lib` (via pesado): exit 0 —
  `196 passed; 0 failed; 1 ignored` (`/tmp/b11p2-cargo-full.log`).

Disco: `df -k /` oscilou durante a fatia por builds release de outras
threads em paralelo e chegou a 25.670.220 KiB livres (abaixo do piso de
26.214.400 KiB); as filas pesadas desta fatia foram encerradas então
(os dois vermelhos combinados dos itens 3/4 foram reproduzidos depois
sobre os pais dos commits, acima). Esta fatia não gravou `target` local
nem `node_modules` próprio (alvo externo + symlink). Ao fim:
26.679.788 KiB livres, trava pesada livre, árvore limpa após este
commit de docs.

