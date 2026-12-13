> **Nota de repreparo 2 (2026-12-12):** documento transplantado da prep
> `t3/b11-docs-rebase-prep` (`9d158d8` → `f9e9c80`) sobre a base nova
> `d6a2642`, com o corpo intacto. O parecer abaixo descreve a árvore
> `d8b774f` × fiel 1.5.3 — bases antigas, não revalidadas contra a
> árvore nova. Ver `RESULTADO-B11-DOCS-REPREP2.md`.

# REVISÃO GERAL B.11 — rodada 2 (só leitura)

Porte Tauri em `summa-nativo/fase-1` @ `d8b774f` contra a fiel 1.5.3 em
`/tmp/summa-nativo-ref` (tag `v1.5.3`). Rodada 1:
[`REVISAO-GERAL-B11.md`](REVISAO-GERAL-B11.md) @ `723f05f`. Esta rodada
recomputa o estado depois das merges pós-R1 (R2, R4, R6, R8, R9, R11,
R12, editor P0, GGB-01/04/05, MID-02, nº36, D2/D3, openImage, capturas)
e caça o que a R1 e as revisões de área não pegaram. Nenhum código de
produto foi editado; nenhum app foi lançado; a Summa instalada e o
vault real não foram tocados.

## Veredito

- **P0: nenhum novo.** O único P0 da R1 (fim do dia) está fechado.
- **P1: 5 grupos** — backup/share inteiro no Proxy (R2-01), editor P1
  vivo neste HEAD (R2-02), telefone morto (R2-03), S1 tutor desligado
  sem registro dedicado (R2-04), Ambitus ausente (R2-05).
- **P2: 12** — editor P2 por amostragem, instalar OpenCode, troca de
  instalador, Xournal, triage, `components`/`tutorContract` vazios,
  i18n residual do Rust novo, dica morta do `ggb.html`, constante
  200×500 da promoção, `estado.json` sem escrita atômica, teto do PDF
  do material em bytes, estado documental × HEAD.
- **Fechados desde a R1** (por leitura, §4): R1, R2, R4, R5, R6, R7,
  R8, R9, R10, R11, R15, R16, R17 e o achado 1 da revisão do editor.
- **Mecânico reprovado agora:** fidelidade do renderer (673 arquivos,
  zero divergência), sintaxe (235 arquivos), `casca.html` em dia com
  os shims, teste R16 4/4. Suíte npm completa e cargo **não** rodaram
  (esta árvore sem `node_modules`; ver §6).

O padrão que se repete: várias fatias foram **entregues em branch e
não mescladas** neste HEAD (backup/share R3, followup S1, telefone
D23, editor P1/P2, Ambitus, D29). O ESTADO as registra como
"entregue" com fila de merge — leitura honesta — mas quem lê só o
`d8b774f` (ou a lista de fatias mescladas de uma encomenda) conclui
que estão dentro. Estão fora, e o comportamento ao usuário é o de
antes: `undefined` resolvido em silêncio.

## 1. O que foi lido (corpos)

- Superfície `desk.*` recomputada por script sobre o renderer fiel
  (`casca-real/src/**`, 216 métodos chamados) × shims
  (`casca-real/*.mjs` fora de `src/`): 24 nomes reais ausentes
  (backup ×12, share ×4, `openCodeInstall[Supported]`, `openXournal`,
  `phoneStart/Stop`, `triageReport/OpenIssue`,
  `updateSwitch[Target]`); `specs`/`two`/`sidechat` são falsos
  positivos (objetos locais/comentário, conferidos).
- Rust novo pós-R1 lido inteiro ou por função: `retomada.rs` (R1),
  `chatpdf.rs` (R4), `promocao.rs` + `promocao_diario.rs` (D2/D3),
  `midia.rs` (R8/openImage), `material_pdf.rs` (D2/D3), `ggb_pack.rs`
  (GGB-04), trechos novos de `janela.rs` (mini, Preview, zoom),
  `conferir.rs` + `conferir/atalho_win.rs`, `lib.rs`
  (`casca_gravar_estado`, `ler_pdf`).
- JS novo/alterado: `shim-boot.mjs` (Proxy, ouvintes mortos,
  `courseLibrary`, `revealCourseFolder`, `ambitusInk*`,
  `components`, `tutorContract`), `apoio-shim.mjs` (S1, `ramoStub`
  do R10), `config-metodos.mjs` (R5), `mini-shim.mjs`,
  `estudo-shim.mjs` (sementes, injeção de ref, quarentena, ids),
  `impressao-shim.mjs` (MID-02), `biblioteca-shim.mjs` (R2).
- Lados fiéis por achado: `preload.cjs`, `resume.cjs`,
  `study-records-host.cjs`, `chat-pdf-host.cjs`,
  `chat-pdf-grants.cjs`, `pdf-drop-host.cjs`,
  `free-workspace-promotion.cjs`, `free-workspace-materials.cjs`,
  `free-workspace-record.cjs`, `free-boot-recovery.cjs`,
  `src/study-data/annotations.cjs`, `src/boot-host.mts`,
  `ambitus-bridge-wiring.cjs`, `update-host.cjs`,
  `material-pdf.cjs`, locales `en.json`/`pt-BR.json`.
- Revisão da área do editor (`REVISAO-B11-AREA-EDITOR-TINTA.md`,
  commit `b0a75e6`, branch não mesclada) lida via histórico; cada
  achado reprovado neste HEAD por leitura direta, não por citação.
- `RESULTADO-B11-R4.md`, `RESULTADO-B11-R12.md`,
  `RESULTADO-B11-GGB04.md`, caixas e contagem do `PARIDADE.md`,
  fecho do `ESTADO.md`, ancestralidade de cada branch citada
  (`git merge-base --is-ancestor`).

## 2. Achados P1

### R2-01 (P1) — Backup e compartilhar: 16 métodos seguem no Proxy

- Porte: o painel chama `desk.backupStatus()` etc. em
  `casca-real/src/main.mjs:328-346` (12 backup + 4 share); nenhum dos
  16 existe nos shims (varredura mecânica, §1). Caem no Proxy de
  `shim-boot.mjs:3528`, que resolve `undefined` logando
  `registrarChamada`. Primeiro efeito: `obterConfig` faz
  `(await window.desk.backupStatus()).settings` — `undefined` →
  TypeError ao abrir o painel. Exportar/importar curso idem.
- Fiel: `preload.cjs` (chaves `backup*`/`share*`) sobre
  `desk/src/study-data/backup*.cjs` e `package-*.cjs` — backup real
  com agendamento, git e restauração.
- Dono existe, mescla não: `9913aa2` (branch
  `t3/b11-r3-backup-share-estudo`) **não** é ancestral de `d8b774f`.
  O `PARIDADE.md` nem caixa tem para backup/share (busca sem
  resultado) — lacuna sem caixa, além de sem implementação.

### R2-02 (P1) — Editor P1 (achados 2–6 da revisão de área) vivo no HEAD

A fatia P0 mesclou (`6e4f026`); a P1 (`befd73a+4798920`) e a P2
(`6f444d6+e5f1fae`) estão em branches não mescladas. Conferido por
leitura direta neste HEAD:

1. **`readPDF` sem portão** — `shim-boot.mjs:2840-2847` chama
   `ler_pdf` direto; `lib.rs:522-540` aceita qualquer `.pdf`
   existente. Fiel: `boot-host.mts:247` `validPdf` exige o conjunto
   `allowed`, senão `err.pdf.pick`.
2. **Sementes sintéticas em caminho de produto** —
   `estudo-shim.mjs:324-343` grava `nota-semeada-b7` na primeira
   leitura; `:1714` semeia `Notas/Aula 1….md`. Fiel: lista vazia é
   vazia (`annotations.cjs` `normalizeList`; `course-notes.cjs`).
3. **Salvar sem painel injeta material na ref vazia** —
   `estudo-shim.mjs:356-371` preenche `ref.path` com o primeiro
   caminho autorizado, com comentário atribuindo ao host fiel.
   Fiel: `annotations.cjs:296-315` (`saveNote`) salva a ref como
   veio; `:241-246` declara vazia válida. O comentário do porte
   está errado.
4. **`courseLibrary` devolve só o configurado** —
   `shim-boot.mjs:2871-2881` (o próprio comentário admite o
   recorte). Fiel varre a pasta da matéria
   (`src/study-data/course-materials.cjs`).
5. **Loja corrompida sobrescrita sem quarentena** —
   `estudo-shim.mjs:274-296` (`lerNotasStore` até devolve `corrupt`,
   mas `persistirNotas` ignora). Fiel:
   `annotations.cjs:173-187,258-260` renomeia para
   `pdf-notes.corrupt-<stamp>.json` antes de sobrescrever.

### R2-03 (P1) — Telefone (foto pelo celular) morto em silêncio

- Porte: `casca-real/src/phone/phone-photo.mjs:99-110` chama
  `desk.phoneStart/phoneStop`; ausentes dos shims (Proxy →
  `undefined`). `start()` grava `phone.status = undefined` e não
  mostra erro; `onPhoneEvent` está na lista de ouvintes mortos do
  `shim-boot.mjs:3376` (`registrarOuvinte`, nunca dispara).
- Fiel: `preload.cjs` (`phoneStart/Stop`, `onPhoneEvent`) sobre
  `desk/phone-host.cjs` e irmãos (QR, upload, página de captura).
- Dono existe, mescla não: `1512a2c` (D23, branch
  `t3/tauri-phone-host-b11`) fora do HEAD.

### R2-04 (P1) — S1: tutor desligado resolve `undefined` sem nome próprio

- Porte: `apoio-shim.mjs:539,546,551,654,666` (e irmãos) retornam
  `stubNomeado(... )()` quando o tutor está desligado;
  `shim-boot.mjs:349-357` só grava `registrarChamada` genérica.
  Quem chamou não distingue "desligado" de "respondeu vazio".
- Fiel: com o Pi desligado, o host responde os payloads vazios
  documentados por método (inventário no `RESULTADO-B11-R12.md`).
- O followup com ramo dedicado (`bed5011`) está em branch não
  mesclada. O R12 mesclado inventariou; não corrigiu.

### R2-05 (P1) — Ambitus: ponte, tinta e rótulo ausentes

- Porte: `ambitusLinked: false` cravado (`shim-boot.mjs:452,2825,
  2895`); `ambitusConferirLigado()` retorna `false` sempre
  (`:310-313`, comentário honesto: "a ponte do porte ainda não
  existe"); `ambitusInkStatus/Set` constantes `{enabled: false}`
  **sem log** (`:3051-3052`); `onAmbitusPage[Thumb]` registrados
  mortos (`:3376`).
- Fiel: produtores em `ambitus-bridge-wiring.cjs:53,83,86`
  (`ambitus-page[-thumb]`); tinta em `preload.cjs:377-378`.
- Efeitos: página enviada pelo Ambitus nunca chega à bandeja;
  "Buscar também na escrita à mão" (`settings-ink.mjs:47`) recebe
  `false` e desliga sozinho; o Conferir anuncia sempre Xournal++.
  Branch `t3/fase1-b11-ambitus-ponte` não mesclada.

## 3. Achados P2

### R2-06 (P2) — Editor P2 (achados 8–17) por amostragem no HEAD

Branch `6f444d6` não mesclada. Provado por leitura direta:
`revealCourseFolder` devolve `{ok: true}` sem abrir nada
(`shim-boot.mjs:2883-2886`) contra o fiel que abre a pasta
(`preload.cjs:375`, `pdf-host.cjs:28`); ids de anotação novos via
`uuid()` puro (`estudo-shim.mjs:385`) contra `n-<uuid>`
(`annotations.cjs:221`); `pdfRotations` sanitizado
(`estudo-shim.mjs:84,96`) mas `pdfDark` só tem o literal default
(`shim-boot.mjs:372`). Restam por reprovar um a um (rótulos sem
teto/portão, escopo sem captura, drop só-primeiro, canonicalização,
teto 4 MiB da loja) — a lista completa está na revisão de área.

### R2-07 (P2) — Instalar o OpenCode pela tela não existe

`openCodeInstall[Supported]` ausentes dos shims (Proxy).
`release-notes-ui.mjs:277` lê `supported=false` e não oferece o
botão (degrada honesto); se oferecido, `openCodeInstall()` resolve
`undefined` → erro `failed` (`:141`). `onOpenCodeInstallProgress`
morto. Fiel: `preload.cjs:549` sobre `opencode-install-host.cjs`.
Nenhuma caixa no `PARIDADE.md` cobre o instalar pela UI.

### R2-08 (P2) — Troca de instalador (`updateSwitch`) ausente

Par ausente dos shims; `installer-switch.mjs:33` recebe
`undefined`, fora de `[exe, dmg, appimage]`, e a linha fica oculta
— degradação silenciosa e segura. Fiel:
`update-host.cjs:85-86`. Só importa no canal de distribuição
instalada, não provado aqui.

### R2-09 (P2) — `openXournal` não abre nada

Chamado em `src/main.mjs:87` com `.catch(toast)`; o Proxy resolve
`undefined`, o catch nunca dispara, nada acontece. Fiel:
`preload.cjs:450` + `registerOpenXournal` (`main.cjs:428`).
Oculto na prática porque os cadernos saíram para o Ambitus/Xournal
externo; ainda é um clique morto no menu.

### R2-10 (P2) — Triagem de defeito (`triage*`) ausente

`triageReport/OpenIssue` ausentes dos shims; chamadores
`src/triage.mjs:87,119`. Mesmo mecanismo do Proxy. Não li o
painel inteiro; efeito: o relatório não sai.

### R2-11 (P2) — `components` e `tutorContract` presentes-vazios sem log

`shim-boot.mjs:3151` `components: async () => ({})` — diferente do
Proxy, **nem loga**: a seção de versões no Sobre abre vazia
(`about-update.mjs:157` lê `rows||[]`). Fiel: `components.cjs`
(linhas Pi/OpenCode e estados). `shim-boot.mjs:3053`
`tutorContract: async () => []` — o painel de contrato nasce vazio
(`context-dock.mjs:227`) sem erro. Branch D29 não mesclada; nos
dois casos o stub presente é pior que o Proxy, porque some do
inventário de faltantes.

### R2-12 (P2) — i18n residual: Rust novo com erro cravado em pt

Decidido só para o chatpdf (`RESULTADO-B11-R4.md`, DECISÃO 1). O
`retomada.rs:198,234` ("Sem matéria ativa…", "Preencha onde
parei…") não tem decisão nem catálogo: na UI `en`, o toast sai
`resume.saveFailed` localizado com o motivo em pt. Fiel:
`err.resume.noCourse/empty` nos dois locales (`resume.cjs` via
`uiMsg`). Mesmo padrão, em grau menor, nos motivos de
`material_pdf.rs`/`promocao.rs` contra `err.material.*`. Some-se a
formatação de número: o fiel formata `{bytes:number}` por locale;
o porte imprime o inteiro cru.

### R2-13 (P2) — Dica offline do GeoGebra manda rodar script inexistente

`public/ggb.html:126`: "rode npm run geogebra:offline" — o porte
não tem esse script (nem o `scripts/geogebra-offline.mjs` fiel);
o caminho real hoje é o comando Rust sem chamador (GGB-04,
lacuna 1 declarada no seu RESULTADO). Texto morto na tela quando
o pack falta e a rede falha. Lacuna 2 já declarada lá; segue sem
dono de correção do texto.

### R2-14 (P2) — Promoção: cópia para o curso desiste na 200ª tentativa

`promocao.rs:23` `MAX_TENTATIVAS = 200` (com comentário "o
MAX_ATTEMPTS fiel") usado em `copiar_material_para_curso`
(`:459`). Fiel: `free-workspace-record.cjs:26` `MAX_ATTEMPTS =
500`, usado também na cópia (`free-workspace-materials.cjs:108`).
O laço de pastas do porte usa 500 (`:321`) — certo. Divergência
só após 200 colisões de nome na pasta do curso; o comentário está
errado.

### R2-15 (P2) — `estado.json` gravado sem atomicidade, por dois escritores

`casca_gravar_estado` (`lib.rs`) e `gravar_mini` (`janela.rs`)
usam `std::fs::write` direto (trunca-e-escreve) sobre o mesmo
arquivo, com relê-e-mescla de mini para não pisar um no outro.
Queda no meio da escrita corrompe o estado; o boot tolera
(`read_to_string` → defaults), então o sintoma é preferência
perdida em silêncio. Fiel: `writeStore` com tmp+rename
(`renderer-save-host.cjs`). Janela de corrida entre os dois
escritores existe, embora estreita (mini re-mescla o estado lido
do disco).

### R2-16 (P2) — Teto do material em bytes, fiel em caracteres + bytes

`material_pdf.rs:83` rejeita `markdown.len() > 262144` — `len()`
em Rust são **bytes**. Fiel: `material-pdf.cjs:64-65,193-195`
teto de caracteres (contagem JS) **e** teto de bytes de 4× esse
número. Texto acentuado legítimo entre 262144 bytes e 1 MiB é
aceito na fiel e recusado no porte, com a mensagem dizendo
"caracteres" contando bytes.

### R2-17 (P2, suspeito) — Concessão do chat-PDF e arquivo apagado

`chatpdf.rs` `entrada_concedida`: fora o casamento exato de
string, exige `canonicalize` dos dois lados conseguir resolver —
arquivo apagado entre anexar e enviar só casa se a grafia for
byte-idêntica. Fiel: `chat-pdf-grants.cjs` casa por NFC (string)
e depois pula o ilegível com motivo, sem derrubar o envio. Em
macOS (NFD em disco × NFC do diálogo) o porte pode recusar o
envio inteiro onde o fiel anexaria os demais. Não reproduzido em
execução; inferido da leitura.

### R2-18 (P2) — Estado documental × HEAD

O `ESTADO.md` marca como entregues fatias que este HEAD não tem
(R3, S1-followup, D23, editor P1/P2, Ambitus, D29) — sempre com
"fila de merge" ao lado, o que salva a honestidade, mas a lista
de merges que acompanha a encomenda desta revisão repetia essas
fatias como mescladas. Conferido por ancestralidade uma a uma
(§1). Some-se: backup/share, telefone, Ambitus-envio e instalar
OpenCode **não têm caixa** no `PARIDADE.md` — lacuna sem conta,
o que deixa a contagem mecânica (44 `[x]` / 8 `[~]` / 0 `[ ]`,
conferida) verde por construção.

## 4. Fechamentos da rodada 1, reprovados neste HEAD

| R1 | Estado agora | Prova curta |
|---|---|---|
| R1 (P0 fim do dia) | fechado | `retomada.rs` + shim; recusa grava primeiro, diálogo só fecha gravando (`src/main.mjs:138`) |
| R2 biblioteca | fechado | `biblioteca-shim.mjs:255-301` real (`c66c3e9` no histórico) |
| R3 backup/share | **aberto → R2-01** | branch `9913aa2` fora do HEAD |
| R4 attach PDF | fechado* | `chatpdf.rs`; *i18n → R2-12, NFC → R2-17 |
| R5 menu retraduzir | fechado | `config-metodos.mjs:406` → `shim-boot.mjs:1375` |
| R6 mini | fechado | `janela.rs` entrar/sair + `mini-shim.mjs` |
| R7 linkconfirm | fechado | `link-confirm-shim.mjs` + teste `r7` presentes |
| R8 mídia | fechado | `midia.rs` + teste de varredura (`imageCandidates` espelhado) |
| R9 quadro | fechado | `quadro-abrir-shim.mjs` + teste `r9` |
| R10 watchdog | fechado | `gravarEstadoComAviso` (`shim-boot.mjs:971`) + `registrarFalhaGravacao` (`apoio-shim.mjs:407`) |
| R11 noteCardSave | fechado | `b77c79c` no histórico do HEAD |
| R12 stubs | parcial → R2-01/03/04/05/07–11 | Proxy agora loga; 24 nomes seguem |
| R13/R14 provas `[x]` | não reprovadas | citações não rechecadas (§6) |
| R15 contagem PARIDADE | fechado | grep mecânico: 44/8/0 = texto |
| R16 defaults | fechado | teste `r16` rodado aqui: 4/4 |
| R17 literais mortos | fechado | sem literal morto no `deskReal` (grep) |

Revisão do editor: achado 1 (P0 concessões) fechado pela P0
mesclada; 2–6 → R2-02; 7 → R2-05 (tinta); 8–17 → R2-06.

## 5. Conferido e sem divergência

- Renderer byte-fiel (673 arquivos) e `casca.html` regenerado em
  dia — rodei os dois verificadores (§6).
- Escrita atômica (`gravar` tmp+rename) na loja do `estudo.rs`;
  `unwrap` de produção restantes
  são invariantes de protocolo com o chamador JS (mesma classe
  aceita na R1), e o `expect` do cadeado do Conferir virou
  `unwrap_or_else` (fecha o S2 da R12).
- Atalho global no Windows: re-registrar troca o handler no
  `HashMap` do plugin (`tauri-plugin-global-shortcut 2.4.1`,
  `register_internal`) — sem duplicação de disparo.
- `retomada.rs` × `resume.cjs` + `resume.bend`: caps, filtro de
  biblioteca antes do corte, `wholeNat` e tmp `.json.tmp`
  equivalentes; divergência só de idioma (R2-12).
- `chatpdf.rs` × host fiel: tetos 80 MB/100000 páginas, varredura
  `%PDF-x.y` nos 1024 bytes, ordem copiar-não-apagar em
  `autorizar` — equivalentes fora R2-12/R2-17.
- Promoção/diário × fiéis: plano imutável, verificação de
  conteúdo antes do rename, desfazer que recusa pasta alterada,
  journal inválido recusado — equivalentes fora R2-14.
- `midia.rs`: candidatos sob a raiz, `file://` com percentual,
  máx. 8 — espelho fiel lido.
- `material_pdf.rs`: paginação por `cm`, refs remapeadas, xref
  reconstruído — lido; prova visual nº37 registrada no D2/D3
  (não reprovada aqui). Divergência só R2-16.
- `ggb_pack.rs`: pin+hash antes de extrair, troca via vizinha,
  runtime só-cache — como declarado no GGB-04; falta chamador
  (declarado) e a dica da tela (R2-13).

## 6. Verificações executadas e não coberto

Executado nesta revisão (árvore sem `node_modules`, sem lançar app):

- `node scripts/verificar-fidelidade-renderer.mjs` → 673 ok.
- `node scripts/verificar-sintaxe.mjs` → 235 ok.
- `node scripts/gerar-shim-casca.mjs` → "shim inalterado"
  (`casca.html` em dia, árvore limpa depois).
- `node --test tests/casca-b11-r16-defaults.test.mjs` → 4/4.
- `node --test tests/casca-b11-r4-chatpdf.test.mjs` e
  `…-r2-biblioteca…` → falham só por `@tauri-apps/api` sem
  `node_modules` nesta árvore (erro de resolução, não de teste).
- Varredura mecânica `desk.*` (§1) e greps de `unwrap`/`catch`
  vazio/`SUMMA_NATIVO_*` em Rust+JS.

**Não coberto** (declarado, sem prova):

- Suíte npm completa (551) e cargo (166/0/1) do ESTADO — não
  reexecutadas; números aqui são de leitura.
- Comportamento em GUI/Windows/Linux (atalho Win lido, não
  exercitado; mini/openImage têm provas de etapas anteriores,
  não reprovadas).
- Citações de prova das caixas `[x]` do PARIDADE (R13/R14 da R1)
  — não rechecadas citação a citação.
- Achados 9, 10, 14, 15, 16 do editor P2 — não reprovados um a
  um neste HEAD (R2-06 é amostragem + referência à revisão).
- `triage.mjs` e o painel de backup por dentro (efeito descrito
  pelo primeiro TypeError provado).
- Scripts de captura/prova (`scripts/capturar-153-*.mjs`) lidos
  só por amostragem de env; nada além da costura declarada foi
  encontrado no grep, sem leitura linha a linha.

