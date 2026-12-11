# RESULTADO B.11 — fatia 13

Branch `t3/summa-nativo-b11-fatia13` (worktree da fatia). Escopo do
briefing do orquestrador: achados B1/B3/B4 da revisão somente-leitura
do sidechat, ESTADO-CRU (DECISÃO nº 2 do Duet), `pdfSplit` de produção,
janela solta fiel, foto da rodada livre rolada até a resposta e
`provar-tauri-b11f8.mjs detach` em fluxo real nos dois temas. B2 não
foi refeito: já estava entregue pela fatia 18 (ver item 4).

Commits desta fatia (sem `Co-Authored-By`, por instrução explícita do
briefing): `9dd20f4` (Rust: canonicalização `.xopp` + geometria da
solta), `6de639f` (JS: autorização `.xopp`, clears, estado
normalizado, `pdfSplit` 0.5, casca.html regenerado), `29dafdd` (foto da
rodada livre), `1552a15` + `15b0b07` (tamanho externo da solta; o
primeiro usa `.outer_size`, que não existe na Tauri 2, e é substituído
pelo segundo), `8fd12d6` (provas GUI). Nenhum arquivo de
`casca-real/src/` foi tocado — `verify:fidelidade` segue 673 ok.

## Item 1 — B1: autorizar no restore do curso

O conjunto de autorizados nasce vazio e só ganha caminhos por restore,
diálogo, bandeja ou abertura; a semente morta (`xoppAutorizados` prévio
+ igualdade de DOM com o nó do estudo) foi removida do
`casca-real/shim-boot.mjs`. Novo módulo `casca-real/xopp-shim.mjs`:
`extensaoXoppOk` (:32), `adicionarAutorizado` (:45),
`caminhosDeCadernosPendentes` (:66) e `criarConjuntoXopp` (:82), com
`limparEstudo` espelhando o `cleanStudy` fiel (título aparado e cortado
em 240; `xopp` só entra com extensão `.xopp` e arquivo existente via
canônico). Fiação no `shim-boot.mjs`: conjunto criado em :430;
`dadosLegadosB1` (:713), `deskReal.init` (:1875) e o wrapper de
`newSession`/`openSession` (:2214) chamam
`limparEAutorizarRestaurado`; depois da leitura dos pendentes,
`autorizarPendentes` (:1889) reautoriza a bandeja guardada;
`metodosConfig` expõe `restaurarEstudoXopp` (:767). No
`casca-real/config-metodos.mjs`, `construirDadosIniciais` chama o
restore (:162-163) antes do ramo legado, e `pickXopp` aguarda
`aoEscolherXopp` (:436) antes de devolver o caminho. Os tipos novos
estão no JSDoc de `casca-real/config-shim.mjs:31-32`. Os três restore
são idempotentes (limpar + autorizar o mesmo estudo): o init é a
entrada fiel; o do `construirDadosIniciais` cobre o boot pelos métodos
de config; o legado cobre o modo de dados antigos.

## Item 2 — B3: admissão do `.xopp` decidida no JS

A decisão (extensão/existência) é do JS, de forma síncrona onde o
consumidor é síncrono: `conjuntoXopp.tem` alimenta o `mtimeXopp` e o
`xoppPermitido` do sidechat no `shim-boot.mjs`, e o laço de cadernos da
mesa itera `conjuntoXopp.autorizados()`. O Rust só canonicaliza:
`canonico_de_xopp` em `src-tauri/src/janela.rs:80` (aparar, extensão
`.xopp` sem distinguir caixa, `fs::canonicalize`, `is_file`) exposto
pelo comando `casca_xopp_canonico` (:99), registrado no handler do
`lib.rs`. A existência é conferida no `cleanStudy` do shim
(`limparEstudo`) e no cerco do save, ambos assíncronos por natureza
(chamam o canônico). Teste Rust
`canonico_de_xopp_exige_arquivo_xopp_existente` (`janela.rs:538`):
presente, ausente, `.pdf`, diretório `.xopp`, vazio e symlink
(unix). Testes JS em `tests/casca-b11-fatia13.test.mjs` (fake nomeado
`CanonicoXoppFalso`): extensão, transcrição cru+canônico, negação do
canônico não chamando com extensão errada, restore, `limparEstudo`,
bandeja pendente e o cerco do save.

## Item 3 — B4: os cinco sítios de clear fiéis

Os clears do estudo acontecem nos cinco sítios do plano §B4:
`limparEAutorizarRestaurado` no legado (:713), no init (:1875), no
`construirDadosIniciais` (:162-163 via dep), no wrapper de sessão
(:2214) e o cerco `cercearNaoAutorizado` no save (:2015), que reroda
`cleanStudy` e zera o `xopp` fora do conjunto — o equivalente fiel do
`cleanStudy` que o save do renderer já espera. `resume` e Ambitus
ficam fora de escopo, declarados: o porte não tem esses hosts, e
nenhuma ponte foi inventada; quando existirem, ligam no mesmo
`limparEAutorizarRestaurado`.

## Item 4 — B2: já entregue pela fatia 18 (não refeito)

Verificado presente e intacto: o gate `recusaRodada` em
`casca-real/sidechat-shim.mjs:799` (caminho do prompt) e `:982`
(`enviarTextoCartao`), com a regressão em `tests/tear-rodada.test.mjs`
da fatia 18. Nenhuma linha do sidechat-shim mudou nesta fatia.

## Item 5 — ESTADO-CRU: normalização fiel no save/load do shim

Novo módulo `casca-real/estado-shim.mjs` com a semântica do
`state.core` fiel, restrita aos seis campos de layout do oráculo
(`draft`, `theme`, `referenceVisible`, `chatWidth`, `calcHeight`,
`pdfSplit`); o resto do estado persiste cru por desenho do snapshot
B.1. `normalizarLayoutAoGravar` (:70) aplica no save exatamente as
fórmulas do `oldSave` fiel (clamps, coerção `Number(...) || default`,
whitelist de tema `auto/light/dark`, teto de 100000 no draft,
`splitCanonico` do `pdfSplit` com remapeamento `Math.fround` dos
extremos 0.2/0.8); campo omitido do recebido mantém o corrente
normalizado, e presente-`undefined` segue a fórmula fiel (ex.:
`referenceVisible` undefined vira `false`, como na sonda da fatia 18),
resolvendo as duas leituras da regra sem contradição.
`normalizarLayoutCarregado` (:46) aplica no load a semântica do
`deskLayout`/CANONICAL (mesmos clamps e coerções, defaults 390/220/
0.5/`true`/`auto`, draft string cortado em 100000). O load é chamado
nos dados iniciais (:275), em `carregarConfig` e no init (:1874); o
save, no `deskReal.save` (:2014), antes de gravar. O Rust
`casca_gravar_estado` não mudou (só valida JSON ≤ 1 MB), como mandado.

A regressão é o diferencial tear da fatia 18 virado teste:
`tests/tear-estado.test.mjs` transcreve `oldSave`/`oldLoad` do oráculo
fiel e prova **0 divergências** — save contra `oldSave` em 6 campos ×
pool imundo (~34 valores: NaN, Infinity, strings numéricas, fora de
faixa, objetos), os casos mínimos pinados da sonda da fatia 18,
omitido-vs-undefined, a tabela CANONICAL no load e o load dentro do
domínio contra `oldLoad`, mais duas propriedades PBT do tear. O item
ESTADO-CRU da `PARIDADE.md` foi fechado com essa prova (contagem
recalculada: 47 `[x]`, 17 `[~]`, 0 `[ ]`).

Honestidade de escopo: o `oldLoad` fiel vaza valores crus fora do
domínio por desenho (a autoridade final é o core, via
`deskLayout`/CANONICAL — é essa a semântica que o load do porte
espelha); a igualdade estrita contra `oldLoad` é provada dentro do
domínio, e fora dele vale a tabela CANONICAL, caso a caso no teste.

## Item 6 — `pdfSplit` de produção 50 → 0.5

A semente sintética do `shim-boot.mjs` agora declara `pdfSplit: 0.5`
(:222), o default fiel com clamp [0.2, 0.8]; o `casca.html` foi
regenerado (`node scripts/gerar-shim-casca.mjs`) e commitado no
`6de639f`. Prova de boot virgem (sem `estado.json` prévio, ambiente
limpo adaptado do `provar-tauri-b11f8`): o boot registrou
`desk.bootPdfSplit "0.5"` e o `estado.json` gravado traz
`pdfSplit:0.5` — antes, o save normalizado já teria corrigido o seed
50 para o clamp 0.8, divergindo do fiel.

## Item 7 — janela solta fiel (`dockRight` + constrain/resgate)

`src-tauri/src/geometria.rs`: `LateralColocada` (:178),
`encostar_direita` (:194, `min(400, largura)`, encostada na direita,
altura = área útil ou 800) e `resolver_lateral` (:242), que espelha
`dockRight` + `constrainWindowBounds` fiéis: bounds salvos visíveis
são aproveitados com clamp (mínimo 240, ≥120 px de barra de título e
de borda visíveis, via `limitar_numero`, espelho do `clampNumber`
JS); fora da tela, resgata para o `dockRight` do monitor primário (ou
do monitor corrente, nos dois monitores conhecidos). Em
`src-tauri/src/janela.rs`, a criação da `mesa-sidechat` ficou
localizada: monta as `AreaUtil` de `available_monitors`, resolve a
lateral, cria com `inner_size` + `min_inner_size(240,240)` e posição,
e corrige o frame medindo o delta da barra de título com
`outer_size()`/`scale_factor()` (28 px na máquina de referência):
a Tauri 2 não tem construtor `outer_size` (o E0599 do `1552a15`
provou), então o conteúdo é encolhido pelo delta medido — robusto a
qualquer altura de barra. O resultado medido em fluxo real:
**400×803** (frame), nos dois temas (item 9). A mudança em
`janela.rs` é mínima e localizada (import, o comando canônico, o
corpo da solta, um teste) para o merge com a geometria da janela
principal ser união limpa. Testes Rust `testes_lateral_solta`
(4 casos): dock 1440×803 → x1040; salvo fora da tela → dock no
primário; salvo visível com clamp, incluindo toque de borda =
sobreposição zero → dock; sem monitores → 400×800.

## Item 8 — foto fiel da rodada livre rolada até a resposta

Em `scripts/capturar-153-b11f10.mjs`, bloco inserido antes da captura
da rodada livre: rola o último `.message` ao centro
(`cdp.avaliar`, classes reais do renderer fiel — `.summa-msg` não
existe na 1.5.3) e loga o diagnóstico `resposta em quadro` como
critério. Saída real nos dois temas:
`resposta em quadro: {"emQuadro":true,...}` e as fotos
`capturas-prova-b11f10/153-b11f10-rodada-livre-{claro,escuro}.png`
mostram a resposta do tutor em quadro, com pasta sintética. A fonte
isolada da 1.5.3 para este script foi preparada por ditto de
`/tmp/summa-nativo-ref/desk` + `npm ci` + install do Electron (cópia
temporária de captura, apagada na limpeza final).

## Item 9 — `provar-tauri-b11f8.mjs detach` em fluxo real, dois temas

O bundle release foi construído pela trava (`npm run tauri -- build
--bundles app`, `CARGO_TARGET_DIR` no cache compartilhado) e o
`node scripts/provar-tauri-b11f8.mjs detach claro|escuro` rodou de
verdade: escuro logou `foto-solta: ... (wid 58267, 400x803)`,
`sonda liquidou: sim`; a foto clara mede 800×1606 px (400×803
lógicos ×2). As fotos do porte foram regeneradas
(`capturas/casca-b11f8-detach-{claro,escuro}.png`) e o par lado a
lado 1.5.3 × porte da solta está em
`capturas/par-fatia13-solta-{claro,escuro}.png` — todas abertas e
conferidas, tema claro e escuro, pasta sintética. No mesmo lote, a
passividade2 do porte no tema claro registrou `marco aviso-sim: true`
e `marco aviso-nao: true`
(`capturas-prova-b11f10/casca-b11f10-passividade2-*.png`).

## Suítes (saídas reais, nesta branch)

```text
$ npm test
ℹ tests 288
ℹ pass 288
ℹ fail 0
$ npm run check
check: sintaxe ok em 162 arquivos.
$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
$ npm run test:parity
test:parity: 3 verificadores de paridade ok.
$ npm run test:proof
test:proof: ok — provas verdes (77 módulos vendored, 75 artefatos conferidos).
$ npm run test:tear
PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)
$ cargo test (via pesado.sh, CARGO_TARGET_DIR do cache compartilhado)
running 94 tests
test result: ok. 93 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out
```

Os 288 testes incluem os 16 novos desta fatia (9 em
`tests/casca-b11-fatia13.test.mjs`, 5 de estado em
`tests/tear-estado.test.mjs` com as duas propriedades PBT) sobre os
272 da base. Não rodados, por instrução: `test:janela`,
`test:atualizador` e bundle de release como suíte (o bundle foi
construído só para a prova GUI do item 9).

## Limites honestos

- `resume`/Ambitus fora de escopo (sem host no porte); os clears
  fiéis estão nos cinco sítios onde o porte tem os eventos.
- O resgate de bounds salvos fora da tela e a escolha do monitor
  preferido são provados por teste unitário Rust, não por GUI com
  dois monitores (máquina de referência tem um).
- O load do estado espelha `deskLayout`/CANONICAL; fora do domínio,
  o `oldLoad` fiel vaza cru por desenho — a regressão prova a tabela
  CANONICAL caso a caso e a igualdade com `oldLoad` dentro do domínio.
- O restore `.xopp` roda em três entradas (init, dados iniciais,
  legado), idempotente por limpar+autorizar o mesmo estudo; cada uma
  espelha uma entrada fiel real.
- Paralelo: outro agente edita `janela.rs` (geometria da principal);
  os trechos desta fatia são locais para a união no merge, mas a
  região de testes pode pedir costura manual.

## PARIDADE

`fase-1/PARIDADE.md` atualizada só nos itens provados: ESTADO-CRU
fechou `[x]` (47/17/0) e o item do sidechat, já `[x]` desde a fatia
10, ganhou a nota da correção B1–B4 com o par da solta nos dois temas.
Nenhum outro item foi tocado.

