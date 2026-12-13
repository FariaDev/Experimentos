# RESULTADO B.11 — pré-merge 2 da biblioteca (mescla da vencedora `c27ba7f` sobre `4a361b2`)

Pré-merge 2 da fatia B.11 Biblioteca sobre o tip atual da fase 1.
Worktree `biblioteca-pre2`, branch `t3/b11-biblioteca-pre2`.
Mescla única da **vencedora** do repreparo 2,
`c27ba7f4680e36c81e3d5fa9e339f96f86422918` (branch
`t3/b11-biblioteca-reprep2` sobre `d6a2642`; commits `63a938c`,
`8986902`, `ff9dcbd`, `c27ba7f`), sobre
`4a361b260527d5229220ec38d706f472fa4e1c83`. A perdedora `27e330b`
nunca entrou: o commit de merge é
`baa4915128f4c86e25ee512082d6011fe93cfaf0`, com pais exatamente
`4a361b2` e `c27ba7f`; este RESULTADO entra no commit seguinte
(tip final da branch). Sem push. `ESTADO.md` intocado pelo merge
(fora do diff do merge contra o primeiro pai). Nenhum app lançado.

**Veredito:** união conferida nos dois sentidos nos quatro arquivos
comuns à base `d6a2642` (merge-base exato dos dois lados);
arquivos próprios da fatia byte-idênticos à vencedora; suíte npm
verde nesta árvore (ver Provas).

## Mapa de conflitos

Sobreposição entre os dois lados desde `d6a2642`: exatamente 4
arquivos — `PARIDADE.md`, `casca-real/shim-boot.mjs`, `casca.html`,
`src-tauri/src/estudo.rs`. Os demais 7 arquivos da vencedora
entraram limpos.

1. **`casca.html` (conflito)** — arquivo gerado, nunca editado à
   mão: `git checkout --ours` (versão de `4a361b2`) +
   `node scripts/gerar-shim-casca.mjs` a partir das fontes
   mescladas. CSP em cadeia:
   `NVUtDmBT…` (base `4a361b2`) →
   `R+UPxspigdBvQPy5iZY8km91WCHaPnvzq4uaOfeODkg=` (mesclado), 3
   ocorrências. Segunda passagem do gerador: `shim inalterado`
   (idempotente com o hash novo). A casca regerada contém os dois
   lados: fatia (`importarPdfSoltado`, `quadroOpen`,
   `conversationsAntes19`, `previaPorCaminho`) e fase 1
   (`ponteAmbitus`, `garantirPdfLeitor`, `bibliotecaDoCurso`,
   fila `tomarCaminhoPendente`).
2. **`src-tauri/src/estudo.rs` (conflito, 1 hunk)** — os dois lados
   inseriram um bloqueio de link simbólico na **mesma linha** de
   `ler_estudo`, logo após `caminho_estudo`. Resolução em união:
   ficam os **dois** bloqueios, cada um fechado — o de
   `pdf-notes.json` da fase 1 (achado 16/P2, quarentena) e o de
   `chat-library.json` da vencedora (P2-10, erro nomeado, nunca
   segue o alvo). Conferência nos dois sentidos:
   mesclado-versus-`4a361b2` = só o bloco e o teste
   `chat_library_simbolica_recusa` da vencedora;
   mesclado-versus-`c27ba7f` = só os acréscimos da fase 1
   (quarentena, `listar_pdfs_curso`, `pasta_abrir_validar` e
   testes). Os testes dos dois lados estão presentes
   (`pdf_notes_por_link_recusa_outros_arquivos_nao` e
   `chat_library_simbolica_recusa`).
3. **`casca-real/shim-boot.mjs` (auto-merge, união conferida)** —
   sem conflito textual. Mesclado-versus-`4a361b2` = exatamente os
   6 hunks da vencedora (snapshot com prévia/`quadroOpen`,
   `previaPorCaminho` em `autorizadasBiblioteca`, portão de
   painel inválido e ramo Livre de `openDroppedPDF`, escopo de
   `openSession` na matéria, embrulho de `conversations`) — nada
   mais. Mesclado-versus-`c27ba7f` remove só linhas da base
   `d6a2642` substituídas pela fase 1 (fila
   `pendentesChatPdf` com `tomarCaminhoPendente`/
   `pendurarCaminhoPendente`, ponte Ambitus, biblioteca varrida,
   componentes); nenhuma linha **adicionada** pela vencedora foi
   removida. Ajuste semântico único, dentro da união: em
   `openDroppedPDF`, a entrega resolve pela fila da fase 1
   (`tomarCaminhoPendente`, com consumo do slot quando há
   carimbo) sob o portão de painel da vencedora — a forma
   antiga `pendentesChatPdf.get/delete` da base não existe mais
   em nenhum dos dois caminhos de drop.
4. **`PARIDADE.md` (auto-merge, união conferida)** —
   mesclado-versus-`4a361b2` = só as duas notas datadas da
   vencedora (repreparo 2 sobre `d6a2642`: escopo/prévia/quadro/
   motor/`chat-library.json` e o ramo Livre do soltar). Nenhuma
   caixa tocada: o diff da vencedora contra `d6a2642` não contém
   linha de caixa (`- [ ]`/`- [x]`/`- [~]`) e a resolução não
   alterou marcador algum — só notas, como na vencedora.

**Arquivos próprios da fatia byte-idênticos à vencedora** (diff de
0 linhas contra `c27ba7f` em cada um, conferido arquivo a
arquivo): `casca-real/apoio-shim.mjs`,
`casca-real/livre-materiais.mjs`, `casca-real/livre-metodos.mjs`,
`casca-real/livros-shim.mjs`,
`tests/casca-b11-biblioteca-restante.test.mjs`,
`RESULTADO-B11-BIBLIOTECA-REPREP2.md`,
`RESULTADO-B11-BIBLIOTECA-RESTANTE.md`.

## Provas (saídas reais desta árvore, todas exit 0)

Todas com `npm_config_cache=/Volumes/Hd 1tb/summa-slices/biblioteca-pre2/.npm-cache`,
na worktree `biblioteca-pre2`, sobre o merge `baa4915`:

- `npm ci`: ok (45 pacotes, 0 vulnerabilidades).
- `npm test`: 664 pass, 0 fail (8 suites).
- `node --test tests/casca-b11-biblioteca-restante.test.mjs`:
  6 pass, 0 fail (BIB-P1-3, BIB-P1-7, BIB-P2-8, BIB-P2-9, BIB-P2-11
  — fábrica e boot).
- `npm run verify:fidelidade`: ok — 673 arquivos conferem.
- `npm run check`: ok, sintaxe em 270 arquivos.
- `npm run test:parity`: ok — 3 verificadores de paridade.
- `npm run test:proof`: ok — provas verdes (77 módulos vendored,
  75 artefatos conferidos).

## Pendências (declaradas, sem execução nesta fatia)

- **Cargo não rodado** (proibido aqui: `target-tauri` compartilhado
  e trava `pesado.sh`): os testes Rust dos dois lados — incluindo
  `chat_library_simbolica_recusa` (vencedora) e
  `pdf_notes_por_link_recusa_outros_arquivos_nao` (fase 1) —
  seguem para a suíte completa do merge da orquestradora.
- **`test:janela` e `test:atualizador` não rodados** (proibidos
  aqui): pendentes da suíte do merge. Nenhum app foi lançado.
- **DECISÃOs BIB-1..4 seguem pendentes de julgamento da
  orquestradora** — só registradas, sem julgamento novo:
  BIB-1 (P1-4, promoção Livre→matéria, recusa `DECISAO_F19_D3`;
  visível sim), BIB-2 (P1-5, gerar PDF de material, recusa
  `DECISAO_F19_D2`; visível sim), BIB-3 (P2-8, restore de layout
  por conversa na matéria; visível sim) e BIB-4 (P2-10,
  identidade da biblioteca sobre `tutor/ses_local_N`; visível
  não). Detalhe herdado em `RESULTADO-B11-BIBLIOTECA-REPREP2.md`
  e `RESULTADO-B11-BIBLIOTECA-RESTANTE.md`.
- Sem push; `ESTADO.md` intocado; a caixa do PARIDADE continua
  com o julgamento da orquestradora no merge.
