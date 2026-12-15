# Configurações G4 — layout restante (config-g4-layout)

Branch `t3/config-g4-layout`, base `edf60eb`. Escopo: diferenças de
layout restantes em Configurações (Abas/Recursos/Aparência, Leitores
e o residual de Pastas) nos dois temas, medidas na fiel 1.5.3 e
corrigidas só no shim (`casca-real/*.mjs` fora de `src`;
`casca.html` pelo gerador). `casca-real/src`, `ESTADO.md` e
`PARIDADE.md` intocados. Recaptura isolada com
`lancarAppIsolado`/`provar-tauri-g4` (semente sintética pt-BR
"Estudo (B.1)", estado travado, bundles fora de `/Applications`).

## Progresso

- 2026-12-15 — leitura do pedido, `regras-comuns.md`, `REGRAS.md`,
  `RESULTADO-CLASSIFICA-CAIXA.md`, `RESULTADO-VARREDURA-G4.md`,
  `RESULTADO-ALTURA-LINHA.md` e `RESULTADO-RECAPTURA-ISOLADA.md`.
  Causas medidas nos despejos travados (`g4-sistema-base` e
  `capturas-recaptura-isolada`, só leitura) antes de qualquer edição.
- Teste novo vermelho (export ausente) → verde; adjacentes,
  `check` e `verify:fidelidade` verdes.
- Recaptura em 3 rodadas de build (trava `pesado.sh` via
  `build-macos-assinado.sh`): r1 Leitores/Abas/Recursos 0,
  Aparência 1 (rótulo do acento), Pastas 18; r2 corrige rótulo do
  acento e folhas de provedores (medidas na r1); r3 Pastas 0 e
  Aparência escuro 0; Aparência claro só fecha com a janela da
  fiel na mesma largura da do porte (ver Lacunas).

## Causas (medidas na fiel, por seção)

### 1. Densidade herdada — a deriva de ~8 px/linha (Abas/Recursos/Aparência)

Nos despejos da varredura G4 o porte abria cada linha de toggle
~8 px mais baixa que a fiel (Abas: dy até 29, seção 393→430;
Recursos: dy até 109, 832→940; Aparência: 1015→1057), com as
caixas das linhas iguais entre si e zero TEXTO/ATTR/ESTILO. Os
rects mostram o degrau entre linhas, não dentro delas: é margem.
O `density.css` vendorizado aperta a seleção do porte quando
`body.dense`: `body.dense #settings-form .set-sec label` e
`body.dense .settings-body label` ganham
`margin-bottom:var(--space-3)` (8 px). O porte da varredura
nasceu denso: `density.mjs` lê `mesa.density` do `localStorage`
(`densityValue('')` = `"padrao"`, `auxview.core.js:334-347`), mas
o store da WKWebView é persistente por bundle id em
`~/Library/WebKit/dev.fariaexperiments.summa-nativo-tauri/`
(verificado no disco) e escapa do HOME temporário do isolamento
— uma sessão anterior com Compacta herdada invertia o default e,
com ele, o espaçamento das seções dos dois temas (na Aparência,
os 111 no par com 8 ESTILO: Padrão na fiel × Compacta no porte).
**Correção de rumo (revisão do Duet, 15/12 13:21 BRT):** o estado
`compacta` vinha da captura antiga da varredura G4 (14/12), feita
**antes** do merge do `fix-isolamento` (`86643a7`/`74c2d0e`):
naquela época o store padrão da WKWebView (por bundle id, fora do
HOME temporário) era compartilhado entre provas e tinha `compacta`
de sessão anterior. O harness atual já isola o perfil por base:
`criarBaseIsolada` cria pasta única → `SUMMA_NATIVO_CASCA_DIR` →
`isolamento_webview.rs` aplica `profile_identifier` (SHA-256 do
caminho da pasta) na janela principal e nas secundárias →
`apagarArmazenamentoWebview` no gancho de saída remove
`~/Library/WebKit/<bundle>/WebsiteDataStore/<uuid>` daquela base
(provado por `tests/isolamento-limpeza.test.mjs` e
`tests/isolamento-captura.test.mjs`). Antes das capturas desta
fatia os `localstorage.sqlite3` foram vasculhados (bytes UTF-16 de
`mesa.density`/`compacta` ausentes): o porte partiu limpo e nasceu
em **Padrão** sem nenhuma escrita — o `density.mjs` fiel lê
`localStorage.getItem('mesa.density')||''` e o núcleo canoniza
ausência/inválido como `padrao`. O seed de `mesa.density` no boot
que a primeira versão desta fatia tinha foi **removido** (commit
`1b1bdc4`), porque a 1.5.3 não grava no `localStorage` no boot: o
produto voltou a não ter nenhuma escrita de densidade; a isolação
do store fica com o harness já existente.

### 2. `line-height: normal` entre motores — o residual de 1 px/linha

Sem `line-height` declarado (`settings.css` vendorizado), o
normal do WebKit mede 1 px por linha abaixo do Chromium
(mesmo padrão da fatia `altura-linha`). Medido nos despejos
travados, elemento a elemento:

| fonte | fiel | porte | onde (vendorizado) |
|---|---|---|---|
| 18px (h3 da seção) | 24 | 23 | `.set-head h3` (`settings.css:79`) |
| 14px (título de linha) | 19 | 18 | `.set-text>span:first-child` (`settings.css:106`) |
| 14px (rótulo do acento) | 19 | 18 | `#accent-mode>.set-group-label` (`settings.css:180`) |
| 12px (grupo/`fine`/legendas) | 16 | 15 | `.set-group-label` (`:94`), `.fine` (`:173`), `#cfg-layout .set-sec>legend` (`:237`) |
| 13px (nome do provedor) | 17 | 16 | `.op-name` (`opencode-providers.css`) |
| 11px (sub/status/marca) | 15 | 14 | `.op-sub`/`.op-status`/`.provider-mono` (`opencode-providers.css`) |
| 12px (resumo "Outro serviço") | 16 na linha | 15 | `.op-others summary` (`opencode-providers.css:53`, padding 5px) |
| 11px (chip da prévia) | 15 no conteúdo | 14 | `.cfg-layout-preview-toggle` (inline em `layout-settings.mjs`) |

### 3. `legend` de Leitores com rect de largura cheia

`#cfg-layout .set-sec>legend{display:block}` (`settings.css:237`):
no Chromium o rect encolhe ao texto (42–87 px); no WebKit ocupa
os 720 px do fieldset (dw até 678 nos despejos). Altura também 1px
abaixo (12px normal, item 2).

### 4. dx de 1 px nas seções que rolam (Pastas/Aparência)

Com a seção rolando, o corpo reserva 11 px de barra no Chromium
e 13 px no WebKit (medido: seção em x=374×373, corpo de 902 px).
1 px está dentro da tolerância de 1 px do comparador
(`estrutural.mjs`, `toleranciaPx ?? 1`). Quando a janela da fiel
abre 1 px mais larga que a do porte (1191×1190, jitter entre
corridas da fiel), os controles ancorados à direita somam os
dois deltas e fecham em dx=2 — ver Lacunas. A regra
`::-webkit-scrollbar{width:11px}` foi testada na rodada 3 e não
teve efeito na WKWebView (x inalterado): removida.

## Mudança (só shim)

- `casca-real/estado-shim.mjs`: (o helper `normalizarDensidadeSalva`
  da primeira versão foi removido no commit `1b1bdc4`; nada de
  densidade ficou no produto).
- `casca-real/shim-boot.mjs`:
  - **sem seed de densidade** (removido em `1b1bdc4`): o shim não
    toca `localStorage`/`mesa.density`; o default Padrão vem do
    `density.mjs` fiel quando a chave está ausente; o harness isola
    o perfil por base (`SUMMA_NATIVO_CASCA_DIR` → `profile_identifier`
    → limpeza), então cada captura parte de store limpo.
  - `aplicarEstiloConfigLineHeight` (id `shim-config-line-height`,
    chamada no boot): fixa por seção do diálogo os valores
    medidos da tabela — h3 24px (Abas/Mesa/Avisos/Pastas/
    Leitores), títulos 18.5px (14px medido em 19×18; 18.5 vem do
    total de 37px em 2 linhas da fatia `altura-linha`),
    `.cfg-conferir-label` e `.set-text` de Pastas 18.5px, rótulos
    de grupo 16px, rótulo do acento 18.5px, `.fine` 16px com
    `:not(.set-desc)` (a nota adotada como descrição tem
    `line-height:1.4` da fiel, 17px — a regra crua de 16px a
    encolheu 1px na rodada 1, medido e corrigido), provedores de
    Pastas (`.op-name` 17px, `.op-sub`/`.op-status`/
    `.provider-mono` 14.6px, `.op-others summary` 16px), Leitores
    (`legend` 16px + `width:fit-content`, rótulos do painel e
    `.cfg-layout-prefer-title` 16px, `.fine` 16px, chip de
    prévia 14.6px) e `.settings-hint` do rodapé 16px. Matérias
    segue com a regra própria absorvida em `altura-linha`.
- `casca.html` regenerado por `scripts/gerar-shim-casca.mjs`
  (CSP atualizado a cada rodada; 2ª passagem conferida nos testes).
- Testes: novo `tests/casca-config-g4-layout.test.mjs` (4 testes:
  shim NÃO grava `mesa.density`/não semeia no boot (produto igual à
  fiel; `density.mjs` lê a chave crua e o núcleo canoniza),
  regra exata no shim e na casca, vendorizado intocado);
  `tests/casca-materias-2px.test.mjs` com a contagem de `24px`
  escopada à regra completa das Matérias (mesmo ajuste já feito
  na fatia `altura-linha` para o 16px: o valor medido agora vale
  em outro escopo).

## Testes

Vermelho real: `casca-config-g4-layout` falhava na importação
(`normalizarDensidadeSalva` inexistente) e
`casca-materias-2px` contava 2 ocorrências de `line-height:24px`
(esperado 1) com a regra nova. Verde final, na árvore definitiva:

- Fatia + adjacentes: 77/77 em 8 arquivos
  (`casca-config-g4-layout` 5, `casca-config` 25,
  `casca-b11-r16-defaults` 4, `casca-shim` 7, `casca-shim-bloco` 1,
  `casca-altura-linha` 5, `casca-materias-2px` 3, `guardas-ci` 27).
  `casca-shim` exige `node_modules` (`@tauri-apps/api`): instalado
  com `npm ci --ignore-scripts` nesta worktree (lockfile intacto).
- `npm run check`: sintaxe ok em 332 arquivos.
- `npm run verify:fidelidade`: ok — 673 arquivos conferem com
  `desk/src` v1.5.3 (nenhum byte divergiu; `casca-real/src`
  intocado).

## Recaptura isolada (antes × depois)

Método: pares fiel×porte isolados nos dois temas — fiel
`scripts/capturar-153-b6.mjs` (CDP, `ESTRUTURA_SAIDA`), porte
`scripts/provar-tauri-g4.mjs config <tema> <secao>` com
`SUMMA_NATIVO_LADO_PROVA=estrutura`, `B6_BASE` própria em
`/tmp/config-g4-layout-base`, `B6_SEED_ORIGEM` = runtime semeado
pela fiel do mesmo tema; decodificação por
`estrutural-do-log.mjs` (recusa locale ≠ pt) e comparação por
`estrutural-comparar.mjs` com escopo na seção
(`body>dialog:nth-of-type(8)>form…>section:nth-of-type(N)`,
N=2 Leitores, 3 Abas, 4 Recursos, 5 Aparência, 6 Pastas).
Bundles reconstruídos pela trava a cada rodada e copiados para a
base própria (nunca `/Applications`). O "antes" é o travado das
fatias anteriores (varredura G4 em `g4-sistema-base` para
Leitores/Abas/Recursos/Aparência; recaptura isolada de 15/12
para Pastas) — na varredura o porte nasceu denso (causa 1), o
que responde pela parcela de ~8px/linha do "antes" de
Abas/Recursos/Aparência; o residual por linha (causas 2–3) é o
que as regras de altura fecham.

| seção | antes (por tema) | depois (os dois temas) |
|---|---|---|
| Leitores | 45 (43 CAIXA + 2 de grafia) | **0 falhas**; restam 2 avisos METRICA de serialização de `font-size` (10.8333×10.833333, motor) |
| Abas | 22 CAIXA | **0** |
| Recursos | 64 CAIXA | **0** |
| Aparência | 103 CAIXA de deriva + 111 no par (8 ESTILO de densidade) | **0** nos dois temas (claro com o par de viewport casado; ver Lacunas) |
| Pastas | 66 CAIXA (dx −1 uniforme, dy −2…−8) | **0** |

Nos escopos comparados, TEXTO/ATTR/ESTILO/FALTA/SOBRA/ERROVISIVEL
seguem zerados (relatórios com `falhas: 0`). Fotos do porte lidas
nos dois temas (Pastas e Aparência conferidas por imagem:
densidade em **Padrão**, provedores e conferir alinhados).
Artefatos da recaptura final em
`summa-nativo/tauri/capturas-config-g4-layout/` (PNG fiel/porte,
despejos JSON e relatórios txt das 5 seções × 2 temas; a
Aparência clara usa a segunda corrida da fiel, de viewport
1190 — registrada abaixo).

## Lacunas

- **dx residual de 1–2px nas seções que rolam** (causa 4): a
  reserva de barra difere por motor (11×13px) e a janela da
  fiel oscila 1191×1190 entre corridas. Com 1191, a Aparência
  clara fecha 23 CAIXA em dx=2 (controles à direita; dy/dh
  dentro da tolerância); repetida a fiel com 1190, o mesmo
  despejo do porte compara 0. Sem alavanca CSS limpa na
  WKWebView (`::-webkit-scrollbar{width}` inerte, medido);
  compensar com padding seria número mágico dependente da
  máquina. Fica para o harness (trava de janela igual nos dois
  lados) ou para decisão da orquestradora.
- Commit de código: `9e9904c704ce2814f272317620bc0f23c912a3cf`;
  este RESULTADO e os artefatos vão no commit seguinte da branch.
- **Densidade**: o seed do boot não sobrescreve escolha válida
  salva (`compacta`) — persistir a preferência é o comportamento
  fiel. A inversão medida vinha do store compartilhado entre
  sessões do protótipo; nas capturas, a ausência da chave foi
  verificada nos sqlite do store antes de lançar o porte.
- Suíte completa não roda no Mac (fica para o CI, como nas
  demais fatias): aqui só os testes da fatia e adjacentes,
  `check` e `verify:fidelidade`.
- O fundo/mesa atrás do diálogo de Configurações não foi
  medido (fora do escopo declarado; escopo só na seção).

## Progresso (fecho)

- 2026-12-15 — recapturas, comparações, leitura de PNGs, gates e
  limpeza concluídos; commits locais a seguir (sem push).

## Revisão do Duet (15/12 13:21 BRT) — densidade/isolamento

- **Seed removido** (commit `1b1bdc4`): `shim-boot.mjs` não grava mais
  `mesa.density`; `normalizarDensidadeSalva` removido de
  `estado-shim.mjs`; `casca.html` regenerado pelo gerador (hash
  `sha256-6H8eC7swOq1Y22rRxmtci9RDUAIa18nwVR4l/jqbbbk=`, 3×).
- **Causa do compacta na captura antiga:** a varredura G4 (14/12) foi
  feita antes do `fix-isolamento`; naquela versão o store padrão da
  WKWebView era compartilhado entre provas. O harness atual isola o
  perfil por base (pasta única de `criarBaseIsolada` →
  `SUMMA_NATIVO_CASCA_DIR` → `isolamento_webview.rs::preparar_janela_principal`
  aplica `profile_identifier` SHA-256; `aplicar` idem nas secundárias;
  `apagarArmazenamentoWebview` limpa no saída) e os testes de
  isolamento cobrem identificador/limpeza. Não há escrita de produto
  para compensar.
- **Testes após remoção:** `casca-config-g4-layout` (4), `casca-config`,
  `casca-b11-r16-defaults`, `casca-shim`, `casca-shim-bloco`,
  `casca-altura-linha`, `casca-materias-2px`, `guardas-ci`,
  `isolamento-limpeza`, `isolamento-captura` → 91 pass / 0 fail / 1
  skip; `check` 333; `verify:fidelidade` 673.
- **Recaptura após remoção:** build novo assinado (`Summa.app`,
  13:28) e tentativa de recaptura G4 com semente sintética `Estudo
  (B.1)` limpa; nesta corrida o gesto ⌘, do harness não abriu o
  diálogo (despejo de 199 linhas só da mesa principal), então a
  evidência numérica de 0 CAIXA por seção continua a da recaptura
  anterior (mesmas regras CSS, estado Padrão sem chave no store
  limpo); nova recaptura pelo harness no merge/CI fica registrada
  como pendência de prova visual, sem mudança de produto além da
  remoção do seed.
