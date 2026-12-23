# Plano do redesign no porte

Resultado da fatia 0, em 22/12/2026, com o que cada fatia acrescentou. O desenho está no [`README.md`](README.md); aqui fica como ele entra no app.

Caminhos sem pasta são de `summa-nativo/tauri/`; "o shim" é `casca-real/shim-boot.mjs`. Os nomes de id novos são proposta; a lista exata de cada fatia sai no começo dela.

## Fatias

| | Fatia | O que muda | O que fica |
| --- | --- | --- | --- |
| **Base** | | | |
| 1 | Tokens e fonte | Cores, cantos, tamanhos, Wix Madefor na interface | STIX no estudo, Plex Mono no código, o PDF gerado |
| 2 | Peças | Botão, campo, menu, interruptor, caixa de marcar, diálogo, aviso | O que cada uma faz, teclas e foco |
| 3 | Figura, cor da matéria e ícone | Sete figuras, cor nos quatro lugares, ícone novo no app | `color` salvo na matéria, sem reescrever o original |
| | **Parada: o Lucas vê o app** | | |
| **Tela principal** | | | |
| 4 | Tudo em abas | PDF, Caderno, Livros, GeoGebra, Plano, Configurações e peças viram abas; + abre arquivos | Página, zoom e rolagem de cada PDF; tarefa e sessão da matéria |
| 5 | Lateral, Minimal e 720 px | Lateral no lugar das abas de matéria e do menu Estudar; ⌘. alterna; barra de 46 px | Criar, trocar e ordenar matéria; menu do sistema |
| 6 | Controles do PDF | Controles na folha, menu de Citar e Anotar, área de soltar arquivo, barra de rolagem sobreposta | Busca, sumário, marcas, tinta, dois PDFs lado a lado |
| 7 | Tutor e caixa de mensagem | Cabeçalho, conversa, clipe, "Vai junto", modelo, recolhido com Conferir à vista | Fila, envio, citação, foto do celular, histórico antigo só para leitura |
| | **Parada: o Lucas vê o app** | | |
| **Resto** | | | |
| 8 | Conversa à parte, tela cheia e janela pequena | Vira aba, com "Levar para a sessão" | A janela solta, aberta pelo menu ⋯ |
| 9 | Caderno | Só a questão primeiro; a tentativa abre a pedido | Itens, notas e datas de revisão |
| 10 | Plano, Estatísticas e prova | Estatísticas dentro do Plano; a coluna do tutor vira a prova | Tarefas, provas, tempo contado e as leis da rodada sem dicas |
| 11 | Livros | Revelar na página; zoom e leitura ativa em "Mais opções" | Progresso, marcas e as leis dos livros |
| 12 | Configurações, Efeitos e Guia | Aba com nove seções, cada opção vale na hora | Todas as opções de hoje; o arquivo de configuração |
| 13 | Busca única | ⌘K junta comandos, estudos e PDFs | O que cada uma das três acha hoje |
| 14 | Configuração inicial | Cinco passos do `Abertura12` | A matéria só nasce em "Criar a matéria"; "Estudar sem matéria" |
| 16 | Limpeza | CSS e textos que sobraram; suíte completa | |

A fatia 15 do guia se divide: o ícone vai para a base, e **o site fica fora**, porque mora em `~/Developer/summa`, que é só leitura aqui.

Em cada fatia: visual e comportamento em commits separados; dado salvo e lei em Bend por último, com migração e teste.

## Ids e testes que mudam de propósito

O shim e os testes procuram telas por id. Conteúdo que só troca de lugar mantém o id. `#messages`, `#composer`, `#send`, `#stop`, `#check`, `#attach`, `#attachments`, `#activity`, `#chat` e `#calculator` ficam: o shim ou o Rust dependem deles.

| Fatia | Ids que saem ou trocam | Testes que mudam |
| --- | --- | --- |
| 1 | nenhum | Saem `gerar-line-height-normal`, `casca-altura-linha`, `casca-materias-2px`, `casca-config-line-height-gerado`, `casca-sobre-line-height-normal`, `casca-config-g4-layout`. Mudam em parte `casca-paleta-caixa`, `casca-estatisticas-restantes`, `casca-opencode-popover-rolagem`, `casca-phone-sonda-fonte`, `casca-estrutural` |
| 2 | nenhum | `casca-plano-checkbox`, `casca-plano-fechar`, `casca-webkit-controls`, `estrutural-checkbox-backup-isencao`, `casca-livros-arxiv`, `casca-livros-arxiv-metrica`, `casca-estrutural` |
| 3 | `#accent-mode` passa a Da matéria ou Grafite | `casca-aparencia-janela-fiel`, `casca-boot-cor-icone-fiel`, `casca-load-estado-fiel`, `casca-save-estado-fiel` |
| 4 | Saem `#quadro-tabs`, `#review-bar`, `#free-bar`, `#pdf-grid`. Entram a tira de abas e o + | `casca-b11-r9-quadro`, `casca-ggb-quadro-livre`, `caderno-recaptura`, `casca-restauro-layout-fiel` |
| 5 | Saem `#course-menu`, `#course-pop`, `#course-tabs`, `#study-menu`, `#study-pop`, `#settings-menu`, `#settings-pop`, `#study-plan-menu`, `#study-plan-pop`, `#palette-field` | `materias-cofre-estado`, `casca-plano-largura`, `plano-recaptura`, `casca-titlebar-linux-reserva` e os testes Rust de geometria e barra de título |
| 6 | os controles do leitor, montados por código | `casca-pdf`, `pdf-altura-grade`, `selecao-recaptura` |
| 7 | Saem `#ctx-meter` e `#ctx-tip` da vista (vão para "Vai junto"), `#attach-pin-pop` e `#pin-*` | `casca-mensagens-largura`, `casca-mensagens-rolagem`, `casca-tutor-pre-mono`, `casca-tutor-bolhas`, `casca-opencode-popover-rolagem`, `opencode-rolagem-linux`, `opencode-host-recaptura`, `par-telas-tutor-sessao-clamp`, `phone-estados-par`, `casca-b11-followpar` |
| 8 | `#sidechat-toggle` vira item do menu | `casca-duas-janelas`, `sidechat-recaptura`, `lateral-solta`, `casca-b11-r6-minimode` |
| 9 | os da revisão | `casca-caderno-r3`, `caderno-recaptura` |
| 10 | `#exam-round` passa a ocupar a coluna | `plano-recaptura`, `casca-estatisticas-restantes`, `casca-plano-residuos` |
| 11 | os da estante | `livros-recaptura` |
| 12 | Saem `#settings-dialog`, `#settings-form`, `#settings-save`, `#settings-hint`, `#help-dialog`; as cinco `#settings-sec-*` viram nove | `casca-config`, `casca-config-scroll-dx`, `config-par-travado`, `casca-backup-largura`, `backup-recaptura` |
| 13 | os da paleta e da busca de estudos | `casca-paleta-caixa`, `casca-busca-livre` |
| 14 | os passos dentro de `#setup` | `casca-b11-fatia4`, `par-telas-setup-virgem` |

Dois pontos que o guia não previa:

- **Os testes citados no guia não estão no porte.** `contrast`, `css-tokens`, `radius-tokens`, `motion-tokens`, `fonts` e o `npm run ui` são da 1.5.3. A fatia 1 traz os cinco primeiros, já com os valores novos, e a 3 traz `config-course-color` e `accent-state`. No lugar do `ui`, cada fatia usa teste de comportamento próprio e captura do app isolado.
- **O comparador de pares mede contra a 1.5.3.** Em tela redesenhada, ele só serve para abrir o app e tirar a captura; a comparação é com o protótipo.

## Leis em Bend

`npm run leis:gerar` recompila com a toolchain fixada; `npm run leis:conferir` falha se gerado e fonte não batem. As 75 leis atuais saíram iguais, byte a byte, às da 1.5.3.

Mudam mais leis do que o pedido listava. Além de `tabsview` (4), `review` (9), `studysearch` e `mesaqolpalette` (13) e `firstrun` (14):

| Lei | Fatia | Por quê |
| --- | --- | --- |
| `accent` | 3 | Violeta sai e a cor da matéria entra |
| `mesaqollayout` | 5 | Medidas dos painéis e largura de 720 px |
| `quadroview` | 4 | As peças perdem as abas próprias |
| `tutorheader` | 7 | O menu ⋯ do tutor tem outros itens |
| `settingsview` | 12 | A lei fixa cinco seções; passam a nove |

## Medidas que imitam a 1.5.3

Saem na fatia indicada, com o teste delas.

| Onde | O que imita | Sai na |
| --- | --- | --- |
| `line-height-normal-gerado.mjs` e `scripts/gerar-line-height-normal.mjs` | Altura de linha da Plex no Chromium. **Trava a fatia 1:** o gerador reprova tamanho de letra fora da tabela medida | 1 |
| Shim: `aplicarEstiloMateriasLineHeight`, `Proximos`, `Leitor`, `Paleta`, `Config`, `PlanoLineHeight` | O mesmo, por tela | 1 |
| Shim: `aplicarEstiloEstatisticasLineHeight` | Marcador com canto de 2 px | 1 |
| Shim: `aplicarEstiloPlaceholderPadrao`, `PlaceholderComposer`, `PlaceholderArxiv`, `ArxivCores` | Campo do Chromium | 2 |
| Shim: `aplicarEstiloCheckboxPlano`, `CheckboxBackup`, `AlcaTextarea`, `SpinnerPagina`, `BackupGeometria`, `CampoPastaBackup` | Caixa de marcar, alça e setas do Chromium | 2 |
| Shim: `instalarSincroniaTituloAbaCaderno` | Dica da aba do Caderno | 4 |
| Shim: `aplicarAjusteLarguraPlanoPop` | 2 px da barra de rolagem | 5 |
| Shim e `barra_titulo.rs`: altura de 43 e 44 px | Barra do topo antiga; passa a 46 | 5 |
| `modelos-rolagem-shim.mjs`: 10 px no `.pdf-viewport` | Espaço da barra no Linux | 6 |
| `pdf-altura-grade.mjs` e `pdfjs-porte.mjs` | Arredondamento de página do Chromium | 6 |
| `mensagens-largura-shim.mjs` | 11 px da barra na conversa | 7 |
| `modelos-rolagem-shim.mjs`, o resto | Lista de modelos com 293 px | 7 |
| `mensagens-rolagem-shim.mjs` | Desenhar mensagens antes de aparecerem. Só sai se a conversa longa não piscar no WebKit | 7 |
| `pre-mono-shim.mjs` | Linha e traço do código. `plataformaUsaCorrecoesWebKit` é usado por outros: sai por último | 7 |
| Shim: `aplicarAjusteLarguraCorpoConfig`, `CorpoBackup` | Larguras do Chromium | 12 |
| Shim: `aplicarAjusteLarguraPaleta` | 2 px da barra | 13 |

Ficam, porque corrigem função e não aparência: `envio-foco-shim.mjs` (foco do Enviar no Mac), `corte-git-backup.mjs` e o espaço dos botões da janela no Windows (138 px) e no Linux (113 px).

## Contraste

Texto `#161616` sobre a cor, no tema claro. O app pede 5:1. No escuro todas passam, de 6,7 para cima.

| Matéria | Hoje | Contraste | Ajuste | Fica |
| --- | --- | --- | --- | --- |
| Cálculo | `#8f7ddb` | 5,28 | não precisa | |
| Física | `#b98518` | 5,54 | `#b88518`, só pela lateral | 5,52 |
| Álgebra | `#3f9573` | 4,96 | `#409674` | 5,03 |
| Computação | `#3a93a8` | 5,10 | não precisa | |
| Geometria | `#3f84c2` | 4,56 | `#468bca` | 5,00 |
| Estatística | `#b365a1` | 4,56 | `#bb6ca8` | 5,02 |
| Química | `#79871e` | 4,56 | `#808e27` | 5,01 |
| Livre ou Grafite | `#8c8c8c` | 5,38 | não precisa | |

Só a luminosidade muda. Todas ficam com pelo menos 3:1 sobre o branco e sobre a lateral; a Física dava 2,995 na lateral.

**O mouse por cima do Conferir reprova em todas.** No claro, o protótipo escurece a cor (84% da cor com 16% do texto) e o contraste cai para 3,5 a 4,2. Proposta: clarear também no claro, com 90% da cor e 10% de branco. Fica entre 5,8 e 6,3. O escuro já clareia e fica como está.

A cor livre do `config.json` passa a mirar 5:1 em vez dos 4,5:1 do guia, para o Conferir valer a mesma regra em toda matéria.

## Fatia 4: as abas e o estado salvo

Escrito antes do código, em 2026-12-22. **Nenhum dado salvo se perde.**

### Como é hoje

- `pdfs` é uma lista de exatamente dois lugares: `[leitor da esquerda, leitor da direita]`. Cada um guarda caminho, página, zoom, giro, rolagem, página escura e "recolhido". Ao gravar, o app corta em dois.
- `pdfRotations` guarda o giro por arquivo. O segundo leitor à vista fica em `referenceVisible` e, por matéria, no `localStorage` (`mesa.support`), que tem a última palavra. A divisão entre os dois fica em `pdfSplit`.
- Tudo isso vai para quatro lugares: o topo do arquivo, `courseStates[matéria]`, `sessionLayouts[sessão]` e `free.sessions[sessão]`.
- O Rust só deixa ler um PDF de fora da pasta da matéria se o caminho estiver em alguma lista `pdfs`.
- Caderno, GeoGebra, Livros e a peça do Quadro não guardam que estavam abertos, menos a peça (`quadro[...].open`).

### Como fica

- **`pdfs` cresce, não muda de forma.** Os lugares 0 e 1 continuam sendo os dois leitores; as outras abas de PDF vêm depois, no mesmo formato e com a posição delas. O corte passa de 2 para 40. Assim os quatro lugares e a permissão do Rust já valem para as abas novas.
- **Campo novo `tabs`**, ao lado de `pdfs`: `{order, active, beside}`. `order` é a ordem da tira (`pdf:<caminho>`, `review`, `geogebra`, `/livros`, `plan`, `settings`), `active` é a aba aberta e `beside` diz se há duas lado a lado.
- **Campo novo `pdfPapers`**, ao lado de `pdfRotations`: `{caminho: "dark" | "light"}`, só para quem escolheu. É da fatia 6.
- **Campo novo `papel` na `leitura.json` de cada livro**: só `"light"`, para quem pediu a página branca no tema escuro. Sem ele, a página segue o tema, como no PDF. `inverter`, da 1.5.3, continua gravado e lido por ela; nada se converte nem se apaga.
- São dois leitores de verdade, reaproveitados. A aba fora de vista guarda página, zoom, giro e rolagem e solta os desenhos da página.
- `active` numa ferramenta volta no último PDF ao reabrir o app: abrir o GeoGebra sozinho no começo pesaria.

### Migração

Lida na carga, sem reescrever nada até o próximo salvamento:

| Salvo pela 1.5.3 | Vira |
| --- | --- |
| Dois PDFs, os dois à vista | Duas abas, lado a lado |
| Dois PDFs, o segundo escondido | Duas abas, a primeira aberta |
| O primeiro recolhido na faixa | Duas abas, a segunda aberta |
| Um PDF, ou nenhum | Uma aba, ou a folha vazia |
| Matéria nunca aberta | Os PDFs que o app já escolhia, em abas, um de cada vez |
| `invert: true` | Página escura escolhida naquele PDF |
| Conversa lateral aberta à direita (`sidechat` na área de apoio) | Aba **À parte**, atrás da que estava aberta; a conversa continua no mesmo arquivo (fatia 8) |

- `tabs` com caminho que saiu de `pdfs`, repetido ou de tipo desconhecido é ignorado; PDF de `pdfs` que não está em `tabs` entra no fim. A lista `pdfs` manda.
- A 1.5.3 abre o arquivo novo: lê os dois primeiros lugares e ignora o resto. Se ela gravar, as abas extras saem da lista, mas os PDFs continuam na pasta.
- Layouts salvos em Configurações continuam: "leitor recolhido" passa a abrir só o outro.
- Na sessão Livre, as abas são os materiais e as peças da sessão, como hoje, e não fecham: fechar daria a impressão de apagar.

### Ids

Ficam `#references` e `#pdf-grid`, que o plano dizia tirar: o GeoGebra nativo e as medidas dependem deles. Saem `#quadro-tabs`, `#review-bar` como barra própria, `#free-bar` e a faixa `#support-restore`. Entram `#tabs`, `#tabs-list`, `#tabs-add`, `#tabs-beside` e `#stage`.

## O que falta desenhar

Proposta pelo design system, com captura para o Lucas dentro da fatia. Nenhuma é desenho novo.

- **Barra de título no Windows e no Linux (fatia 5).** Os botões ficam no fim da barra de 46 px, na altura das abas, no fundo da própria barra, com ícone de 17 px e traço de 1,75. O espaço deles sai do cabeçalho do tutor, que é o que encosta na direita. O botão ≡ do menu vai para o topo da lateral; no Minimal, antes da primeira aba.
- **Janela solta da conversa à parte (fatia 8).** A coluna do tutor sozinha: barra de 46 px com o título, fixar por cima e trazer de volta; conversa; caixa de mensagem. Segue o quadro `Mini10`, sem o Conferir.

## O que o Lucas precisa responder

Nada pendente. Em 2026-12-22 o Lucas liberou a base (fatias 1 a 3) e, depois de ver as capturas, a tela principal (4 a 7), com o PDF escuro no tema escuro. Na base ele respondeu:

1. Os ajustes de cor e o Conferir que clareia: **aprovados**. `tokens.css` e o protótipo já estão com os valores novos.
2. Baixar a Wix Madefor Text do `google/fonts` e pôr no app: **aprovado**.

Também aprovado em 2026-12-22: as quatro mudanças da configuração inicial (fatia 14), a saída dos botões fixados da caixa de mensagem (nº 15, fatia 7) e a do mascote no Guia (nº 30, fatia 12). O mascote continua na página do celular.

## Dado salvo, fatia 10

- **Rodada de prova** (registro da rodada): ganha `startedAt`, quando o simulado fica pronto, e `deliveredAt`, na entrega. São campos novos; nada é reescrito. Rodada antiga não tem as horas e aparece sem relógio. Teste: `tests/redesenho-estatisticas.test.mjs`.
- **Estatísticas:** o arquivo não muda. Só o resumo devolvido à tela traz mais: o tempo de cada matéria por dia e as revisões por matéria.

## Dado salvo, fatia 11

- **`leitura.json` de cada livro** ganha `lidoEm`, a hora da última leitura, para a estante pôr em destaque o livro certo. Campo novo; nada é reescrito, e a 1.5.3 o ignora. Sem ele, o destaque é o livro mais adiantado. Teste: `tests/redesenho-livros.test.mjs`.

## Dado salvo, fatia 14

- **`primeira-abertura.json`** (novo, na pasta do app): a tela e as escolhas da primeira abertura, para voltar ao mesmo ponto depois de fechar. Guarda nome, figura, pasta dos PDFs, conta pelo nome, onde a pessoa escreve e a pasta das notas. Chave, código e endereço de entrada nunca entram; o host descarta campo que não conhece. Some quando existe matéria. Nada de antes é reescrito, e sem ele a abertura começa do início. A pasta das notas só volta autorizada se já estava autorizada quando foi guardada. Testes: `tests/redesenho-primeira-abertura.test.mjs` e `src-tauri/src/primeira_abertura.rs`.

## Medição de desempenho (roteiro; nada medido ainda)

Ferramenta: `@hona/strobe` 0.44.1, só de desenvolvimento, instalada sem scripts. Usar só `npx --no-install strobe run` e `strobe bench` dentro de `summa-nativo/tauri/`; nunca `up`, `init` nem o daemon. Ela não foi executada ainda.

**Condições.** Release contra release: a de comparação é `summa-slices/orq7/app/Summa-fase2-5bdb46b0.app`; a nova sai do commit a medir. Mac na tomada, sem compilação, suíte ou outra sessão pesada. Mesmo material inventado, mesma janela (1440 × 900, tema claro), aquecimento descartado e rodadas alternadas. Toda abertura passa por `isolamento-captura.mjs`.

| O quê | Como | Resultado |
| --- | --- | --- |
| Abertura | `strobe run --base … --head …` com um roteiro que abre o app isolado, espera a janela pronta e fecha. Preparar os dados fica fora do tempo | até a conversa aparecer |
| Memória | processo do app e os do WebKit dele, 30 s depois de aberto e depois de abrir dois PDFs e um livro | MB |
| CPU parada | 60 s sem uso: janela normal; com chat lateral solto (hoje perto de 4%, pelo cursor); coberta | % |
| Troca de aba | de PDF para Caderno, Plano e Livros, ida e volta | tempo até pintar |
| Digitação | 200 letras no campo, com conversa curta e longa | tempo por letra, pior caso |
| Rolagem | conversa longa do começo ao fim; primeira subida (hoje pula até 100 px) | quadros perdidos e pulo em px |

**A resolver antes de medir**
- O Strobe comanda app nativo pela Acessibilidade do macOS, que estas sessões não têm. Sem ela, aba, digitação e rolagem se medem por dentro da página, com o mesmo código nas duas versões; o Strobe fica com abertura, memória e CPU.
- O alvo nativo do Strobe cria uma pasta de usuário própria. Ele só serve se abrir pelo nosso isolamento; se não der, vale o `strobe run` com o roteiro.
- Uma build release não aceita o canal de teste da de desenvolvimento: falta decidir como ler o tempo por dentro da página nela.

Só entra mudança com ganho medido e fora do ruído. Não se mexe em fonte, KaTeX, nitidez do PDF, cores, animações nem acessibilidade. Se uma otimização pedir migração de dados, ela é escrita aqui antes, com teste; se algo puder se perder, parar e perguntar.
