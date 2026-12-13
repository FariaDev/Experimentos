# RESULTADO B11 — D23 pré-merge 2: host do celular sobre a `aeff152`

Pré-merge 2 da fatia B.11 D23 (phonepop: host do celular sobre a
`932f5a9` + capturas do par fiel×porte, repreparada sobre a
`d6a2642`) sobre o tip atual da fase 1, `aeff152` (inclui Docs
FECHADO), na worktree `/Volumes/Hd 1tb/summa-slices/d23-pre2`,
branch `t3/b11-d23-pre2`. Merge da vencedora do repreparo 2,
`6b680eb526602b627ef8b171d06377b771f9ef9b` (branch
`t3/b11-d23-reprep2` sobre `d6a2642`; commits `6ff4b5b`,
`768138f`, `d89d5b9`, `b97d3ce`, `6f81c3d`, `326bada`, `f64da85`,
`6b680eb`), sobre
`aeff152a3a9dfa465102b44940787eeb6de981e1`, com base comum exata
`d6a26426969a52992aa72c87ea78d0f5ade79d93` dos dois lados. Merge
commit `35694df86458fd0ca4d7575a782ffc75f954a1bb`
(`git merge --no-ff 6b680eb`, pais exatamente `aeff152` e
`6b680eb`); este RESULTADO entra no commit seguinte (tip final
da branch). Sem push, sem trailer, sem launch de app.
`ESTADO.md` intocado pelo merge (fora do diff do merge contra o
primeiro pai). Decisões e limites verbatim do RESULTADO da
reprep2 (`RESULTADO-B11-D23-REPREP2.md`, `6b680eb`) — nada
reaberto aqui.

**Veredito:** união conferida nos dois sentidos em todos os
arquivos comuns à base `d6a2642`; arquivos próprios da fatia
byte-idênticos à vencedora; suíte npm verde nesta árvore (ver
Provas).

## Mapa de conflitos

Sobreposição entre os dois lados desde `d6a2642`: 11 arquivos
com conflito textual (`casca.html`, `casca-real/shim-boot.mjs`,
`scripts/gerar-shim-casca.mjs`, `src-tauri/src/janela.rs`,
`src-tauri/src/lib.rs`, os testes `casca-b11-attachpar`,
`casca-b11-exportwhere`, `casca-b11-fatia15`,
`casca-b11-followpar`, `casca-b11-openimage` e
`casca-r12-followup`), mais 3 auto-merges conferidos
(`PARIDADE.md`, `Cargo.toml`, `Cargo.lock`) e 1 ajuste sem
conflito (`casca-b11-r3pares.test.mjs`, item 5). Resolução em
união em todos, conferida nos dois sentidos
(mesclado-versus-`aeff152` = só os acréscimos da fatia;
mesclado-versus-`6b680eb` = só os acréscimos da fase 1):

1. **`casca.html` (conflito)** — arquivo gerado, nunca editado à
   mão: `git checkout --ours` (versão de `aeff152`) +
   `node scripts/gerar-shim-casca.mjs` a partir das fontes
   mescladas. CSP em cadeia:
   `sha256-NVUtDmBT8esCLRfX6J044RNHoIx3kQyjioKo04YSJEE=` (base
   `aeff152`) →
   `sha256-suZ6senMI8kBm/XtluByHMfT8/sdjiC1kvKPU8rCD/U=`
   (mesclado), 3 ocorrências. Segunda passagem do gerador:
   `shim inalterado` (idempotente com o hash novo). A casca
   regerada contém os dois lados: a sonda `sondarProvaPhonePop`
   e o `phone-shim` da fatia, e a sonda `sondarProvaBackupPar`
   e os módulos da fase 1 (Ambitus, atualizador).
2. **`casca-real/shim-boot.mjs` (conflito, 1 hunk)** — os dois
   lados inseriram uma sonda no mesmo ponto, depois de
   `sondarProvaHistPar` e antes do despacho: a fase 1 inseriu
   `sondarProvaBackupPar` (par visual R3) e a fatia inseriu
   `sondarProvaPhonePop` (capturas D23). Resolução em união:
   ficam as **duas** funções completas, cada uma fechada, em
   sequência (BackupPar, depois PhonePop); o despacho, que já
   auto-mergeara, chama as duas (`modo === 'backuppar'` e
   `modo === 'phonepop'`), sem perder nenhuma sonda da mainline
   (attachpar/fimpar/histpar/notapar/notaguard/openimagepar).
   Mesclado-versus-`aeff152` = exatamente os 71 acréscimos da
   fatia em `d6a2642..6b680eb` (import do `phone-shim`, ouvintes
   do phone, a sonda e o ramo do despacho) — nada mais.
3. **`scripts/gerar-shim-casca.mjs` (conflito, 1 linha)** — a
   regex que remove os imports dos módulos embutidos ganhou os
   dois lados ao fim: `ambitus-png|ambitus-shim|ambitus-rotas|
   atualizador-componentes-shim` (fase 1) e `phone-shim`
   (fatia). A lista `MODULOS_EMBUTIDOS` já auto-mergeara com os
   dois lados (`phone-shim.mjs` após `link-confirm-shim.mjs`).
4. **`src-tauri/src/janela.rs` / `src-tauri/src/lib.rs`
   (conflito, 1 trecho cada)** — allowlist `lado_prova_de` por
   união: `... | "attachparimg" | "backuppar" | "phonepop"` —
   `phonepop` e `backuppar` ao fim os dois, `phonepop` por
   último (o teste do phone exige /\| "phonepop"\)/ colado no
   fecho). A lista do teste de costura inerte em `lib.rs`
   ganhou os dois modos na mesma ordem. Os comandos dos dois
   lados estão presentes: `mod phone`, o `manage` do
   `PhoneEstado` e `casca_phone_start/stop/status` da fatia,
   com `mod ambitus`, `ggb_consentimento`, `sobre`, `vista` e
   os seus comandos da fase 1. O doc de `janela.rs` lista os
   dois modos ao fim e cita o popover do celular.
5. **Regexes da allowlist nos testes** — nos 5 arquivos
   conflitados (`attachpar`, `exportwhere`, `fatia15`,
   `followpar`, `openimage`), a regex do lado da fase 1 (que
   terminava em `( \| "backuppar")?`) ganhou
   `( \| "phonepop")?` opcional ao fim, antes do `\)` — mesmo
   padrão da reprep2. O mesmo acréscimo foi aplicado, sem
   conflito textual, em `casca-b11-r3pares.test.mjs`
   (/\| "backuppar"( \| "phonepop")?\)/): sem ele, a regex do
   `backuppar` colada no `)` quebraria com o `phonepop` depois
   dele na allowlist.
6. **`casca-r12-followup.test.mjs` (conflito, 1 trecho)** —
   união das duas remoções da lista "ouvintes sem produtor": a
   fase 1 retirou `onAmbitusPage`/`onAmbitusPageThumb` (ponte
   Ambitus GUI REAL) e a fatia retirou `onPhoneEvent` (canal
   `phone-event` do host D23 REAL); sobra só `onTutorMaterial`,
   com o comentário dos dois lados. O fake do invoke e os logs
   `REAL desk.phone*` da fatia (`f64da85`) mesclado-versus-
   `aeff152` conferem sem perda.
7. **`PARIDADE.md` (auto-merge limpo, só notas)** —
   mesclado-versus-`aeff152` = só as notas datadas da fatia
   (host do celular, preparação sobre a `932f5a9` e prova
   visual de 2026-12-12 propondo fechar o item). Nenhuma caixa
   tocada: conferido no diff, nenhum `[x]`/`[ ]`/`[~]` novo ou
   alterado — a nota segue proposta sem virar caixa, como na
   vencedora; a marca é da orquestradora no merge.
8. **`Cargo.toml`/`Cargo.lock` (auto-merge, conferido no
   `.toml`)** — dependências da fatia (`getrandom`, `base64`,
   `if-addrs`, com o comentário D23) somadas às da base sem
   perda. O `Cargo.lock` mesclado só se confirma na suíte
   cargo do merge (pendente abaixo).

**Arquivos próprios da fatia byte-idênticos à vencedora** (diff
de 0 linhas contra `6b680eb` em cada um, conferido arquivo a
arquivo): `casca-real/phone-shim.mjs`,
`src-tauri/src/phone.rs`, `src-tauri/src/phone/imagem.rs`,
`src-tauri/src/phone/pagina.rs`, `src-tauri/src/phone/qr.rs`,
`src-tauri/src/phone/rede.rs`,
`tests/casca-b11-phone.test.mjs`,
`scripts/capturar-153-b11d23phone.mjs`,
`scripts/provar-tauri-b11d23phone.mjs`,
`RESULTADO-B11-PHONE.md`, `RESULTADO-B11-D23-CAPTURAS.md`,
`RESULTADO-B11-D23-REPREP2.md` e os 8 PNGs de
`capturas-prova-b11d23phone/`.

## Provas (saídas reais desta árvore, todas exit 0)

Todas com `npm_config_cache=/Volumes/Hd 1tb/summa-slices/d23-pre2/.npm-cache`,
na worktree `d23-pre2`, sobre o merge `35694df`:

- `npm ci`: ok (45 pacotes adicionados, 0 vulnerabilidades).
- `npm test`: 665 pass, 0 fail (8 suites).
- `npm run verify:fidelidade`: ok — 673 arquivos conferem.
- `npm run check`: ok, sintaxe em 273 arquivos.
- `npm run test:parity`: ok — 3 verificadores de paridade.
- `npm run test:proof`: ok — ALL PROOFS CHECK (77 módulos
  vendored, 75 artefatos conferidos).

## Pendências (declaradas, sem execução nesta fatia)

- **Cargo não rodado** (proibido aqui: `target-tauri`
  compartilhado e trava `pesado.sh`): os testes Rust dos dois
  lados — incluindo os 14 testes do `phone` da reprep2 e o
  `Cargo.lock` mesclado — seguem para a suíte completa do
  merge da orquestradora.
- **`test:janela` e `test:atualizador` não rodados**
  (proibidos aqui): pendentes da suíte do merge. Nenhum app
  foi lançado.

## Limites herdados (verbatim da reprep2)

1. **A fase página roda em loopback nos dois lados** (hairpin
   LAN→LAN inalcançável neste Mac; popover/QR com o en0 real).
2. **O rótulo da sessão difere entre os lados** (fiel: horário do
   boot real; porte: semente sintética).
3. **Sem celular físico nem câmera real**: página em navegador
   headless na mesma máquina; QR conferido visualmente, não
   escaneado; o fluxo de upload foi provado pelos testes HTTP da D23.
4. **O macOS pode mostrar o diálogo de firewall** no endereço LAN;
   a foto por janela (`screencapture -l`) não o inclui.

`ESTADO.md` não foi tocado. Sem push.
