# Redesign: o que muda no comportamento

O desenho está no canvas (rodadas 1 a 10) e em [`README.md`](README.md). Aqui fica só o que muda **o que o app faz**, para não passar como se fosse troca de visual. Nada disto foi aplicado em `desk/` ainda.

**Decisão:** *aprovado* = o Lucas disse que sim; *autonomia* = decidido por mim na rodada 10, com a autonomia que ele deu; *confirmar* = não aplicar sem a resposta dele.

## Mesa e navegação

| Nº | Hoje | No redesign | Onde mexe | Decisão |
| --- | --- | --- | --- | --- |
| 1 | Matérias só em abas no topo | Dois layouts, Lateral e Minimal, escolhidos nas Configurações; ⌘. alterna. No Minimal, uma chave mostra todas as matérias | cabeçalho, estado de interface, atalho novo | aprovado (R9) |
| 2 | Caderno, Livros, GeoGebra, Plano e Configurações abrem cada um de um jeito (tela, painel, janela) | Todos abrem como aba, ao lado dos PDFs. Um + abre os PDFs da matéria e do computador | navegação inteira; é a mudança mais funda | aprovado (R6, R7) |
| 3 | Menu Estudar junta Caderno, Plano, Estatísticas, Anotações, Backup e Compartilhar | O menu sai. Caderno e Plano ficam na lateral; Estatísticas é uma parte do Plano; Anotações, do Caderno; Compartilhar fica na matéria; Backup, nas Configurações | `desk/src/nav-menus.mjs`, `desk/src/study/` | autonomia |
| 4 | Paleta de comandos, Buscar estudos e busca nos PDFs são três telas | Uma busca só, ⌘K. "Procurar dentro dos PDFs" é a última linha dela | `desk/src/command-palette.mjs`, `desk/src/study/study-search.mjs` | autonomia |
| 5 | Peças do Quadro têm abas próprias dentro do painel | Cada peça é uma aba comum | `desk/src/study/quadro/` | autonomia |
| 6 | Opção "1 ou 2 leitores" | O botão "Lado a lado" põe duas abas juntas. Nas Configurações, "Abrir os dois lado a lado" diz como a matéria abre. Com duas folhas, cada uma mostra o nome do PDF; clicar nele troca o PDF da folha, e o que já está na outra troca de lado. Só a aba da folha em foco (o último clique, rolagem ou tecla) leva a cor da matéria | `desk/src/settings/layout-readers-count.mjs` | aprovado (23/12) |
| 7 | Janela mínima de 900 × 650 | Funciona a 720 px de largura, com o tutor embaixo da folha | `desk/main.cjs` (`minWidth`) | autonomia |
| 8 | O app abre na tela de sempre | Abre na mesma lista e página, com uma linha do tutor sobre onde parou: Continuar ou Sessão nova | `desk/src/resume.mjs` | aprovado (R7) |
| 9 | Soltar um PDF só é percebido depois | Enquanto arrasta, a folha mostra onde ele vai cair | `desk/src/pdf/pdf-drop.mjs` | autonomia |
| 31 | O PDF abre branco nos dois temas; "Página escura" se liga em cada leitor | No tema escuro, o PDF abre escuro, no modo de "Página escura do PDF". Pelo menu da folha dá para voltar ao branco, e a escolha fica guardada naquele PDF. Quem já tinha ligado a página escura mantém. Só a exibição muda, nunca o arquivo | `desk/src/pdf/pdf.mjs`, estado de interface | aprovado em 2026-12-22 |

## Tutor

| Nº | Hoje | No redesign | Onde mexe | Decisão |
| --- | --- | --- | --- | --- |
| 10 | Recolher o tutor (⌘\\) esconde a coluna inteira | Sobra o campo de mensagem com o Conferir, e a conversa abre sozinha quando a resposta chega | `desk/src/main.mjs`, composer | aprovado (R8) |
| 11 | Chat lateral é uma coluna ou janela | "Conversa à parte" é uma aba, com "Levar para a sessão" | `desk/src/sidechat/` | autonomia |
| 12 | Medidor de contexto fica à vista | Fica dentro de "Vai junto", com o Resumir. Só aparece fora dali quando estiver perto do limite | `desk/src/context-meter.mjs` | autonomia |
| 13 | Calculadora é uma barra no rodapé | Abre por cima do campo de mensagem e some ao fechar | `desk/src/calc-float.mjs` | autonomia |
| 14 | Escolher outra janela para o Conferir fica num seletor próprio | Fica no menu do clipe | `desk/src/conferir.mjs` | autonomia |
| 15 | Dá para fixar ações na caixa de mensagem | Sai: o clipe já junta todas | `desk/src/composer/composer-pins.mjs` | aprovado em 2026-12-22 (tira uma função) |
| 16 | No modo Livre, a tela abre com leitores vazios | Sem nada aberto, o tutor ocupa a tela | `desk/src/study/free-study-chrome.mjs` | autonomia |

## Estudo

| Nº | Hoje | No redesign | Onde mexe | Decisão |
| --- | --- | --- | --- | --- |
| 17 | A revisão mostra a questão junto com "O que você tentou" e "Onde travou" | Aparece só a questão. A tentativa abre em "Comparar com o que tentei", e só então vem "Como foi?" | `core/review.bend`. **Pede lei:** a tentativa não aparece antes de o aluno pedir | aprovado (R8) |
| 18 | As ações de cada tarefa do Plano ficam sempre à vista | Aparecem ao passar o mouse ou pelo teclado | `desk/src/study/study-plan-view.mjs` | aprovado (R9) |
| 19 | Na rodada sem dicas, o relógio e a entrega dividem espaço com o chat | A coluna do tutor vira a prova: relógio, páginas e Entregar; depois, a nota por questão | `desk/src/study/no-hints-round.mjs`. As leis de `core/laws/rodadasemdicas.bend` não mudam | autonomia |
| 20 | No livro, Revelar, Perguntar aqui e Guardar trecho ficam numa barra no pé | Ficam na página: Revelar sobre o próximo trecho, os outros dois embaixo do trecho atual | `desk/src/livros/leitor.mjs`. As leis de `core/laws/livros.bend` não mudam | aprovado (R9) |
| 21 | O zoom do livro fica no topo; "Leitura ativa" também | Os dois vão para "Mais opções do livro" | `desk/src/livros/leitor.mjs` | aprovado (R9) |

## Configurações, matéria e abertura

| Nº | Hoje | No redesign | Onde mexe | Decisão |
| --- | --- | --- | --- | --- |
| 22 | Configurações é um diálogo com Salvar e Cancelar | É uma aba, e cada opção vale na hora. Campo de pasta ou programa só vale depois de conferido; se falhar, fica o valor antigo e o erro aparece embaixo | `desk/src/settings/` | autonomia |
| 23 | Seções atuais das Configurações | Nove: Aparência, Matérias, Tutor, PDFs, Escrita à mão, Leitura e acesso, Atalhos, Dados e backup, Sobre | `desk/src/settings/settings-chrome.mjs` | autonomia |
| 24 | Cor de acento: Grafite ou Violeta | Cor da matéria ou Grafite. Quem usa Violeta passa para a cor da matéria | `desk/src/accent-state.mjs`, migração do valor salvo | aprovado (R8) |
| 25 | A matéria pode ter `color` no `config.json` (#166) e só o ícone do caderno a usa | A cor passa a marcar aba ativa, Conferir, citação e progresso. Entra uma figura (`figure`), sugerida pelo nome e trocável em Matérias | `desk/config.cjs` **só na leitura do campo novo, sem tocar nos defaults** | autonomia |
| 26 | Não há escolha de desempenho | "Efeitos": Completos ou Leves (sem animação, sombra e desfoque) | `desk/src/settings/display-preferences.mjs` | autonomia |
| 27 | A primeira abertura tem sete passos | Cinco: matéria, PDFs, tutor, escrita e pronto. Ferramentas e tour saem; o Guia cobre os dois. Ver "Configuração inicial", abaixo | `desk/src/setup/` e `core/firstrun.bend` | autonomia |
| 28 | Aviso de atualização é um balão | É uma linha na lateral, acima de Configurações, que abre o diálogo | `desk/src/about-update.mjs` | autonomia |
| 29 | O Guia é uma tela cheia | É uma aba | `desk/src/guide.mjs` | autonomia |
| 30 | O mascote ∫ Σ ∇ aparece na busca vazia do Guia e na página do celular | Sai do Guia; a busca vazia fica só com a frase. Na página do celular ele continua | `desk/src/guide.mjs` | aprovado em 2026-12-22 (tira um desenho) |
| 32 | A conversa à parte usa o modelo com que nasceu; só dá para trocar no aviso do limite grátis | O nome do modelo aparece abaixo da caixa dela e abre o mesmo seletor. A troca vale só para aquela conversa, que nasce com o modelo da principal. Vale também na janela solta. Não mostra esforço: o motor não o troca ali | `desk/src/sidechat/` | autonomia |
| 33 | Com um livro aberto há duas conversas lado a lado: a do livro, dentro dele, e a da sessão, na coluna | A conversa do livro ocupa a coluna do tutor. A da sessão fica guardada atrás dela, e "Mais opções do livro" troca uma pela outra. As duas continuam separadas | `livros/tutor-view.mjs` | autonomia: o quadro mostra uma coluna só; avisar o Lucas |
| 34 | "Nova matéria" abre as Configurações com uma linha em branco | Abre um diálogo com nome, pasta e figura; "Criar matéria" grava na hora. As Configurações continuam editando | `nova-materia.mjs` | quadro `dlg=nov`: avisar o Lucas |
| 35 | Nos diálogos, Cancelar vem primeiro e o principal fica à direita | O principal vem primeiro, à esquerda. Na permissão pedida pelo tutor e em "Abrir este link?", o foco nasce em Cancelar | `dialogs.css`, `chat/chat-dialogs.mjs` | quadros `dlg=*` |
| 36 | O aviso de prova só aparece com o "Vai junto" aberto, com até cinco ações | Fica na linha acima da caixa de mensagem, um aviso por vez: falha ao salvar, sem internet, memória cheia, prova, passividade. Traz Abrir o Caderno (só com revisão vencida), uma oferta (rodada sem dicas até 7 dias antes; antes disso, simulado) e Dispensar. As três ofertas continuam no Plano | `context-notice.mjs`, `study/exam-context-notice.mjs` | pedido de 22/12 |
| 37 | Na Livre, a aba de uma peça não fecha | Fecha. A peça continua guardada e a aba volta pelo cartão da conversa ou ao entrar de novo na sessão. Sem abas, a conversa ocupa a tela | `tabs.mjs`, `study/quadro/quadro-pieces.mjs` | `Mesa13`, `lvo="d"` |
| 38 | As notas do Caderno só respondem ao clique | As teclas 1 a 4 escolhem a nota, só com as notas à vista e fora de campo de texto | `review-keys.mjs` | `Mesa13`, `nto="a"` |
| 39 | A página do livro abre branca no escuro até "Inverter página" | Segue o nº 31: abre escura no tema escuro, com o mesmo filtro do PDF; "Página escura" no menu volta ao branco, livro a livro | `livros/leitor.mjs`, `livros-shim.mjs` | nº 31 |
| 40 | A Mesa maior que a tela que sobrou fica com parte para fora | Encolhe para caber, com 20 px de folga, e guarda o tamanho para quando a tela maior voltar | `geometria.rs`, `janela.rs`, `monitores.rs` | pedido de 23/12 |
| 41 | O padrão de erro diz "Nos últimos 14 dias, 4 dos 6 Errei em Cálculo I foram de conceito." | "Dos seus 6 erros em Cálculo I nos últimos 14 dias, 4 foram de conceito." O texto difere da 1.5.3 de propósito; a conta é a mesma | `locales/*.json` | pedido de 23/12 |
| 42 | O exercício do livro perde expoente e índice: x² vira x2 no cartão, no tutor e no Caderno | O texto guarda x², a₁, 2^(k+1). Fração em pé, raiz e fórmula solta aparecem como imagem da página no cartão. O índice do livro passa à versão 8 e se refaz ao abrir | `livros/indice-linhas.mjs`, `livros/exercicio-recorte.mjs` | pedido de 23/12 |
| 43 | "Resolver" fica sobre a folha e cobre o fim do enunciado | Fica na margem, depois do texto; sem lugar para a palavra, vira um lápis com o mesmo nome | `livros/leitura-pagina.mjs` | pedido de 23/12 |
| 44 | Configurações, Atalhos, Sobre e Guia são diálogos; Configurações pede Salvar | Configurações e Guia são abas; Atalhos e Sobre são seções das Configurações. Cada opção grava na hora; pasta e matéria esperam o tutor acabar. O erro aparece embaixo da linha | `settings/settings-save.mjs`, `config-metodos.mjs`, `guide.mjs` | fatia 12, [lista](configuracoes-antes-e-depois.md) |
| 45 | Matérias se editam numa lista com campos | Uma por vez, em "Editar matéria"; Remover pede confirmação e não apaga PDF nem sessão | `nova-materia.mjs`, `settings/settings-courses.mjs` | fatia 12 |
| 46 | A atualização aparece num painel preso ao aviso | Diálogo com as novidades e os passos. Depois de baixar, reabrir ainda pede um clique, como na 1.5.3 | `update-progress-ui.mjs`, `update-notes.mjs` | fatia 12 |
| 47 | Sem opção de efeitos | **Efeitos: Leves** tira sombras, desfoques de fundo e animações. O desfoque que esconde a resposta no livro fica | `settings/effects.mjs`, `style.css` | fatia 12 |
| 48 | "Buscar nos estudos" tem filtros de conteúdo e de matéria, e ⌘⇧F a abre | ⌘⇧F abre a busca única. Os achados vêm em grupos com "Ver mais"; os PDFs se procuram uma matéria por vez, pela última linha. A mesma página aparece uma vez, não uma por trecho. Anotar continua, no botão da linha ou em ⌘⏎ | `command-palette.mjs`, `palette-studies.mjs` | fatia 13, completa a nº 4 |
| 49 | A abertura guarda só o que virou configuração; fechar no meio recomeça | Guarda a tela e as escolhas em `primeira-abertura.json` e volta ao mesmo ponto. Chave e código nunca entram. O arquivo sai quando a matéria nasce | `src-tauri/src/primeira_abertura.rs`, `setup/setup-flow.mjs` | fatia 14, aprovado em 2026-12-22 |
| 50 | "Outro serviço" abre a lista inteira do OpenCode na própria tela | Mostra quatro serviços; "Ver todos os serviços" traz os demais. Serviço que só entra pelo terminal mostra o comando | `setup/setup-account.mjs` | fatia 14: não está no protótipo, avisar o Lucas |
| 51 | A abertura pergunta quais ferramentas usar e tem um passeio | Os dois saem. As ferramentas nascem ligadas, como na 1.5.3, e se escolhem nas Configurações; o Guia cobre o passeio | `setup/` | nº 27 |
| 52 | Trocar de matéria deixava o leitor da anterior no segundo lugar da folha | O leitor antigo sai. Aparecia ao criar a primeira matéria: duas folhas vazias entre os PDFs | `support.mjs` | defeito do redesenho, achado na fatia 14 |
| 53 | A página do celular mostra o ∫ a pincel | Mostra a marca nova; o mascote continua | `phone/pagina.rs`, `phone-page.css` | fatia 16 |
| 54 | Matérias, pasta dos dados, Xournal++ e backup mostram o caminho inteiro, cortado no fim | A pasta da pessoa aparece como `~` e o corte é no meio. O caminho gravado e a dica não mudam; no Windows fica igual | `settings/display-path.mjs` | pedido de 23/12 |
| 55 | "Restaurar uma versão" traz Cancelar e Salvar configurações | Só Fechar: os ajustes do backup gravam na hora nas Configurações | `backup-panel.mjs` | nº 44 |
| 56 | O Guia descreve pílulas, botão Referências, faixa do leitor e menus que saíram | Descreve as telas novas, com a redação do protótipo onde ela existe | `locales/`, `casca.html` | sobra do desenho antigo |
| 57 | "Gerar simulado" abre o PDF no app do sistema | Abre na folha, em aba, com a prova na coluna do tutor | `study/no-hints-round.mjs` | protótipo; consertos do tutor |
| 58 | No livro, a resposta do tutor aparece pronta; se falha, a pergunta fica só na conversa | O texto aparece enquanto chega, como no chat; se falha, a pergunta e o trecho voltam ao campo | `livros/tutor-view.mjs`, `livro-conversa.mjs` | consertos do tutor |
| 59 | Matérias só em abas no topo, sempre à vista | Com a lateral escondida (Minimal), o mouse no botão ou na borda esquerda a mostra por cima da folha, abaixo da linha do topo: abre em 120 ms e fecha 250 ms depois de sair. Menu aberto, arraste ou foco do teclado a seguram; Esc fecha. Clicar no botão a fixa; esconder com um clique não a reabre até o mouse sair e voltar. No toque não há espiar | `side-nav.mjs`, `side-peek.mjs` | aprovado (23/12) |

## Existe hoje e não tem quadro próprio

Nenhum destes pode sumir. A coluna da direita é a regra para quem for implementar.

**Fechada na fatia 16**, com captura de cada linha: `mesa-arroba` e `mesa-barra`; `mesa-limite`, `mesa-passividade` e `mesa-sem-rede`; `s-nota-ambitus` e `r-prop`; `livros-imagem`, `lv-secoes` e `livros-blocos`; `plano-tarefa-menu`; `cf-*-tutor`; `cf-*-sobre`; `s-celular`.

| Elemento | Onde fica |
| --- | --- |
| @ e / na caixa de mensagem | Continuam, com o desenho dos menus e as mesmas teclas |
| Aviso de passividade, limite grátis, sem internet durante a resposta | Uma linha acima da caixa de mensagem, como a de retomada |
| Nota sugerida pelo tutor e proposta de revisão | Cartão na conversa, igual ao do PDF criado |
| Livro: páginas sem texto, confirmação das seções, ajustes dos blocos | Aviso e lista na folha do livro, com o desenho dos estados vazios |
| Plano: ligar a tarefa ao PDF aberto, trocar, desligar | No menu ⋯ da tarefa |
| Conectar provedores do OpenCode | Dentro de Configurações, Tutor, no mesmo cartão da conta |
| Relatório de problema e triagem | Configurações, Sobre |
| Ambitus | Não abre tela no app: a página dele chega como cartão na caixa de mensagem |
| Página do celular | Mesmos tokens; desenho atual |

## Dependência nova

- A fonte Wix Madefor Text (licença OFL) vem dentro do app, no lugar da IBM Plex Sans. **Aprovada em 2026-12-22.**

## Configuração inicial (rodada 12)

Desenho em `prototipo/Abertura12.dc.html`. Ele troca o `Abertura10`, que tinha dois erros: deixava pular a pasta dos PDFs (o núcleo exige nome e pasta em `canCreate`) e prometia modelos grátis "sem cartão" (o app avisa que o site pode pedir).

| Hoje | No desenho novo | Decisão |
| --- | --- | --- |
| Instala o OpenCode, chama o tutor e só depois mostra as contas | A pessoa escolhe a conta primeiro; a instalação começa por causa da escolha e segue para o login daquela conta | aprovado em 2026-12-22 |
| O programa do Conferir é um detalhe no Pronto | Vira o passo "Onde você escreve?", com Xournal++, outro programa ou papel | aprovado em 2026-12-22 |
| A permissão de Gravação de Tela só aparece como erro no primeiro Conferir | É pedida nesse passo, com a explicação. Pode ficar para depois | aprovado em 2026-12-22 |
| Fechar no meio recomeça a primeira abertura | Precisa guardar o passo e as escolhas, porque o macOS só libera a captura depois de reabrir o app | aprovado em 2026-12-22 |
| Tema e acento em Boas-vindas; som, avisos, atalho global e tamanho do texto no Pronto | Saem daqui. O tema segue o sistema e tudo continua nas Configurações | autonomia |
| Sete passos com cena ilustrada | O símbolo da marca, grande: as barras refinam a cada passo e viram a barra de progresso da instalação | aprovado, junto com a marca |

Não muda: a matéria só nasce em "Criar a matéria"; "Estudar sem matéria" continua como saída; soltar arquivo vale na janela inteira; a pasta de notas aparece no resumo e o cofre do Obsidian é só uma oferta; em `empty` a tela começa na matéria e não mostra a linha Notas. Os nove erros da instalação mantêm os textos de hoje.
