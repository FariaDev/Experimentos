# Varredura estrutural G4 — sistema, diálogos e cromo (14/12/2026)

Base `fad602b` (branch `t3/varredura-g4-sistema`, worktree
`varredura-g4-sistema`). Só captura, comparação e proposta: nenhuma
correção de produto foi implementada. Base de trabalho fora do repo:
`/Volumes/Hd 1tb/summa-slices/g4-sistema-base/` (binário do porte
copiado do `b6-base-varredura`, MD5 do executável
`fbea986d7ce3fc6f90ffe97a706fb843`, idêntico nos dois lugares).
Fiel lida de `/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153`
(1.5.3, Electron do próprio `node_modules` da ref). Nada foi escrito
em `fase-1`, `~/Developer/summa` ou no repo remoto; sem `npm ci`
(prescindível: os harnesses usam só stdlib do Node, swift e magick);
sem Cargo (binário provado reusado); sem push.

## Inventário do grupo

| Tela | Como abriu (dos dois lados) | Escopo do relatório |
|---|---|---|
| Setup virgem (Boas-vindas) | Runtime vazio, `1200x700`, idioma pt-BR forçado, clique no tema do assistente | `body>section:nth-of-type(1)` (só o assistente; a mesa atrás é estado de fundo) |
| Configurações › Leitores | `⌘,` + clique na seção (fiel: CDP; porte: gestos por fração medida do despejo) | `body>dialog:nth-of-type(8)` |
| Configurações › Abas | idem | idem |
| Configurações › Recursos da mesa | idem | idem |
| Configurações › Aparência e avisos | idem | idem |
| Configurações › Pastas e programas | idem | idem |
| Paleta de comandos (`⌘K`) | ⌘K real por gestos nos dois lados (porte escuro: botão Buscar… da barra, `G4_PALETA_CLIQUE=1`, após 2 perdas do ⌘K) | backdrop da paleta: `body>div:nth-of-type(4)` nos dois lados; no escuro o porte é `div:nth-of-type(5)` (comparado com escopo por lado, ver Método) |
| Diálogo de backup ("Backup e compartilhar") | Menu Estudar › Backup (fiel: clique DOM via CDP; porte: dois cliques por gestos, frações medidas na foto) | `body>dialog:nth-of-type(16)` |
| Notas de versão ("Novidades") | Semente com `releaseNotesSeen='1.4.0'` dos dois lados | `body>dialog:nth-of-type(16)` |
| Sobre/atualização | **Não alcançado** (limite abaixo) | — |

Matérias não foi repetida: o par já existe na galeria
(`configuracoes-*`, varredura anterior sobre `97feb70`).

## Método (estado travado)

- **Mesma semente dos dois lados.** Configurações/paleta/backup/
  novidades/sobre: a fiel semeia o runtime (matéria sintética
  `Estudo (B.1)`, sessão de conversa criada pelo host da fiel) e o
  porte copia esse runtime inteiro, com o espelho
  `desk.json → estado.json` (`theme` do par, `uiLanguage: 'pt-BR'`).
  Virgem: runtime vazio de cada lado, só com o bounds `1200x700`.
- **Locale pt-BR recusando `≠pt`.** Fiel: `-AppleLanguages (pt-BR)`,
  `LANG/LC_ALL=pt_BR.UTF-8`, `--lang=pt-BR` (G4/virgem); o despejo
  estrutural recusa (exit ≠ 0) se `locale` não começar com `pt`
  (trava análoga à do b6, agora também em `capturar-153-virgem.mjs`
  e `capturar-153-g4.mjs`). Porte: `ARGV_LANGUAGES=pt-BR` +
  `uiLanguage: 'pt-BR'` no espelho; a sonda recusa `≠pt` no
  decodificador (`estrutural-do-log.mjs`). Todos os pares publicados
  têm `locale=pt-BR` dos dois lados.
- **Mesmo tamanho e tema.** Janela padrão dos dois lados na mesma
  tela (`1191–1192 x 763` pontos nas capturas de mesa/config;
  `1200x700` no virgem), tema claro/escuro semeado pelo par.
  Geometria (`janela.swift`) registrada nos logs de cada corrida.
- **Foco travado no ato da foto.** Os harnesses resolvem a janela
  e só então ativam o app (`ativar-app.swift`) imediatamente antes
  do `screencapture -l`, dos dois lados (ver Cromo para o que isso
  muda e o que não muda nos pixels). Após o clique de seção na
  fiel (CDP), o foco volta ao campo de busca, como no porte
  clicado por gestos — sem essa trava a foto da fiel ganhava o
  anel `:focus-visible` no botão da seção (medido na 1ª corrida de
  Leitores e corrigido no harness).
- **Despejo estrutural.** Porte: sonda `estrutura`
  (`SUMMA_NATIVO_LADO_PROVA=estrutura`), que grava em
  `<runtime>/ggb-kept/sonda-estrutura.kept.json` e loga
  `desk.estrutura "fim"` no `desk.log`; decodificada por
  `estrutural-do-log.mjs` (recusa `≠pt`). Fiel: mesma fonte da
  sonda avaliada via CDP (`extrairFonteDespejo`). Comparação por
  `estrutural-comparar.mjs` com `ESTRUTURA_ESCOPO` declarado por
  tela (tabela acima) e bases normalizadas (runtime da fiel ×
  runtime isolado do porte). Exceção declarada: na paleta escura o
  backdrop é `div:nth-of-type(4)` na fiel e `div:nth-of-type(5)`
  no porte (div de fundo a mais na árvore do porte); o relatório
  `paleta-escuro-estrutural.txt` foi gerado com escopo por lado
  reusando as mesmas funções do comparador
  (`filtrarEscopo`/`compararEstruturas`/`normalizarColecao` de
  `estrutural.mjs`, driver `compare-g4.mjs` na base) — os dois
  prefixos estão escritos no cabeçalho do relatório.
- **Fotos.** `screencapture -l` da janela, reduzidas a `1400x891!`
  com diff `difference ×4` pelo método da galeria existente
  (`gerar-galeria-paridade.sh`). As fotos em resolução cheia
  ficam na base (`/Volumes/Hd 1tb/summa-slices/g4-sistema-base/g4-*.png`).
- **Driver.** `driver-g4.py` (na base) roda fiel e porte em
  sequência por par, decodifica, compara com o escopo da tela e
  imprime o resumo; `publish-g4.py` (na base) monta a galeria.
  Comandos por par (exemplo Leitores claro):
  `B6_BASE=<base> ESTRUTURA_SAIDA=<base>/g4-config-leitores-claro-fiel.json node scripts/capturar-153-b6.mjs claro pt <destino.png> "Leitores"` e
  `B6_BASE=<base> B6_SEED_ORIGEM=<base>/runtime153-b6-claro-pt SUMMA_NATIVO_LADO_PROVA=estrutura node scripts/provar-tauri-g4.mjs config claro leitores`.

## Resultados por tela

Contagens são as dos relatórios da galeria (`<tela>-<tema>-estrutural.txt`,
formato `CAIXA/TEXTO/ATTR/ESTILO/FALTA/SOBRA`). AE é o
`magick compare -metric AE` dos pares já reduzidos (não entra em
veredito). Diffs visíveis lidos nas fotos, sem veredito por %.

### Setup virgem — 5 (claro) / 4 (escuro) falhas no escopo do assistente

Estrutural: `2 ESTILO` de serialização `oklab(...)` do fundo do
botão selecionado (Chromium escreve casas decimais a mais que o
WebKit), `2 SOBRA` no porte (`mask/clippath` internos do SVG do
hero, que o despejo da fiel omite), `1 ESTILO` no claro (fundo do
cartão Violeta `rgb(232,232,232)` na fiel × transparente no porte:
é o `:hover` da posição do cursor na foto da fiel, onde o cartão
Violeta aparece preenchido de cinza claro e no porte branco).
Zero `CAIXA/TEXTO/ATTR` no escopo. Visível nas fotos: igual nos
textos, cartões e seleção de tema/idioma; a barra de título difere
(ver Cromo). O despejo do porte só valeu depois de antecipar o
clique do tema no harness do virgem (com a espera de 5 s ele
despejava antes do clique — "Sistema" no despejo, tema já clicado
na foto; medido nas duas primeiras corridas).

**Veredito proposto: IGUAL com ressalvas de estado (hover do
cursor na fiel; serialização de cor e defs de SVG entre motores).**

### Configurações › Leitores — 45 / 45 falhas (43 CAIXA + 2 ESTILO oklab)

Estrutural: zero `TEXTO/ATTR`. A `CAIXA` é deriva acumulada a
partir do `legend` do fieldset (no WebKit o rect do `legend` é a
largura toda do fieldset, 720 px; no Chromium o rect encolhe ao
texto) — cada bloco seguinte desloca 1–11 px para cima no porte,
até a seção fechar em 850 px contra 861 px da fiel. Visível: o
conteúdo é o mesmo; só no rodapé o porte mostra inteiro o
"+ Adicionar termo" do segundo leitor, que na fiel fica cortado
pela faixa dos botões.

**Veredito proposto: IGUAL-C (mesma classe do par Matérias da
varredura anterior: deriva de motor em `legend`, sem diff de
produto).**

### Configurações › Abas — 22 / 22 falhas (todas CAIXA)

Estrutural: zero `TEXTO/ATTR/ESTILO`. Deriva para baixo no porte:
cada linha de toggle abre ~7 px a mais que a anterior (rótulo
"Plano" fecha ~29 px abaixo da fiel). Visível: fotos iguais em
conteúdo e toggles; só o respiro entre linhas é um pouco maior
no porte.

**Veredito proposto: IGUAL-C.**

### Configurações › Recursos da mesa — 64 / 64 falhas (todas CAIXA)

Estrutural: zero `TEXTO/ATTR/ESTILO`. Mesma deriva do Abas,
acumulada por ~14 linhas. Visível: iguais em texto e estados dos
toggles; no fim da lista a fiel já mostra o título da próxima
linha cortado pela faixa de botões, enquanto o porte ainda está
uma linha acima.

**Veredito proposto: IGUAL-C.**

### Configurações › Aparência e avisos — 111 / 111 falhas (103 CAIXA + 8 ESTILO)

Estrutural: zero `TEXTO/ATTR/FALTA/SOBRA`. Os 8 `ESTILO` são um
seletor segmentado invertido: **Densidade** está em "Padrão" na
fiel e em "Compacta" no porte (ambos os temas; visível nas fotos
— o botão pintado troca de lado). O restante é a deriva de caixa
do Abas/Recursos. A semente é a mesma (o `desk.json` semeado não
traz densidade), então o default difere entre os lados.

**Veredito proposto: DIFERENTE no estado do default de densidade
(porte nasce em Compacta, fiel em Padrão); o resto é IGUAL-C.**

### Configurações › Pastas e programas — 87 (claro) / 83 (escuro)

Estrutural: `CAIXA` de deriva + a família de captura/provedores:
`TEXTO/ATTR` nos hints de captura, `FALTA` das linhas de provedores
no porte e `SOBRA` do bloco de fallback do porte. Visível nas
fotos:

- Abaixo de "Programa de escrita", a fiel diz "A captura de janela
  não está disponível neste computador — conecte o Ambitus para
  usar o Conferir."; o porte diz "Abra o programa e clique em
  Escolher...".
- No toggle "Conferir com ⌘⇧C", a fiel diz "Este atalho precisa de
  captura de janela ou de uma conexão com o Ambitus."; o porte diz
  "Funciona com o Xournal++ em foco. Ligado, o atalho deixa de
  funcionar nos outros programas, como copiar no terminal."
- Em "Entrar com uma conta", a fiel lista **ChatGPT OpenAI** e
  **Grok xAI** ("Não conectado", botão Entrar, "Usar uma chave de
  API") e "Outro serviço" recolhido; o porte mostra "O OpenCode
  não respondeu. Tente de novo; se continuar, reinicie a Summa.",
  "Conferir de novo" e o comando `~/.opencode/bin/opencode auth
  login` com Copiar (o stub `opencodeProviders` do porte, já
  conhecido: o log da captura registra o `unreachable` do binário
  sem `serve` da casca).
- O campo do caminho do Xournal++ é mais estreito no porte
  (Escolher/Limpar deslocados ~60 px para a esquerda).

**Veredito proposto: DIFERENTE (estado de captura de janela
reportado ao contrário entre os lados + provedores não ligam no
porte).**

### Paleta de comandos — 65 (claro) / 87 (escuro) falhas no backdrop

Estrutural: a seção **Matérias** do catálogo existe na fiel
(cabeçalho + item "Matéria: Livre") e não existe no porte nos
dois temas (`TEXTO div36: fiel="Matérias" porte="Layouts"` — a
lista do porte sobe uma seção). Os itens de captura/porta mudam
de estado por tema de fundo: no claro a fiel desabilita
"Conferir Xournal++" e "Escolher outra janela..." com a nota "A
captura de janela não está disponível neste computador." à
direita e o porte os deixa ativos (com o chip `⌘J`); no escuro a
fiel os desabilita com o motivo "Espere a resposta terminar."
(o tutor da fiel está ocupado na sessão sintética; no porte o
tutor está desligado). Visível nas fotos: no claro e no escuro o
topo da paleta é igual (caixa, busca, primeiro item destacado);
as diferenças estão nos dois itens de captura e abaixo da dobra:
na fiel aparece a seção Matérias antes de Layouts, no porte
Layouts vem direto. O fundo atrás da paleta também difere
(mesa com PDF/sessão automática na fiel × "Nenhum material"/tutor
desligado no porte) — mecânica de semente conhecida, fora do
escopo.

**Veredito proposto: DIFERENTE (catálogo sem a seção Matérias no
porte; estado de disponibilidade dos itens de captura oposto
entre os lados).**

### Diálogo de backup — claro 22 falhas no escopo; escuro INVÁLIDO

Claro (escopo `body>dialog:nth-of-type(16)`): `21 CAIXA + 1 SOBRA`,
zero `TEXTO/ATTR/ESTILO`. A coluna de conteúdo do porte é ~12 px
mais larga (o campo da pasta fecha em 315 px contra 303 px da
fiel; os campos numéricos 24/30/10 idem), e o porte tem um nó a
mais: o tooltip "Fechar" sobre o botão ×. Visível nas fotos: o
painel é o mesmo ("Backup e compartilhar", duas vias desligadas,
24/30/10, "Fazer backup agora" desabilitado, "Último: Nenhum
backup ainda"); as diferenças visíveis são os **spinners de campo
numérico** (setinhas dentro dos campos 24/30/10 no porte, ausentes
na fiel) e o tooltip preto "Fechar" ao lado do × no porte (na
fiel o × só ganha o anel de foco).

Escuro: **inválido como par**. A fiel abriu o painel; o porte não
abriu em três tentativas (os cliques Estudar › Backup se perderam
— popover que fecha antes do segundo clique — medido repetindo a
corrida e lendo as fotos: mesa/Caderno sem painel). As fotos dos
dois lados estão na galeria marcadas como limite; o relatório
estrutural da tentativa (36 `FALTA` do painel inteiro) ficou só na
base (`g4-backup-escuro-estrutural.txt`) e **não** foi publicado
como diff — ele mede o painel ausente por falha do harness, não
diferença de produto. Passo que falta para travar o escuro:
repetir a abertura do popover sem disputa de foco (janela em
primeiro plano garantido entre os dois cliques, ou o hook
`backuppar` de passo único sem os outros agentes capturando em
paralelo); o claro, com o mesmo harness, travou.

**Veredito proposto (claro): IGUAL-C com ressalvas (spinners de
número do WebKit visíveis e tooltip "Fechar" a mais no porte).**

### Notas de versão — 0 / 0 falhas no escopo (os dois temas)

Diálogo `body>dialog:nth-of-type(16)` idêntico nos dois lados nos
dois temas (zero `CAIXA/TEXTO/ATTR/ESTILO/FALTA/SOBRA`): título
"Novidades", os seis cartões ("Leia por blocos na aba Livros",
"Explore peças na aba Livre", "Prepare-se para a próxima prova",
"Escolha as abas da Mesa", "Encontre e retome suas conversas",
"Veja quando você estudou") e o botão Entendi com o mesmo foco.
Visível: a foto da fiel (claro) mostra o modal sobre a mesa; a do
porte é a mesma composição (o AE do par vem do fundo atrás do
modal e da barra de título).

**Veredito proposto: IGUAL.**

### Sobre/atualização — não alcançado (limite declarado)

O diálogo `#about-dialog` só abre pelo evento de menu nativo
(`desk.onMenuAbout(openAbout)` em `main.mjs`; não há botão de UI
que o abra no renderer). A abertura do menu Ajuda por AX
(`clicar-menu-ax.swift`, o caminho provado para outros menus)
falhou dos dois lados, deterministicamente, nas tentativas
feitas: o submenu é achado, o `AXPress` retorna sucesso e nenhum
`AXMenu` aparece nos 3 s seguintes (erro literal:
`submenu Ajuda sem menu apos AXPress (abrir=0)`). O clique de
coordenadas na barra de menus não abre menu nesta máquina
(medido na fatia pixels, registrado no cabeçalho do
`clicar-menu-ax.swift`). Passo exato que falta: **uma abertura do
menu Ajuda que a máquina aceite** (pressão AX com tracking para o
menu de Ajuda, ou clique manual de uma pessoa) — com ela, o par é
direto: AX Ajuda › "Sobre a Summa" dos dois lados, escopo no
`#about-dialog`, sementes com `releaseNotesSeen` marcado. Sem
isso, nada de Sobre/atualização entra na galeria.

## Cromo nativo (barra de título e menus, fora do DOM)

Medido por pixel nas fotos (`magick`, ponto `1000,30` = fundo da
barra longe do título; disco 1 em `28,32`):

| Foto | Fundo da barra (RGB) | Disco 1 (RGB) |
|---|---|---|
| Fiel, claro, ativa | 45,45,45 | 144,144,144 |
| Fiel, claro, inativa (Finder ativo) | 45,45,45 | 82,82,82 |
| Fiel, escuro, sistema Dark | 45,45,45 | 133,133,133 |
| Fiel, escuro, sistema trocado para Light no ato | 45,45,45 | 133,133,133 |
| Porte, claro, ativa | 255,255,255 | 163,163,163 |
| Porte, claro, inativa (Finder ativo) | 255,255,255 | 244,245,246 |
| Porte, claro, capturas da sessão principal | 184…218 (cinza variando) | 163,163,163 |
| Porte, escuro, sistema Dark | 22,22,22 | 134,134,134 |
| Porte, escuro, sistema Light no ato | 22,22,22 | 122,122,122 |

Leitura:

- **Não é foco.** Ativa × inativa na mesma sessão (G4_FOCO):
  o fundo da barra não muda em nenhum dos lados (fiel 45→45,
  porte 255→255 no par claro) — só o peso dos discos e do texto
  do título muda. Nenhuma captura dos dois lados chegou ao
  estado ativo de verdade (discos sempre cinza dessaturados,
  nunca vermelho/amarelo/verde): a ativação por
  `NSRunningApplication.activate` a partir do processo do agente
  não promove o app a frontmost nesta sessão, mas muda o peso
  dos discos — registrado como limite de ambiente.
- **No porte, a barra segue o tema do app.** Claro fica claro
  (branco a cinza conforme o conteúdo atrás da barra; a barra é
  translúcida sobre a página) e escuro fica escuro (22), com o
  sistema em Dark ou em Light. Não há `setAppearance`/tema de
  janela no código do porte (`src-tauri/src/*.rs` sem
  `appearance`): a aparência efetiva vem do tema do conteúdo
  web (`SUMMA_NATIVO_TEMA` → `data-theme`/color-scheme da
  casca).
- **Na fiel, a barra é sempre 45,45,45** — no claro, no escuro,
  ativa, inativa e com o sistema trocado para Light no ato. O
  código da fiel não força tema nativo (`nativeTheme.themeSource`
  não aparece em nenhum `.cjs/.mjs` da ref153 fora do
  `node_modules`; a janela nasce com a barra de título do sistema
  no macOS), então o comportamento é consistente com o padrão do
  Electron seguir a aparência do sistema — **mas** a troca do
  sistema para Light (`defaults write -g AppleInterfaceStyle
  Light` + `killall SystemUIServer Finder Dock`, conferida por
  leitura antes das fotos e restaurada para Dark ao fim, com
  leitura de conferência) não mudou a barra de nenhum dos dois
  lados: nesta sessão, nem Electron nem WKWebView releram a
  preferência a tempo. O que está provado sem depender do toggle:
  **na mesma sessão e no mesmo sistema Dark, a fiel pinta a barra
  escura nos dois temas e o porte pinta claro no tema claro** —
  a assimetria é de aparência de janela por engine/tema do app,
  não de foco nem de tema do sistema no ato.
- Faixas da barra de título de cada condição estão na galeria
  (`cromo-*.png`) para conferência humana. Menus nativos não
  foram medidos em foto (a barra de menus pertence ao app da
  frente e o `screencapture -l` da janela não a inclui; o único
  menu de que o G4 precisou, Ajuda › Sobre, não abriu por AX —
  ver o limite do Sobre).

**Conclusão do cromo (medida): a barra escura da fiel em tema
claro é aparência de janela escura invariante (45) contra a
barra que segue o tema do app no porte (claro claro, escuro
22). Foco da janela não explica (fundo idêntico ativa/inativa);
aparência do sistema não foi isolada pelo toggle nesta sessão
(nenhum dos dois lados releu a troca), mas fica excluída como
causa da assimetria pelo par na mesma sessão.**

## Números dos pares

Falhas do relatório estrutural (escopo declarado) e AE do par
reduzido (`1400x891`, de 1.247.400):

| Par | Falhas (claro/escuro) | AE claro | AE escuro |
|---|---|---|---|
| setup-virgem | 5 / 4 | 37047 (0,0297) | 5959 (0,0048) |
| config-leitores | 45 / 45 | 36468 (0,0292) | 14336 (0,0115) |
| config-abas | 22 / 22 | 39835 (0,0319) | 11817 (0,0095) |
| config-recursos | 64 / 64 | 50565 (0,0405) | 21090 (0,0169) |
| config-aparencia | 111 / 111 | 41949 (0,0336) | 14603 (0,0117) |
| config-pastas | 87 / 83 | 46272 (0,0371) | 20751 (0,0166) |
| paleta | 65 / 87 | 42174 (0,0338) | 15248 (0,0122) |
| backup | 22 / inválido | 35533 (0,0285) | 47150 (0,0378, par inválido) |
| novidades | 0 / 0 | 45137 (0,0362) | 13973 (0,0112) |

O AE sistematicamente maior no claro é a barra de título (45 ×
branco/cinza) — o mesmo pixel que o cromo explica; sem veredito
por %.

## Limites declarados

- **Sobre/atualização não alcançado** (passo exato acima).
- **Backup escuro do porte não travado** (três tentativas; o
  claro travou com o mesmo harness).
- **Toggle do sistema não surtiu efeito** nas engines nesta
  sessão (leitura conferida antes/depois; Dark restaurado e
  conferido). A conclusão do cromo não depende dele.
- **Nenhuma captura atingiu o estado ativo pleno** (app
  frontmost, discos coloridos) — a ativação a partir do processo
  do agente só muda o peso dos discos. O par ativo/inativo do
  cromo vale como janela-chave × não-chave.
- **PDF sintético ausente** (`sintetico-1000.pdf` não estava no
  cache nesta sessão): a mesa atrás dos diálogos mostra o estado
  de erro de abertura nos dois lados; todos os escopos são do
  diálogo/assistente, então o par não depende disso.
- **Fotos escuras lidas integralmente:** aparência (par),
  virgem (fiel), paleta (porte), backup (porte, inválido) e as
  faixas de cromo. Leitores/Abas/Recursos/Pastas/novidades/
  backup/paleta/virgem-porte no escuro foram conferidos pela
  identidade estrutural com o claro (contagens iguais, mesmos
  tipos de falha) e estão na galeria para leitura humana.
- **Disputa de foco com agentes irmãos** (G1–G3 capturando em
  paralelo na mesma máquina): duas corridas perderam o gesto
  inicial e foram repetidas (Recursos claro da fiel, paleta
  claro da fiel); a trava "ativar logo antes do clique" entrou
  nos caminhos frágeis por causa disso.

## Correções propostas (não implementadas)

1. **Cromo — aparência da janela.** Alinhar os dois lados: ou a
   fiel fixa `nativeTheme.themeSource` pelo tema do app (barra
   clara no tema claro), ou o porte fixa a aparência da janela
   escura como a da fiel. Hoje a fiel é sempre 45 e o porte segue
   o tema do conteúdo (claro 184–255, escuro 22). Decisão de
   produto; a medição está na seção de cromo.
2. **Densidade default.** O porte nasce com Densidade = Compacta
   e a fiel com Padrão, com a mesma semente (sem campo de
   densidade). Alinhar o default do estado do porte ao da fiel.
3. **Disponibilidade de captura de janela.** A fiel reporta
   indisponível (paleta: itens de captura desabilitados com
   nota; Pastas: os dois hints de captura/Ambitus) e o porte
   reporta disponível (itens ativos com `⌘J`; hints de Xournal++
   em foco). Usar a mesma checagem de disponibilidade dos dois
   lados (hoje são sondas de host diferentes).
4. **Provedores no porte (Pastas).** Ligar o `opencodeProviders`
   de verdade (hoje o stub cai no fallback "O OpenCode não
   respondeu... `opencode auth login`"); a fiel lista ChatGPT/
   Grok "Não conectado" com Entrar/chave de API.
5. **Catálogo da paleta.** A seção Matérias ("Matéria: Livre")
   falta no porte nos dois temas. Incluir as ações de matéria no
   catálogo do porte (ou aplicar o mesmo filtro da fiel dos dois
   lados, se a ausência for intencional por haver uma matéria só).
6. **Backup — detalhes de WebKit.** Esconder os spinners dos
   campos numéricos (24/30/10) como o Chromium faz, e não deixar
   o tooltip "Fechar" aparecer sobre o × ao abrir o painel.
7. **Deriva de caixa entre motores** (`legend` de fieldset,
   respiro acumulado de linhas): mesma família do IGUAL-C do
   Matérias; sem correção proposta (registrada para não virar
   ruído em varreduras futuras).
8. **Virgem — hover do cursor.** O fundo cinza do cartão Violeta
   na foto da fiel é `:hover` da posição do cursor, não produto;
   sem correção (estado de captura registrado).

## Edições de harness (só `scripts/`, nenhum código de produto)

- **Novo** `scripts/capturar-153-g4.mjs` — fiel por CDP para
  paleta (⌘K real + espera do `.palette-input`), backup (cliques
  DOM no menu Estudar), novidades (semente `1.4.0`) e sobre (AX
  Ajuda; falha declarada acima), com despejo estrutural
  (`ESTRUTURA_SAIDA`, trava de locale pt) e foco no ato da foto.
- **Novo** `scripts/provar-tauri-g4.mjs` — porte para
  `config <tema> <secao>` (frações da navegação medidas dos rects
  do despejo), `paleta` (⌘K com espera de montagem; fallback
  `G4_PALETA_CLIQUE=1` pelo botão Buscar…), `backup` (Estudar ›
  Backup por gestos num processo só; frações medidas na foto do
  popover; `G4_SO_POPOVER=1` para só fotografar o popover),
  `novidades` (patch `releaseNotesSeen`) e `sobre` (AX Ajuda);
  foco devolvido à busca após o clique de seção; `G4_FOCO=inativo`
  para o cromo; espera da sonda `estrutura` no `desk.log`.
- `scripts/capturar-153-virgem.mjs` — despejo estrutural opt-in
  via CDP com trava de locale pt + texto "Boas-vindas"; foco no
  ato da foto.
- `scripts/provar-tauri-b6.mjs` — cenário `virgem` espera o fim
  da sonda `estrutura` (análogo ao `config`); clique do tema
  antecipado (espera 5 s → 1,5 s + `activate`) para o despejo não
  preceder o clique; `fotografar` resolve a janela antes de
  ativar (foco no ato).
- `scripts/capturar-153-b6.mjs` — `capturarJanela` resolve a
  janela antes de ativar (foco no ato); `G4_FOCO=inativo` ativa
  o Finder para a medição de cromo; após o clique de seção via
  CDP, devolve o foco ao campo de busca (sem o anel de
  `:focus-visible` do Chromium na foto).
- Fora do repo, na base: `driver-g4.py` (corrida dos pares),
  `compare-g4.mjs` (escopo por lado da paleta escura),
  `publish-g4.py` (galeria) e `cromo-sistema-claro.sh` (toggle do
  sistema com restauração garantida por `trap`).

## Vereditos propostos (resumo)

| Tela | Proposto |
|---|---|
| Setup virgem | IGUAL com ressalvas de estado (hover/oklab/svg) |
| Config › Leitores | IGUAL-C |
| Config › Abas | IGUAL-C |
| Config › Recursos | IGUAL-C |
| Config › Aparência | DIFERENTE (default de densidade) + IGUAL-C no resto |
| Config › Pastas | DIFERENTE (captura de janela + provedores stub) |
| Paleta | DIFERENTE (seção Matérias ausente no porte; disponibilidade de captura oposta) |
| Backup | IGUAL-C com ressalvas no claro; escuro INVÁLIDO (limite) |
| Novidades | IGUAL |
| Sobre | LIMITE (menu Ajuda não abre por AX nesta máquina) |
| Cromo | Medido: fiel sempre 45; porte segue o tema do app; foco não explica; toggle do sistema sem efeito nesta sessão |



