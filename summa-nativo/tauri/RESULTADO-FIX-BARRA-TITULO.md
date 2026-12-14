# Fix da barra de título do macOS — faixa escura 45 nos dois temas

Base `19e4a07` (branch `t3/fix-barra-2`, worktree `fix-barra-2` no HD),
diff reaplicado e revisado linha a linha a partir da fatia anterior
(`fix-barra-titulo`, parada com dois agentes na mesma árvore e
descartada por decisão do Duet em 14/12). Só a janela principal do
porte Tauri no macOS; o tema do conteúdo web não muda. Medições fora
do repo em `/Volumes/Hd 1tb/summa-slices/barra2-base/` (binário do
bundle novo como `SummaTauriB6.app`, fotos), com runtimes isolados
dos harnesses existentes (`provar-tauri-g4.mjs`, guarda de
`isolamento-captura.mjs`): nenhum dado real foi aberto.

## Causa na fiel 1.5.3 (evidência no código)

A cor da faixa **não é definida no código** — é o padrão do Electron
no macOS (barra do sistema opaca, seguindo a aparência do sistema):

- `title-bar-host.cjs:21-24` — `usesOverlayTitleBar(platform, env)`
  devolve `false` no `darwin` (o overlay próprio é só Windows/Linux).
- `title-bar-host.cjs:33-35` — `titleBarOptions('darwin', {})`
  devolve `{}`: sem `titleBarStyle`, sem `titleBarOverlay`, sem
  `vibrancy`. O teste da própria ref trava isso em
  `tests/title-bar-host.test.mjs:17`.
- `main.cjs:181` — a janela principal nasce com
  `...titleBarOptions(process.platform, process.env)` (nada no
  macOS) e `backgroundColor` por tema (`#191919`/`#f7f7f7`), que no
  Electron pinta o fundo do **conteúdo**, não a faixa do sistema.
- `nativeTheme` aparece só para o ícone do Dock/janela;
  `themeSource`/`setAppearance` não aparecem no código da ref153
  fora de `node_modules`.

Leitura medida (varredura G4, sistema Dark): a faixa padrão segue a
aparência do sistema e aparece escura, 45,45,45, nos dois temas web,
ativa e inativa. O toggle do sistema para Light no G4 não foi
relido por nenhuma das engines naquela sessão, então "sempre 45"
está provado para a sessão Dark medida — o alvo desta fatia é essa
medição: 45 nos dois temas web.

## Evidência de campo do Devin (VM, divergente — registrada)

Na revisão de campo dele (`summa-nativo/fase-1/REVISAO-DEVIN-PARIDADE.md`,
commit `e8399f6`, VM macOS 26.6.2): no tema claro a barra nativa foi
branca dos dois lados; no escuro a **fiel manteve barra branca com
texto escuro** e o porte quase preta. Isso diverge da medição local
do G4 (fiel sempre 45,45,45, inclusive no escuro com o sistema
trocado para Light no ato). Leitura conjunta: a fiel não define a
cor no código; o que se vê dela depende da aparência do sistema/VM
no momento (Dark local → 45; na VM dele, aparentemente Light →
branca no tema escuro web). Esta fatia trava o porte para igualar a
medição local/G4 (45 nos dois temas web, sistema Dark e Light das
sessões medidas); se a fiel seguir o sistema em outra máquina, a
diferença residual é a do próprio SO, não uma cor definida pela
1.5.3. Fica registrado para o Duet decidir se o alvo deve ser
"45 sempre" ou "seguir a aparência do sistema como a fiel".

## Causa no porte (antes)

`tauri.conf.json` não declarava estilo de faixa, fundo nem tema de
janela, e o código não chamava `setAppearance` nem
`set_title_bar_style`. O default do Tauri (`TitleBarStyle::Visible`
com `fullsize_content_view=true`) fazia a faixa seguir o sistema e
a página — no claro saía branca e no escuro escura, seguindo o tema
web, como medido no G4.

## O que mudou

- `src-tauri/src/barra_titulo.rs`: `COR_BARRA_MACOS_ESCURA =
  (45,45,45)`, `barra_escura_fixa` (só `macos`/`darwin`),
  `altura_extra_da_moldura` e `aplicar_barra_escura_mac` — síncrono
  no `setup` (main thread), **antes** de `colocar_janela`: tira o
  `FullSizeContentView` via `styleMask`, pina
  `NSAppearanceNameDarkAqua` só na `NSWindow` principal e pinta o
  fundo da janela em 45,45,45. Windows/Linux e
  `SUMMA_SYSTEM_TITLEBAR=1` seguem como estavam. Testes unitários
  novos dos dois helpers.
- `src-tauri/src/lib.rs`: `delta_da_moldura` (altura física que a
  moldura soma ao conteúdo com a faixa opaca);
  `limites_logicos_da_janela` devolve a altura da **moldura** no
  macOS (o `getBounds` fiel); `colocar_janela` desconta a delta no
  `set_size` (conteúdo) em duas passadas forçando a divisão
  moldura/conteúdo logo após trocar o estilo.
- `src-tauri/src/janela.rs`: `entrar_no_mini`/`sair_do_mini`
  descontam a mesma delta (bounds de moldura → `set_size`).
- `tests/casca-fatia-janela.test.mjs`: o teste de geometria aceita
  o tamanho externo condicional do macOS.

Sem toque no CSS/renderizador fiel (`verify:fidelidade` abaixo) e
**sem tocar `casca_barra_menu`/`popup_menu_at`** (bug #3 da
varredura funcional do Devin, dono dele — conferido no diff).
Pelo caminho assíncrono do runtime a moldura crescia 32 pt depois
da colocação (medido na tentativa anterior); a aplicação síncrona
antes da colocação resolve.

## Medições antes e depois

Método G4: foto cheia da janela reduzida a `1400x891!`, fundo no
ponto `1000,30` (reduzido) e disco 1 no ponto `28,32` (cheio).

| Lado / tema | Fundo (1000,30 reduzido) | Disco 1 (28,32 cheio) |
| --- | --- | --- |
| Fiel, claro, ativa (G4, sistema Dark) | 45,45,45 | 144,144,144 |
| Fiel, escuro (G4, sistema Dark) | 45,45,45 | 133,133,133 |
| Porte antes, claro (sessão anterior, sistema Light) | 255,255,255 | 163,163,163 |
| Porte antes, escuro (sessão anterior, sistema Light) | 69,69,69 | 154,154,154 |
| Porte antes, claro (G4, sistema Dark) | 255,255,255 | 163,163,163 |
| Porte antes, escuro (G4, sistema Dark) | 22,22,22 | 134,134,134 |
| **Porte depois, claro (esta fatia)** | **45,45,45** | 144,144,144 |
| **Porte depois, escuro (esta fatia)** | **45,45,45** | 144,144,144 |

Depois medido em 14/12 com o bundle desta worktree
(`g4-config-leitores-{claro,escuro}.png` na base, 2380×1526 @2x =
moldura 1190×763, o mesmo tamanho externo das sessões G4 — a faixa
opaca não fez a moldura crescer). O disco sai 144 nos dois temas
(os 133 da fiel escura do G4 eram da sessão com sistema Dark;
nenhuma captura dos dois lados chegou ao estado frontmost pleno).

## Progresso

- reaplicação do diff revisado sobre a base `19e4a07` (âncoras no
  texto atual; o PR #18 do Devin já estava na base e não foi tocado).

## Testes (números reais desta worktree)

- `cargo test barra`: 10 passed (inclui `faixa_escura_fixa_so_no_macos_e_cor_45`
  e `altura_extra_da_moldura_e_a_diferenca_sem_negativo`).
- `npm test`: 729 pass / 0 fail. `verify:fidelidade`: ok, 673
  arquivos. `check`: sintaxe ok em 301 arquivos.
- Suíte completa de merge (bundle assinado usado nas capturas;
  janela/atualizador/cargo total) na árvore mesclada: a
  orquestradora roda no merge, como de costume.

## Limites declarados

- Só a janela principal; a lateral desanexada (`mesa-sidechat`)
  não foi travada nesta fatia.
- Nenhuma captura atingiu o app frontmost pleno (discos
  vermelho/amarelo/verde): mesmo limite de ambiente do G4; a
  medição vale para janela não-chave nos dois lados.
- A fiel não foi recapturada nesta sessão; os números da fiel são
  os do G4.
- Não medido: segundo monitor, tela cheia, redimensionamento.
  A aparência DarkAqua é só da `NSWindow`; o app e a página seguem
  seus temas (a página declara `color-scheme` por tema).
- Relacionado, fora desta fatia: o nome do bundle do porte
  ("Summa Nativo Tauri") difere do da fiel ("Summa") no menu do
  app — [~] próprio com correção junto desta barra (ver ESTADO).
