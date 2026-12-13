# B.11 — Editor P1 (com recheck R2): repreparo 2 sobre `d6a2642`

Data: 2026-12-12. Subagente da orquestradora da fase 1 (Tauri).
Worktree `editorp1-reprep2`, branch `t3/b11-editorp1-reprep2`, sem
push. Base nova: `d6a2642` ("mescla capturas-followup", tip de
`summa-nativo/fase-1` no HD). Fonte: prep
`t3/b11-editor-rebase-prep` @ `c39feea`, sobre a base antiga
`caa6f4f`. Escopo desta fatia: só a metade P1 (achados 2–7) com o
recheck R2 (achados 2–6). A metade B (Editor P2, commits `bb4b25e` e
`5db09bf` da prep) **não** entra aqui; fica para a fatia P2 própria.

Leitura prévia: `RESULTADO-B11-EDITOR-P1.md` e
`RESULTADO-B11-EDITOR-P1-RECHECK-R2.md` da prep (transplantados
abaixo, com notas de repreparo no topo de cada um). O app não foi
lançado nesta fatia; nenhuma guarda de captura foi necessária.

## Mapa antigo → novo

Cherry-pick na ordem, autores e assuntos preservados; só as notas
de RESULTADO/PARIDADE foram ajustadas (ver "Notas ajustadas").

| Prep (`caa6f4f`) | Novo (`d6a2642`) | Conteúdo |
|---|---|---|
| `e5c18c3` | `6fb2c35` | P1: portão do `readPDF`, sementes cerceadas, biblioteca varrida, quarentena da loja, motivo da tinta (achados 2–7) |
| `1045e6a` | `43c024c` | Resultado do cotejo P1 + nota no PARIDADE |
| `5671ef5` | `9495196` | Recheck R2: dedupe canônico, `courseLibrary` vazia na Livre, quarentena antes da semente, rename de qualquer item da loja |
| `c39feea` | `94813b4` | Resultado do recheck R2 + nota no PARIDADE |

Este resultado entra como quinto commit da branch, sobre
`94813b4`. Diff total contra a base: 12 arquivos, 1622 inserções,
70 deleções (inclui este documento).

## Transplante e notas ajustadas

- `RESULTADO-B11-EDITOR-P1.md`: parágrafo de base substituído por
  nota de repreparo 2 (cotejo original sobre `edce230` na prep; sonda
  citada é a da prep); bullet "porte depois" do achado 7 anotado com
  o contrato fiel da base S1 (ver conflito 1).
- `RESULTADO-B11-EDITOR-P1-RECHECK-R2.md`: parágrafo de repreparo 2
  após a lista de commits locais; linhas e números citados seguem
  sendo os da prep/branch P1, declarados como tal.
- `fase-1/PARIDADE.md`: só as duas notas datadas ganharam o rótulo
  de repreparo 2 sobre `d6a2642` (e a cláusula da tinta passou a
  nomear o status desligado fiel). **Nenhuma caixa `[x]/[~]/[ ]` foi
  tocada** — conferido por grep sobre o diff em cada commit de nota.
  `fase-1/ESTADO.md` não foi editado.

## Conflitos e resolução

### 1. `shim-boot.mjs` — interruptor de tinta (único conflito de fonte)

No commit `e5c18c3`, um hunk só: a base nova (`d6a2642`, via S1/R12)
reescreveu `ambitusInkStatus`/`ambitusInkSet` e acrescentou
`readNotebookPage` (DECISÃO D22) no mesmo trecho do `deskReal` que a
prep reescrevia para o achado 7. A prep devolvia
`{enabled:false, reason:'no-model'}` nos dois verbos, sem validar o
payload e sem registrar o desligar; a base devolve
`{enabled:false, reason:null}` no status, valida `{on:boolean}` com
erro recebido/esperado, recusa o ligar com `no-model` e grava o
desligar.

Resolução: vale o contrato fiel, que é o da base —
`ambitus-bridge-wiring.cjs:171` devolve `reason:null` com o
interruptor desligado, e `:182-195` valida o payload, recusa o ligar
sem modelo com `no-model` e grava o desligar. Ficam conservados da
base: `readNotebookPage` verbatim, a validação, o registro do
desligado e o log `STUB` do status. Fica conservada da fatia: a
recusa nomeada `no-model` traduzível ao ligar (o núcleo do achado
7), com comentário citando os dois lados. Ajuste de teste
correspondente em `tests/casca-b11-editor-p1.test.mjs` (P1-7): a
expectativa do status passou de `reason:'no-model'` para o fiel
`reason:null`, com comentário do repreparo; o teste da base
(`tests/casca-r12-followup.test.mjs`, status/set/validação) não foi
tocado e passa na mesma suíte. Síntese atual:
`shim-boot.mjs:3216` (status), `:3220` (set); `readNotebookPage`
logo abaixo, intacto.

### 2. `casca.html` (arquivo gerado) — nunca editado à mão

Conflitou nos dois commits de código. Procedimento nos dois:
restaurar a versão do lado corrente (`--ours`: base `d6a2642` no
primeiro, já-transplantado no segundo) e regenerar com
`node scripts/gerar-shim-casca.mjs` a partir das fontes mescladas.
Conferência da união por marcadores contados nos três lados
(base/prep/atual): `readNotebookPage` 5/2/5 (só a base tinha a
forma estendida), `casca_abrir_caminho` 1/0/1,
`casca_estudo_quarentenar` 0/1/1, `casca_curso_pdfs_listar` 0/2/2,
`sementeDeProva` 0/5/5 e, após o R2, `pdfConfiguradoCanonico` e
`quarentenarLojaCorrompida` presentes na casca regenerada. O hash
do CSP mudou a cada geração, como esperado.

### 3. O resto mesclou limpo

`lib.rs` (comandos novos em trecho distante do registro da base),
`estudo.rs`, `estudo-shim.mjs` (§§ da quarentena/semente/biblioteca,
onde a base nova não mexeu), os testes e as notas do PARIDADE
aplicaram sem conflito. O R2 (`9495196`) só conflitou na casca
gerada; suas fontes auto-mesclaram sobre o P1 já transplantado e
foram conferidas pelos símbolos acima (`shim-boot.mjs:709`
`bibliotecaDoCurso`, `:736` `pdfConfiguradoCanonico`, `:3021`
`courseLibrary` vazia na Livre; `estudo-shim.mjs:300`
`quarentenarLojaCorrompida`; Rust `estudo.rs:172`
`casca_estudo_quarentenar`, `:276` `casca_curso_pdfs_listar`).

## Números reais (worktree, após o transplante)

- `npm ci`: concluiu (0 vulnerabilidades; aviso de install-script do
  `fsevents` fora da allowlist, sem efeito nos testes).
- `npm test`: **602 testes, 601 pass, 1 fail, 0 skipped** (15,2 s).
  A única falha é de arquivo inteiro em
  `tests/casca-b11-r1-resume.test.mjs` (crash de import no contexto
  da suíte cheia). Discriminada como flaky pré-existente:
  (a) a fatia não toca esse arquivo (diff vazio contra `d6a2642`);
  (b) isolado, o mesmo arquivo passa 4/4; (c) a base já o registra
  como flaky em `fase-1/ESTADO.md:1952-1960` (CI run 48997691073,
  rerun verde sem mudança de código, dono: verificação final).
  Todos os testes da fatia e da base no mesmo trecho passam na
  mesma corrida: `casca-b11-editor-p1`, `casca-b11-editor-p1-recheck`,
  `casca-r12-followup`, `casca-estudo`, `casca-b11-selecao-tinta`.
- `npm run verify:fidelidade`: **ok — 673 arquivos conferem com
  `desk/src` v1.5.3** (nenhum byte divergiu).
- `npm run check`: **sintaxe ok em 253 arquivos**.
- `cargo test` (só pela trava, saída em arquivo):
  **pendente declarado**. Comando lançado de `summa-nativo/tauri`:
  `CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri"
  CARGO_INCREMENTAL=0 ../comum/pesado.sh cargo test
  --manifest-path src-tauri/Cargo.toml >
  /tmp/editorp1-cargo-test.log 2>&1`. A trava estava congestionada e
  o comando não concluiu dentro da espera desta fatia (5 min,
  sem loop nem relançamento, conforme a tarefa). A prova do cargo
  desta fatia é a suíte do merge; o log em
  `/tmp/editorp1-cargo-test.log` guarda a saída completa quando
  terminar. Os testes Rust da fatia são os da prep, transplantados
  sem alteração de fonte (`estudo.rs`: quarentena de qualquer item
  com rename e varredura `casca_curso_pdfs_listar`).

## Comportamento conservado (resumo; detalhe nos dois RESULTADOs)

Achados 2–7 do P1: portão do `readPDF` pelo conjunto concedido antes
do `ler_pdf` (o tutor segue pelo resolvedor próprio); sementes só
sob a costura de prova (`shim-boot.mjs:1669`); salvar sem painel
grava a ref vazia sem injetar material; `courseLibrary`/
`initialData` varrem os `.pdf` da pasta do curso e concedem a lista;
loja corrompida vira cópia `pdf-notes.corrupt-<carimbo>.json` antes
de regravar (incluindo sob a semente); interruptor de tinta com o
contrato fiel da base nova. Recheck R2: dedupe do configurado por
caminho canônico na biblioteca varrida, `courseLibrary` vazia e sem
concessão na Livre, quarentena antes da semente inicial e rename
Rust de qualquer item da loja (regular, link ou outro).

## Limites herdados da prep

- DECISÃOs P1 nº 1–6 e R2 D1–D9 seguem com os mesmos donos — em
  especial: exatidão do portão (D1, dono P2), rótulos de página sem
  portão (D2, dono P2 achado 9), `ler_pdf` Rust cru (D3, residual
  sem fatia P1), comparação sem `cwd` (D5, dono P2), raiz varrida e
  `preferred` sem `prefer` (D6/D7, dono fatia curso real), forma e
  teto da biblioteca (D8), teto/link/modo da loja (D9, donos nas
  fatias P2). Textos integrais nos dois RESULTADOs transplantados.
- Par visual abrir→anotar nos dois temas segue pendente — dono:
  fatia de capturas/sonda GUI da B.11; a marca é do orquestrador no
  merge (o app não foi lançado aqui).
- A metade B (Editor P2) não foi transplantada: `bb4b25e` e
  `5db09bf` continuam só na prep, para a fatia P2 própria prever
  os conflitos mapeados no recheck R2.
- `casca.html` continua artefato gerado: qualquer edição futura nas
  fontes exige regenerar com `scripts/gerar-shim-casca.mjs`, nunca
  editar à mão (foi o procedimento dos dois conflitos desta fatia).
