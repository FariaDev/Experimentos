# Recaptura final de Configurações pós-merge (recaptura-config-final)

Branch `t3/recaptura-config-final`, base `a598bad173d83e66cef4682b19c910e6cbbac408`
(fase-1 com `config-g4-layout` mesclado). Escopo: recaptura de evidência,
sem mudança de produto nem de harness — as 5 seções de Configurações
(Leitores, Abas, Recursos, Aparência, Pastas) nos dois temas, fiel 1.5.3 ×
porte Tauri, estado travado pt-BR, semente sintética "Estudo (B.1)".
Condição do Duet (15/12 14:18 BRT): os itens de Configurações só viram
`[x]` com esta recaptura mostrando **0 CAIXA acima de 1 px nos dois
temas** e revisão do Duet. `ESTADO.md`, `PARIDADE.md` e
`casca-real/src` intocados; `casca.html` não regenerado (nenhuma
mudança de shim).

## Progresso

- 2026-12-15 — leitura do pedido, `regras-comuns.md`, `REGRAS.md` e
  `RESULTADO-CONFIG-G4-LAYOUT.md`; bundle e diff e284511×a598bad
  conferidos (só docs de fase-1); cópia do bundle para base própria
  com md5 e `codesign --verify` conferidos.
- 2026-12-15 — recaptura dos 10 pares (5 seções × 2 temas) com
  viewport casado em todos: **0 falhas em todos**, 0 CAIXA acima de
  1 px, 0 nas demais classes; 4 avisos METRICA (2 por tema em
  Leitores, serialização de `font-size`, como na fatia anterior).
- 2026-12-15 — densidade provada em Padrão (sem seed) nos despejos e
  nas fotos; diálogo provado aberto nos 20 despejos; gates verdes;
  limpeza das bases próprias; commits locais a seguir (sem push).

## Método

- **Bundle**: cópia de
  `/Volumes/Hd 1tb/summa-slices/orq3/suite-config-g4-layout-e284511.log.app/Summa.app`
  para `$HOME/Library/Caches/summa-nativo/recaptura-config-final-prova/SummaTauriB6.app`
  (nunca `/Applications`). Binário `Contents/MacOS/summa-nativo-tauri`,
  MD5 `c26c95f4547ccf4f87183630c555aeda` (igual ao esperado e igual na
  cópia); `codesign --verify --deep --strict` ok (autoridade
  "Learning Canvas Code Signing"). `git diff e284511 a598bad` em
  código (`src`, `casca-real`, `casca.html`, `scripts`) é **vazio** —
  a base mesclada difere do bundle só em
  `summa-nativo/fase-1/ESTADO.md` e `PARIDADE.md`. Nenhum build foi
  refeito (`pesado.sh` não foi acionado nesta fatia).
- **Semente/estado**: sintética pt-BR "Estudo (B.1)" semeada pela
  fiel (`capturar-153-b6.mjs`, tema travado por par) e reutilizada
  pelo porte via `B6_SEED_ORIGEM` (espelho `desk.json` →
  `estado.json`, `uiLanguage: pt-BR`). Todo lançamento por
  `scripts/isolamento-captura.mjs` (`lancarAppIsolado`), base
  temporária própria; nenhum dado real foi tocado.
- **Janela travada**: `janela-limites.json`
  `{"x":40,"y":50,"width":1191,"height":763}` pré-escrito na semente
  da fiel (mecanismo F1, como em `RESULTADO-RECAPTURA-ISOLADA.md`);
  o porte copia a semente. O viewport interno ainda oscila
  1190–1192 × 731 entre corridas nos dois motores; cada par final
  casou o viewport entre fiel e porte (tabela abaixo). Sem par
  casado não há veredito — os pares foram repetidos até casar.
- **Fiel**: `B6_BASE=<base> ESTRUTURA_SAIDA=<dest>/fiel-config-<secao>-<tema>.json
  node scripts/capturar-153-b6.mjs <tema> pt <dest>/fiel-config-<secao>-<tema>.png <rotulo>`
  (CDP; abre o diálogo com ⌘, real HID e, se ele não pegar, com o
  fallback `KeyboardEvent` do próprio harness — usado em
  leitores/claro: log `settings-dialog aberto após ⌘, real: false`
  seguido de `settings-dialog aberto com ⌘,`; despejo de 1296
  linhas com o diálogo, não só a mesa).
- **Porte**: `B6_BASE=<base> B6_SEED_ORIGEM=<base>/runtime153-b6-<tema>-pt
  SUMMA_NATIVO_LADO_PROVA=estrutura node scripts/provar-tauri-g4.mjs config <tema> <secao>`.
  Nesta recaptura o ⌘, (keycode 43) do harness **abriu o diálogo
  nas 10 corridas válidas** (despejos de 1291–1356 linhas com as
  linhas do diálogo, contra ~199 de uma captura só da mesa); nenhum
  caminho alternativo (engrenagem/menu) precisou ser usado e nenhum
  ajuste de harness foi necessário.
- **Decodificação/comparação**: `estrutural-do-log.mjs` sobre
  `<DIR_PORTE>/ggb-kept/sonda-estrutura.kept.json` (recusa locale
  ≠ pt) e `estrutural-comparar.mjs` com
  `ESTRUTURA_ESCOPO=body>dialog:nth-of-type(8)>form:nth-of-type(1)>div:nth-of-type(1)>section:nth-of-type(N)`
  (N=2 Leitores, 3 Abas, 4 Recursos, 5 Aparência, 6 Pastas), bases
  isoladas normalizadas. O comparador só emite `CAIXA` quando algum
  delta passa da tolerância de 1 px (`toleranciaPx ?? 1` em
  `scripts/estrutural.mjs`), então `falhas: 0` equivale a
  **0 CAIXA acima de 1 px**.
- **Prova de diálogo aberto**: nos 20 despejos (fiel e porte × 10
  pares) o `h3` da seção está presente no escopo —
  Leitores/Abas/"Recursos da mesa"/"Aparência e avisos"/
  "Pastas e programas" (registrado por par em
  `capturas-recaptura-config-final/resumo.json`,
  `dialogoAbertoFiel/dialogoAbertoPorte: true`). As fotos conferem:
  Aparência nos dois temas, Recursos claro (2ª corrida) e Pastas
  escuro foram lidas por imagem.
- **Repetição registrada**: recursos/claro falhou na 1ª corrida do
  porte — o clique HID na seção se perdeu (foto mostrava Matérias
  aberta; 70 `FALTA-NO-PORTE` da seção 4). O porte foi repetido sem
  mudar produto nem harness e fechou 0 na 2ª corrida, com o mesmo
  despejo da fiel. A 1ª foto não foi guardada como artefato (foi
  sobrescrita pela 2ª no mesmo caminho).

## Resultado por seção × tema

"Antes" é o número da fatia `config-g4-layout` (antes das regras de
altura/densidade, medido nos despejos travados das fatias
anteriores); "depois" é a recaptura final pós-merge desta fatia.
Nesta recaptura, TEXTO/ATTR/ESTILO/FALTA/SOBRA/ERROVISIVEL = 0 e
CAIXA (>1 px) = 0 nas 5 seções × 2 temas.

| seção | antes (config-g4-layout) | depois claro | depois escuro |
|---|---|---|---|
| Leitores | 45 (43 CAIXA + 2 de grafia) | **0** (2 avisos METRICA) | **0** (2 avisos METRICA) |
| Abas | 22 CAIXA | **0** | **0** |
| Recursos | 64 CAIXA | **0** | **0** |
| Aparência | 103 CAIXA + 111 no par (8 ESTILO) | **0** | **0** |
| Pastas | 66 CAIXA | **0** | **0** |

Viewports internos (fiel × porte) e linhas dos despejos, por par:

| seção/tema | viewport fiel×porte | linhas fiel/porte |
|---|---|---|
| leitores/claro | 1191×731 × 1191×731 | 1296/1297 |
| abas/claro | 1190×731 × 1190×731 | 1290/1310 |
| recursos/claro | 1191×731 × 1191×731 | 1318/1319 |
| aparencia/claro | 1192×731 × 1192×731 | 1590/1356 |
| pastas/claro | 1191×731 × 1191×731 | 1326/1327 |
| leitores/escuro | 1190×731 × 1190×731 | 1296/1297 |
| abas/escuro | 1190×731 × 1190×731 | 1290/1291 |
| recursos/escuro | 1190×731 × 1190×731 | 1318/1319 |
| aparencia/escuro | 1190×731 × 1190×731 | 1355/1356 |
| pastas/escuro | 1190×731 × 1190×731 | 1326/1327 |

Os 2 avisos de métrica por tema em Leitores são os mesmos da fatia
anterior: serialização de `font-size` (10.8333px fiel ×
10.833333px porte) em dois `<small>` da seção, com texto e caixa do
pai iguais — aviso, não falha. Totais desta recaptura: 10 pares,
**0 falhas, 0 CAIXA acima de 1 px, 4 avisos**.

### Densidade: Padrão, sem seed

A fatia `config-g4-layout` removeu o seed de `mesa.density` do boot
(commit `1b1bdc4`): o produto não grava a chave e o `density.mjs`
fiel canoniza ausência como `padrao`. Nesta recaptura, com o store
isolado por base (`SUMMA_NATIVO_CASCA_DIR` → `profile_identifier`),
os 10 despejos do porte têm `body` **sem classe `dense`** (attrs
`{}` — registrado como `porteBodySemDense: true` em todos os pares
do `resumo.json`), e as fotos da seção Aparência nos dois temas
mostram o segmento **Padrão** selecionado e Compacta não
selecionada, com o espaçamento padrão entre linhas. Nenhuma escrita
de densidade foi feita pelo harness nesta fatia.

## Testes e gates

`node_modules` instalado nesta worktree com `npm ci
--ignore-scripts` (lockfile intacto; `git status` limpo fora dos
artefatos desta fatia). Saídas reais:

- Adjacentes pedidos: `node --test tests/casca-config-g4-layout.test.mjs
  tests/guardas-ci.test.mjs tests/casca-estrutural.test.mjs` →
  **49 pass / 0 fail**.
- Conjunto da fatia anterior (config/shim/altura/matérias +
  guardas + estrutural + isolamento): 11 arquivos →
  **109 pass / 0 fail / 1 skip** (110 testes).
- `npm run check` → sintaxe ok em **334 arquivos**.
- `npm run verify:fidelidade` → ok, **673 arquivos** conferem com
  `desk/src` v1.5.3 (`casca-real/src` intocado).

Suíte completa não roda no Mac (fica para o CI, como nas demais
fatias); aqui só os adjacentes acima, `check` e
`verify:fidelidade`. Nenhum teste novo: esta fatia não muda
produto nem harness.

## Artefatos

`summa-nativo/tauri/capturas-recaptura-config-final/` (commit
`a34dc555c734f39e7b36897e57bbfdcb504b338c`, 50 arquivos):

- `fiel-config-<secao>-<tema>.json` / `.png` e
  `porte-config-<secao>-<tema>.json` / `.png` — 10 pares completos
  (despejos estruturais pt-BR e fotos da janela dos dois lados).
- `config-<secao>-<tema>-estrutural.txt` — relatório do comparador
  por par (todos com `falhas: 0`).
- `resumo.json` — registro por par: viewport dos dois lados,
  linhas, locale, classes de falha, CAIXA >1 px, avisos, prova de
  diálogo aberto, `body` sem `dense`, bundle/md5 e método.

Commit desta fatia: os artefatos vão em
`a34dc555c734f39e7b36897e57bbfdcb504b338c` e este RESULTADO no
commit seguinte da branch `t3/recaptura-config-final` (sem push).

## Lacunas

- **`[~]` dx de 1–2 px nas seções que rolam — para o Lucas.**
  Nesta recaptura o resíduo **não apareceu**: com o viewport casado
  entre os lados, Aparência/Pastas/Recursos fecharam 0 CAIXA nos
  dois temas. O mecanismo medido na fatia anterior continua: a
  reserva de barra de rolagem difere por motor (11 px no Chromium ×
  13 px no WebKit) e o viewport interno oscila ±1–2 px entre
  corridas nos dois lados (1190–1192 aqui, com a mesma trava
  `janela-limites.json` 1191×763); quando os lados desencontram
  1 px, os controles ancorados à direita somam os deltas e podem
  fechar dx=2. Não há alavanca CSS limpa na WKWebView
  (`::-webkit-scrollbar{width}` inerte, medido na fatia anterior) e
  compensar com padding seria número mágico dependente da máquina —
  não foi tentado. Fica a decisão: aceitar o método de par com
  viewport casado (repetir até casar, como aqui) ou travar o lado
  fiel por emulação de viewport no harness.
- **Fragilidade intermitente dos gestos HID**: o clique de seção do
  porte se perdeu 1 vez em 11 corridas (recursos/claro, repetido com
  sucesso) e o ⌘, real da fiel não abriu em 1 de 10 (o fallback do
  próprio `capturar-153-b6.mjs` cobriu). O ⌘, do porte abriu nas 10
  válidas desta vez — a falha de abertura registrada ao fim da
  fatia `config-g4-layout` não se repetiu, mas o gesto continua sem
  confirmação no harness do porte (sem verificação de diálogo
  aberto antes da foto). Fora do escopo mexer agora; registrado
  para eventual endurecimento do `provar-tauri-g4.mjs`.
- **Fora do escopo**: o fundo/mesa atrás do diálogo não foi medido
  (escopo só na seção, como na fatia anterior); a contagem de
  linhas da fiel difere da do porte fora do escopo (ex.: Aparência
  claro 1590 × 1356) sem afetar a seção comparada.
- **Limpeza**: nenhum app da captura vivo ao fim (conferido com
  `ps`); os `opencode serve` presentes são anteriores à fatia ou
  filhos do T3 Code — não foram tocados. A base de prova
  (`recaptura-config-final-prova`) e as 11 bases isoladas do porte
  (`iso-provar-tauri-g4-*` dos logs desta fatia) foram apagadas.
  Restam no cache as bases `iso-capturar-153-b6-*` das corridas da
  fiel e stores WebKit em `~/Library/WebKit/dev.fariaexperiments.summa-nativo-tauri/`
  (perfil isolado por base, só dados sintéticos): não foram apagados
  por não serem atribuíveis só a esta fatia — outra fatia rodava em
  paralelo na mesma máquina (bases `iso-provar-tauri-b7-*` ativas
  entre 14:32–14:33). Nada de dado real em qualquer uma delas.
- **Disco**: livre em `/` ao fim: 53.886.136 KiB (≥ 28.311.896
  exigidos); `uptime` 4,23 (1 min) na última checagem.
