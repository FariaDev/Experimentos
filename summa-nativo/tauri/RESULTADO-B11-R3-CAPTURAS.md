# RESULTADO B.11 — par visual da R3 backup/share (capturas fiel × porte, dois temas)

Veredito (registrado, **sem flip de caixa nesta fatia**): **pares
provados nos dois temas** para os fluxos do escopo retomado — status/
painel, criar backup, lista de versões em Restaurar, verificar
(Conferir) e prévia de restauração — 5 etapas × 2 temas × 2 lados =
**20 fotos em 2382×1526 dos dois lados**, olhadas uma a uma. O painel
é **pixel-idêntico em layout e textos** nos dois lados; restam
divergências de chrome do SO/runtime e uma divergência de conteúdo na
prévia (materiais), detalhadas abaixo. Confirmar/aplicar restauração
e exportar/importar matéria ficaram **fora do escopo retomado** desta
fatia (limites abaixo). A nota R3 no PARIDADE continua **nota sem
caixa**; a virada é do orquestrador no merge.

Branch `t3/summa-b11-pares-visuais-backup`, base `932f5a9`
(`summa-nativo/fase-1`, R3 já mesclada), 12/12/2026. Nada de dado real
do Lucas: guarda de isolamento (`scripts/isolamento-captura.mjs`,
HOME/`--user-data-dir` temporários, aborta sem matéria sintética
visível) em **todo** lançamento, fiel e porte. Nenhum contato com
dado real ocorreu.

## O que esta fatia acrescentou

- **Sonda `backuppar`** (`casca-real/shim-boot.mjs:4612`
  `sondarProvaBackupPar`, dispatch `:4715`): com
  `SUMMA_NATIVO_LADO_PROVA=backuppar`, depois de provar a matéria
  sintética visível, abre o painel real, clica **Fazer backup
  agora**, abre Restaurar, clica **Conferir** e **Prévia** pelo DOM,
  registrando `etapa <nome> pronta` no log e pausando 10 s por etapa
  para a foto; guarda logada como `guarda sintetica visivel=`.
  Em produção não roda.
- **Allowlist Rust do modo** (`src-tauri/src/janela.rs:42` +
  `"backuppar"` em `src-tauri/src/lib.rs:1667`): sem isto
  `lado_prova_de` devolve `""` e a sonda nunca roda.
- **Roteiros do par** (`scripts/capturar-153-r3par.mjs` fiel via CDP
  com cliques reais; `scripts/provar-tauri-r3par.mjs` porte via
  sonda + gestos): destino de backup e pasta importada em
  `mkdtemp` sob `tmpdir()` — as guardas dos dois lados recusam
  destino dentro da raiz do app (fiel: `repoRoot = dirname(deskDir)`;
  porte: ancestrais do executável). `SUMMA_R3PAR_PARAR_APOS`
  (`previa|confirmar|picker1`) para etapas seguintes, não usadas
  nesta entrega; `SUMMA_R3PAR_BUNDLE_APP` para bundle próprio.
- **Bug real corrigido** (abaixo): `casca-real/backup-shim.mjs:258-261`.

## Pares (2382×1526 dos dois lados; `capturas-prova-b11r3par/`)

| Etapa | Claro fiel × porte | Escuro fiel × porte |
|---|---|---|
| painel (status) | `153-claro-r3-painel.png` × `tauri-claro-r3-painel.png` | `153-escuro-r3-painel.png` × `tauri-escuro-r3-painel.png` |
| criado | `153-claro-r3-criado.png` × `tauri-claro-r3-criado.png` | `153-escuro-r3-criado.png` × `tauri-escuro-r3-criado.png` |
| restaurar (lista) | `153-claro-r3-restaurar.png` × `tauri-claro-r3-restaurar.png` | `153-escuro-r3-restaurar.png` × `tauri-escuro-r3-restaurar.png` |
| verificar | `153-claro-r3-verificar.png` × `tauri-claro-r3-verificar.png` | `153-escuro-r3-verificar.png` × `tauri-escuro-r3-verificar.png` |
| prévia | `153-claro-r3-previa.png` × `tauri-claro-r3-previa.png` | `153-escuro-r3-previa.png` × `tauri-escuro-r3-previa.png` |

Leitura par a par: painel, criado, lista e verificar têm **mesmos
rótulos, valores (`24`/`30`/`10`, toggles desligados), botões e
mensagens de status** nos dois lados e temas. Nos dois lados o
verificar mostra **“Versão íntegra (12 arquivos).”** (claro; no
escuro fiel a corrida contou 13 arquivos — o runtime fiel grava um
arquivo a mais entre etapas, variação de execução, não de layout).

## Bug real achado pelo par (corrigido, com regressão)

Antes do fix, o **verificar do porte** caía sempre em
“Versão com problema:” vazia mesmo com a versão íntegra: o Rust
devolve `okay` (`casca_copia_conferir`) e o painel fiel lê
`result.ok`. Correção mínima no shim
(`casca-real/backup-shim.mjs:258-261`): devolve
`{...relatorio, ok: relatorio?.okay === true, snapshotId}`.
Regressão em `tests/casca-b11-r3-backup.test.mjs` (assert
`verificado.ok === true`). Não é mudança “para fotografar”: sem ela
o fluxo Conferir estava quebrado na tela do porte.

## Divergências observadas nos pares (não corrigidas nesta fatia)

1. **Prévia sem materiais no porte (conteúdo, dono: R3).** A prévia
   fiel lista “Materiais da versão (as pastas originais são
   preservadas): **Estudo (B.1)** · 1 arquivo” e a caixa “Usar as
   cópias restauradas (a pasta original não é tocada)”; a do porte
   não lista materiais nem essa caixa — só “Restaurar também minhas
   configurações e matérias”. Causa provável (inferência, não
   provada por sonda): o PDF sintético é tratado como binário
   excluído na captura do porte, deixando o grupo de materiais sem
   arquivos guardados. As contagens também diferem (fiel claro:
   10 substituído(s) · 2 novo(s) · 3 fora; porte: 11 · 1 · 2) por
   layout de runtime entre as execuções.
2. **Spinners nativos do WKWebView** nos inputs numéricos do porte
   (`24`/`30`/`10` com setinhas) × lisos no fiel — painel e criado,
   nos dois temas. Chrome do motor, não do renderer.
3. **Barra de título no tema escuro**: a fiel mantém a titlebar
   clara do SO; a do porte escurece junto.
4. **Fundo**: rótulo da sessão “Sessão de 12/12, 15:30” (fiel, hora
   da corrida) × “05:57” (porte, semente mesa-limpa); ids `snap-*`,
   horários e tamanhos (fiel 6.1–6.3 KB × porte 247 KB, 12 arquivos)
   diferem por execução/layout — esperado, registrado.
5. **Tooltip “Fechar”** visível sobre o × na foto `painel` dos dois
   lados (mouse parado no clique da sonda/roteiro) — artefato de
   captura, simétrico.

## Limites honestos

- **Confirmar/aplicar restauração, exportar e importar matéria**
  não foram fotografados: o escopo retomado delimitou status/lista,
  criar, verificar e prévia. Os roteiros já suportam as etapas
  seguintes (`SUMMA_R3PAR_PARAR_APOS=confirmar|picker1`; diálogo de
  confirmação nativa calibrado no fiel), sem uso nesta entrega. No
  rerun do tema escuro do porte, o roteiro parou **depois** da
  prévia esperando esse diálogo (30 s, exit 1) — as 5 fotos da
  etapa estavam íntegras e distintas (MD5 conferidos).
- A primeira corrida escura do porte gerou 5 fotos byte-idênticas
  (janela sem repaint entre etapas); refeita no mesmo turno, com
  hashes distintos e leitura foto a foto.
- Agentes paralelos reconstruíram o bundle do cache compartilhado
  sem a sonda durante a fatia; o porte foi fotografado de bundle
  próprio (`~/Library/Caches/summa-nativo/r3par-bundle.app`, apagado
  na limpeza) via `SUMMA_R3PAR_BUNDLE_APP`.

## Verificação

- `npm test` (saída em arquivo): **565/565, exit 0** — inclui
  `tests/casca-b11-r3pares.test.mjs` (sonda `backuppar`: dispatch
  exato, allowlist e artefato) e a regressão do verificar.
- `npm run verify:fidelidade`: **ok — 673 arquivos conferem com
  `desk/src` v1.5.3 (nenhum byte divergiu)**, exit 0.
- Tamanhos: todos os 20 PNGs conferidos em **2382×1526** (`sips`) e
  lidos um a um; hashes MD5 distintos dentro de cada lado/tema.
- Artefatos da prova (fotos, fonte isolada, bundle próprio) apagados
  ao fim; trava do `pesado.sh` livre provada na entrega.

