# Revisão B.11 fatia 10 — decisões nº 27 e nº 28 (somente leitura)

Diff revisado: `9d0738f..3d0ee24` (merge `3d0ee24`, HEAD inclui `73d7512` posterior
só de bookkeeping). Fiel lido em `/tmp/summa-nativo-ref/desk/**` (nada editado lá).
Método: leitura estática do diff e dos dois lados; `node --check` nos `.mjs`
alterados (todos OK). Nenhum build, `npm ci` ou `npm test` rodado (instrução).

## Vereditos

- **Nº 27 — NÃO CONFERE integralmente.** O núcleo confere: stat somente
  leitura, extensão `.xopp` + arquivo regular, erro vira `null`, fatos
  async com mtime real e tentativa contada pelo tracker. A admissão ao
  conjunto autorizado diverge (achados B1, B3, B4 abaixo): a semente do
  estudo restaurado é código morto e a autorização real depende de
  igualdade com o DOM, sem realpath, sem `exists`, sem limpeza.
- **Nº 28 — NÃO CONFERE integralmente.** Os dois espelhos nomeados
  conferem (fases, texto, não-envio, destravamento). Um terceiro
  caminho de envio ao tutor lateral — o resultado do cartão — não
  passa pela recusa (achado B2).

Renderer fiel intocado: **conferido** —
`git diff 9d0738f..3d0ee24 --stat -- summa-nativo/tauri/casca-real/src/`
vazio. `casca.html`: símbolos novos da fatia presentes nos dois lados
(`xoppAutorizados` 5×5, `autorizarXoppEscolhido` 3×3, `passividade2`
6×6 em `shim-boot.mjs` × `casca.html`; `rodadaTravada`/`examNoHints`
só no html porque nascem em `estudo-shim.mjs` embutido) — ver "Não
conferido" para a regeneração byte a byte.

## Conferido, igual (porte × fiel)

Nº 27:

- Comando só-leitura: `src-tauri/src/janela.rs:44-62` só chama
  `std::fs::metadata(...).modified()`; nenhum caminho de escrita,
  rename ou chmod no diff. Fiel: `desk/passivity-host.cjs:10`
  (`fs.statSync`). Registro em `lib.rs` (diff, +1 linha
  `janela::casca_xopp_mtime`).
- Extensão + arquivo regular + falha `null`, mesma ordem de decisão:
  porte `janela.rs:46-56` (vazio/extensão → `None`; `!is_file` →
  `None`; `metadata`/`modified` com `ok()?`) × fiel
  `passivity-host.cjs:9-10` (`!file || !allowed.has(file) ||
  extname !== '.xopp'` → `null`; try/catch → `info.isFile() ?
  info.mtimeMs : null`). Maiúscula vale dos dois lados
  (``eq_ignore_ascii_case("xopp")`` × `toLowerCase() !== '.xopp'`).
- Gate antes do stat no caminho de produção: fora do conjunto,
  `mtimeXopp` devolve `null` sem invoke (`shim-boot.mjs:456-465`) ×
  fiel nunca statt fora do conjunto (`passivity-host.cjs:9`).
  Erro de IO/viagem vira `null` sem quebrar: catch no shim-boot
  (`:459-464`) + `Option` no Rust; `passividade-shim.mjs` normaliza
  não-finito para `null` (diff `passividade-shim.mjs:108-121`).
- Chamada com o xopp do estudo: porte via `estado().xopp` vindo de
  `estudoDoDom()` (`shim-boot.mjs:440-448,425-436`) × fiel
  `passivity-host.cjs:20-23` (`live.state.study`, guardas
  curso/aviso/contexto/título equivalentes nas linhas citadas).

Nº 28:

- Estados que travam: porte `estudo-shim.mjs:1560-1563`
  (`recusaMensagem({$: 'Rodada.<phase>'})` sobre o núcleo gerado
  `rodadasemdicas`, `nucleos-casca.mjs:16,44`) × fiel
  `desk/no-hints-host.cjs:25,53-56` (`attempt` + `core.recusaMensagem`);
  núcleo decide `Tentando=true`, `Entregue=false`, `Abandonada=false`
  (`core/rodadasemdicas.bend:23-27`, gerado
  `desk/src/generated/rodadasemdicas.core.js:180-189`) — idêntico.
  Sem registro destrava dos dois lados (porte `!!registro &&`;
  fiel `!!record && …`).
- Exposição: porte `main.cjs` equivalente `shim-boot.mjs:503`
  (lateral) e `:1573` (tutor), lendo `obterEstudoB7().recusaRodada()`
  × fiel `desk/main.cjs:146` (`roundsLocked: () => rounds.locked()`),
  consumido em `desk/src/boot-host.mts:250` (`roundRefusal`) e
  `desk/tutor-prompt-host.cjs:42,66` (`roundLocked`).
- Não-envio nos dois espelhos: lateral devolve
  `{sent:false, retryable:false, error}` antes de `enviarInterno`
  (`sidechat-shim.mjs:796-801`) × fiel `sidechat-manager.cjs:530-533`;
  tutor lança antes de `garantirTutor` (`apoio-shim.mjs:412-419`,
  fiação `shim-boot.mjs:1573`) × fiel lança em
  `tutor-prompt-host.cjs:64-66`, antes de montar/entregar. Forma do
  retorno do lateral e do throw do principal iguais.
- Texto: porte pt `Sem dicas até você entregar`
  (`estudo-shim.mjs` `MSG.examNoHints`, diff) e en
  `No hints until you submit` (`shim-boot.mjs:839-841` via
  `textoSemDicas`) × fiel `desk/src/locales/pt-BR.json:3` e
  `en.json:3` (`exam.round.noHints`) — byte a byte iguais.
- Destravar ao sair/entregar: porte abandon grava
  `{phase:'Abandonada'}` só de `Tentando` (`estudo-shim.mjs:1665-1666`)
  × fiel `no-hints-host.cjs:86-87`; submit → `Entregue`
  (`no-hints-host.cjs:88-92`, porte `estudo-shim.mjs:1671-1675` usa o
  mesmo núcleo `entregar`/`gabaritoPermitido`).

## Achados — divergência de comportamento

### B1. Nº 27: a semente do restaurado é código morto; quem autoriza é o DOM

- Porte: `shim-boot.mjs:411-414` lê `estadoEmMemoria.study.xopp` no
  carregamento do módulo, mas nesse instante
  `estadoEmMemoria = estadoSintetico()` (`shim-boot.mjs:298`) com
  `study: {}` (`:211`) — o conjunto nasce sempre vazio. O estado
  salvo só entra depois, em `init` (`:1356`). Nada re-semeia após a
  carga. O caminho restaurado só entra no conjunto por
  `autorizarXoppEscolhido` (`:417-422`), isto é, quando o chamador
  passa um caminho **igual** ao `dataset.path` corrente de
  `#pick-xopp` — depois que o renderer pintou o campo (no fiel,
  `desk/src/state.mjs:268` `applyStudy`). Antes do paint, ou com o
  campo limpo, `mtimeXopp`/`xoppPermitido` devolvem `null`/`false`
  para o caderno restaurado legítimo.
- Fiel: `desk/study.cjs:16-22` (`authorizeRestoredStudy`) chamado na
  restauração em `desk/course-state-host.cjs:234`
  (`allowedXopp.clear(); live.state.study = authorizeRestoredStudy(…)`)
  — autoriza na carga, sem depender do DOM.
- Efeito: caminho feliz (após o paint, caso da sonda
  `passividade2`) igual; pré-paint ou campo divergindo, mtime
  indevido `null` (sequência de passividade não zera pela tentativa
  no caderno) e `xoppPermitido` falso. A alegação do
  `RESULTADO-B11-FATIA10.md` (§2, "`shim-boot.mjs:411` — nasce do
  `estado.study.xopp` restaurado") não se sustenta na ordem de
  carga real.

### B2. Nº 28: resultado de cartão no lateral envia com a rodada travada

- Porte: `sidechat-shim.mjs:980-981` — `enviarTextoCartao` chama
  `enviarInterno` direto, sem consultar `deps.recusaRodada`; a
  recusa só existe no embrulho `sidechatPrompt` (`:796-801`).
- Fiel: o `sendText` do cartão delega ao próprio prompt,
  `desk/sidechat-manager.cjs:97` (`sendText: (text) =>
  manager.prompt({id, text})`), que recusa na entrada (`:530-533`);
  no principal, a segunda checagem em `deliver()` cobre o
  `sendText` de cartão em `desk/tutor-prompt-host.cjs:158-164`.
- Efeito: com `Tentando`, um resultado de cartão entregue ao chat
  lateral **é enviado ao provedor** no porte; no fiel é recusado
  sem envio. É vazamento pelo caminho que a decisão nº 28 existe
  para fechar (o resultado pode conter a resposta/gabarito).

### B3. Nº 27: admissão ao conjunto sem realpath, exists, trim ou extensão

- Porte: `shim-boot.mjs:411-422` adiciona a string crua como veio
  (`estadoEmMemoria.study.xopp` e igualdade com o dataset); nenhuma
  das duas entradas exige arquivo existente, extensão `.xopp` ou
  forma canônica.
- Fiel: `desk/xopp-authorization.cjs:30-41` guarda **cru e
  canônico** (`realpathSync.native`) e não guarda nada se o
  realpath falhar; a restauração passa por
  `desk/study.cjs:9-22` (`cleanStudy`: trim, título a 240, extensão
  `.xopp` case-insensitive via núcleo `study`, `fs.existsSync`).
  O diálogo fiel autoriza pela mesma função
  (`desk/src/boot-ipc-host.mts:116-123`, `authorizeXopp(deps.allowedXopp, file)`);
  no porte o `pickXopp` (`config-metodos.mjs:419-422`) não autoriza
  nada — só devolve o caminho e a autorização nasce depois, via DOM.
- Efeito: (a) divergência cru/canônico — os consumidores fiéis que
  comparam realpath (`ler_caderno`, citado em
  `xopp-authorization.cjs:13-18`) não têm equivalente no conjunto
  do porte, que só guarda a forma crua; (b) um caminho inexistente
  ou sem `.xopp` presente no dataset entra no conjunto: para o
  mtime o Rust ainda devolve `null`, mas `xoppPermitido`
  (`shim-boot.mjs:492-495`) libera esse caminho para o lateral.

### B4. Nº 27: conjunto incompleto e nunca limpo (fontes fiéis extras ausentes)

- Porte: conjunto alimentado só por restauração (quebrada, B1) e
  igualdade com o DOM; **nunca** limpo em troca de curso/sessão
  (nenhum `xoppAutorizados.clear()` no shim-boot).
- Fiel alimenta o mesmo `allowedXopp` também por: páginas vindas do
  Ambitus (`desk/ambitus-bridge-wiring.cjs:75-79,105-111`), cadernos
  de fila/bandeja guardada
  (`desk/course-state-host.cjs:217-223`), resume
  (`desk/course-state-host.cjs:169-183`) — e limpa em
  `desk/course-state-host.cjs:234`,
  `desk/free-promotion-host.cjs:166`,
  `desk/session-library-host.cjs:79,87,113`.
- Efeito: para o mtime (só `study.xopp` conta) o impacto é
  estreito — um `study.xopp` que só foi autorizado por resume/
  bandeja/Ambitus devolve `null` indevido; para o `xoppPermitido`
  do lateral (mesmo conjunto no porte) é direto. No sentido
  inverso, caminho removido do estudo continua autorizado até o
  fim da sessão no porte (no fiel, `clear()` + restauração o tira).

## Achados — cosmético

### C1. Nº 27: Rust apara o caminho; o fiel não

Porte `janela.rs:45` (`caminho.trim()`) aceita `'a.xopp '` com
espaço final; fiel `passivity-host.cjs:9` compara
`path.extname(file)` sem trim e devolve `null`. No fiel o trim
acontece antes, na restauração (`study.cjs:11` + núcleo
`String_trim`); no porte o save/restauração não trimam (ver O3),
então o trim do Rust é compensação observável só para estado salvo
pelo próprio porte com espaços.

### C2. Nº 27: `fatosPassividade` do porte propaga throw da dependência

`passividade-shim.mjs` (diff, `fatosPassividade` async) aguarda
`deps.mtimeXopp` sem try/catch; o fiel captura dentro de
`notebookMtime` (`passivity-host.cjs:10`). Em produção a dependência
nunca lança (catch em `shim-boot.mjs:459-464`), então é só forma —
mas um fake futuro que lance derruba o prompt em vez de seguir com
`mtime: null` como o fiel.

### C3. Nº 28: precedência tutor-desligado/resolve antes da recusa

Nos dois espelhos o porte consulta a recusa **depois** do atalho de
tutor desligado (`apoio-shim.mjs:412`, `sidechat-shim.mjs:797`) e,
no lateral, depois de `await resolverEntrada(input)` (`:798`, que
carrega a loja e pode recuperar/ativar entrada, `:406-427`). O fiel
recusa sem essas precedências: `roundLocked()` é a primeira decisão
do `pi-prompt` (`tutor-prompt-host.cjs:64-66`, logo após os asserts
de navegação) e no lateral a recusa vem após um `resolve` síncrono
de leitura (`sidechat-manager.cjs:530-533`), antes de warming,
transmitting e incerteza. Efeito: com tutor desligado ou entrada
inválida, o porte devolve stub/erro de resolução onde o fiel
devolve a recusa; e a janela do `await` permite a rodada travar/
destravar entre a resolução e a checagem (fiel checa síncrono).

## Achados — só observação

### O1. Nº 27: o comando Rust não tem portão; a autorização mora só no shim

`janela.rs:67-69` stat qualquer `.xopp` regular que o renderer
nomear — inclusive fora do conjunto (a própria sonda `passividade2`
invoca direto, `shim-boot.mjs:1958,1962`). No fiel não existe IPC de
mtime: `notebookMtime` é função do processo main e o conjunto é
checagem inseparável do stat (`passivity-host.cjs:8-11`). Dentro do
modelo de confiança do porte (renderer é código próprio) o efeito
prático é nulo, mas a frase "fora do conjunto nunca é stat-ado"
só vale para o caminho `mtimeXopp`, não para o comando exposto.

### O2. Nº 28: escopo da rodada herdado da B.7 difere do fiel (pré-existente)

Porte: mapa único `exam-rounds.json` com chave
`sha1Hex(JSON.stringify([curso.id, sessionId])).slice(0,16)`
(`estudo-shim.mjs:1532-1536`, leitura `:1545-1548` com fallback
`mapa['']` legado). Fiel: arquivo por escopo `exam-rounds/<sha256(
[course.id, basename(sessionPath)]).json>`
(`no-hints-host.cjs:22-23`). Não introduzido por esta fatia
(`rodadaTravada` apenas consome `lerRodada`), e o porte é
curso/sessão únicos sintéticos; mas dados fiéis migrados não
casariam as chaves, e o fallback `''` pode travar por registro de
outro escopo legado.

### O3. Nº 27: save do porte não limpa nem zera `study` (pré-existente, interage com B1/B3)

Fiel: `desk/desk-state-host.cjs:36-37` — `cleanStudy` + zera
`study.xopp` não autorizado antes de persistir. Porte:
`shim-boot.mjs:1484-1508` mescla o estado como veio e grava. Um
caminho não autorizado persiste no `desk.json` do porte e volta
como "restaurado" (autorizado via DOM, B1), onde o fiel o teria
zerado no save.

### O4. Nº 28: segunda checagem do `deliver()` fiel sem espelho

`desk/tutor-prompt-host.cjs:164` devolve
`{sent:false, retryable:true, error}` (sem throw) para o
`sendText` de cartão do principal. O porte não tem `sendText` no
principal (resultado de cartão vai pelo `prompt`, que lança como o
`pi-prompt` `:66`). Comportamento de não-envio igual; a forma do
sinal para a fila de reenvio difere. Observado, não exercitado.

## Testes novos — comportamento × existência

Arquivo `tests/casca-b11-fatia10.test.mjs` (4 testes JS) + 2 Rust em
`janela.rs` (diff). Assertam comportamento nos pontos abaixo, com
lacunas nomeadas:

- `fatia 10 nº 27: fatos levam o mtime do stat e null quando ausente`
  (`:26-41`): asserta **valores** (`{mtime:1700000000000,limit:4}` e
  `null`) sobre fake — confere. Fraqueza: o fake
  `mtimeXopp: async () => mtimeAtual` **ignora o argumento**; o
  teste não vê o portão de autorização nem a montagem
  `shim-boot.mjs:456-465` (módulo não importável no teste), que é
  metade da decisão nº 27.
- `fatia 10 nº 27: mudança de mtime zera a sequência no tracker do
  renderer` (`:43-97`): asserta aviso aparece/some e reaparece após
  4 viradas — comportamento real do tracker do renderer contra
  fatos do shim com fake. Não exercita Rust nem o gate.
- `fatia 10 nº 28: rodada Tentando trava e recusa com o texto
  visível` (`:129-142`): matriz Tentando/Entregue/Abandonada/sem
  registro com `rodadaTravada`/`recusaRodada` e texto exatos —
  confere. **Costura tautológica**: a semente (`:121-124`) monta a
  chave com o mesmo `sha1Hex(...).slice(0,16)` da produção
  (`estudo-shim.mjs:1532-1536`); se a fórmula de escopo estiver
  errada contra o fiel (O2), o teste passa igual. Não captura a
  fórmula fiel (sha256/basename).
- `fatia 10 nº 28: travado recusa o prompt do lateral; destravado
  passa` (`:192-207`): asserta retorno profundo
  `{sent:false,retryable:false,error}` **e não-envio** (nenhum
  `/prompt` no fake HTTP) dos dois lados — confere forte. Lacuna:
  recusa injetada constante; não testa a fiação
  `obterEstudoB7().recusaRodada()` nem o caminho do cartão (B2
  passaria despercebido — `enviarTextoCartao` não é chamado).
- `fatia 10 nº 28: prompt principal recusa travado e passa
  destravado` (`:209-248`): asserta rejeição com a mensagem exata,
  `garantirTutor` **não** chamado travado e chamado destravado —
  confere. Mesma lacuna de fiação; ramo EN de `textoSemDicas` não
  coberto em nenhum teste.
- Rust `mtime_de_xopp_presente_e_somente_leitura` (diff
  `janela.rs`): asserta `mtime > 0`, conteúdo intacto e mtime
  estável após releitura, `.XOPP` maiúsculo aceito — confere o
  somente-leitura. Fraquezas: só `> 0` (sem janela em torno de
  `now`); diretório temporário por `process::id` sobrevive a
  reruns interrompidos.
- Rust `mtime_ausente_ou_errado_devolve_none`: ausente, `.pdf`,
  vazio/espaços devolvem `None` — confere. **Assert fraco por
  nome**: o caso `assert_eq!(mtime_de_arquivo(&dir…), None)` cai
  no portão de **extensão** (diretório de teste não termina em
  `.xopp`), nunca no ramo `!meta.is_file()` (`janela.rs:54-56`);
  nenhum caso cria um **diretório `.xopp`** (ou symlink/fifo) para
  exercitar esse ramo.
- Sem cobertura: gate `autorizarXoppEscolhido`/conjunto (B1/B3 —
  nenhum teste importa `shim-boot.mjs`), `enviarTextoCartao`
  travado (B2), ramo EN, modos novos de `lado_prova_de`
  (`passividade2`/`rodada`, sem assert no diff).
- `tests/casca-b11-fatia5.test.mjs` (diff, 3 linhas): só troca para
  `await` coerente com `fatosPassividade` async — conferido, sem
  perda de asserts.

## O que NÃO consegui conferir

- Execução: `npm test`, `cargo test` e as capturas da prova não
  foram rodados (instrução desta revisão: disco curto, revisão
  estática). Só `node --check` nos 6 `.mjs` alterados — sintaxe OK,
  nada sobre comportamento em runtime. Os PNGs do diff foram
  contados no `--stat`, não abertos.
- `casca.html`: conferência por grep de símbolos e leitura do diff
  (hash CSP recalculado coerente com o script novo). A
  regeneração byte a byte pelo gerador não foi rodada.
- Rust não compilado: `eq_ignore_ascii_case` em `OsStr`, precisão
  de `as_secs_f64()*1000` vs `mtimeMs` fracionário do fiel e o caso
  pré-época foram lidos, não executados. O tracker compara
  `!==`, então precisão sub-ms não deve mudar o desfecho — não
  verificado em corrida.
- Ramo inglês em runtime (`textoSemDicas`, `shim-boot.mjs:839-841`):
  conferido no código e contra os locales; não exercitado.
- Ordem real de boot (paint do `#pick-xopp` vs primeiro prompt) que
  decide se B1 morde na prática: inferida de `state.mjs:268`
  (renderer fiel intocado) × ausência de re-semeadura no porte;
  não observada em janela.
