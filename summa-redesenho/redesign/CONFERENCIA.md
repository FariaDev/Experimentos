# Conferência do redesign no porte

Tudo o que abre, aparece ou avisa no app, para nada ficar com a cara antiga. O inventário saiu do `casca.html`, das folhas CSS e do protótipo em 2026-12-22.

**Como marcar.** Uma linha só fecha com captura do app, em claro e escuro, ao lado do quadro do protótipo ou da regra do design system. "Só trocou a cor" não fecha. Os três estados são: *falta*, *ver* (existe, mas ninguém olhou a tela) e *ok*, com o nome da captura (cada uma em `-claro` e `-escuro`, salvo quando o nome já diz).

As 30 linhas do [`redesign-comportamento.md`](redesign-comportamento.md) e a tabela "Existe hoje e não tem quadro próprio" fecham do mesmo jeito, uma por uma.

## Falhas das fatias 1 a 7, já corrigidas

| Onde | Quadro | Estado |
| --- | --- | --- |
| Seletor de modelo (tutor) | `Mesa10`, `menu=mo` | ok: `modelo-lista`, `modelo-busca`, `modelo-busca-vazia`, `modelo-esforco-lista`, `modelo-esforco-segmentos` |
| Seletor de modelo (Livros) | `Mesa10`, `menu=mo` | ok: `lv-modelo` |
| Aviso de prova (`context.exam*`), acima da passividade | linha acima da caixa | ok: `prova-aviso` |
| Padrão de erro no Caderno (`review.pattern`), em "Todos" | uma linha neutra | ok: `caderno-padrao`; o porte nunca calculava o padrão |
| Livre vazia e com a peça em aba | `Mesa13`, `lvo="d"` | ok: `livre-vazia`, `livre-quadro` |
| Notas do Caderno, com as teclas 1 a 4 | `Mesa13`, `nto="a"` | ok: `caderno-nota` |
| Página do livro no escuro | nº 31 | ok: `livros-livro` |
| "Pensando" | `Movimento12` | ok: `pensando` |
| Foto pelo celular | `Mesa10`, `dlg=foto` | ok: `foto-celular` |

## Mesa, tutor e caixa de mensagem (fatias 4 a 7)

| Superfície | Quadro | Estado |
| --- | --- | --- |
| Um PDF, dois PDFs, Minimal, 720 px | `lay=lado`, `lay=min` | ok, capturas das fatias 4 a 7 |
| Tutor recolhido e desligado | `tutor=des` | ok, capturas das fatias 4 a 7 |
| Menu + das abas e "Ver todos" | `menu=abre` | ok: `mesa-abas-mais`, `r-todos` ("Ver todos" fechava no mesmo clique; corrigido) |
| Menu ⋯ da folha, sumário, marcas, busca no PDF | `menu=ai`, `am`, `ax` | ok: `mesa-folha-menu`, `mesa-folha-marcas`, `mesa-folha-busca`; `r-sum` (sumário, com PDF inventado) |
| PDF que não abre e soltar arquivo | `pdf=err`, `pdf=solta` | ok: `mesa-pdf-erro`, `mesa-soltar`. "Procurar o arquivo" do quadro não existe: ligar as marcas a outro caminho é função nova |
| Trecho selecionado: Citar e Anotar | regra dos menus | ok: `mesa-selecao` |
| Lista de sessões, com os separadores, e sessão antiga só para leitura | `menu=ses` | ok: `mesa-sessoes`, `mesa-antiga`, `r-ses` (com o separador antes de "Organizar sessões") |
| Menu ⋯ do tutor | `menu=mt` | ok: `mesa-tutor-menu` |
| Menu do clipe | `menu=cl` | ok: `mesa-clipe` |
| "Vai junto", com contexto e Resumir; aviso só perto do limite (nº 12) | `menu=ju` | ok: `mesa-vai-junto`, `mesa-memoria` |
| Calculadora | `menu=ca` | ok: `mesa-calculadora` |
| Tutor ligando, com erro, sem internet e resposta interrompida | `tutor=lig`, `err`, `net`, `ret` | ok: `mesa-ligando`, `mesa-erro-tutor`, `mesa-sem-rede`; resposta interrompida no meio não vista: o tutor falso entrega o texto de uma vez |
| Sessão nova e retomada: Continuar ou Sessão nova (nº 8) | `tutor=nova`, `ret` | ok: `mesa-retomar`, `r-nova` |
| Limite grátis, passividade e fila: uma linha acima da caixa | regra da retomada | ok: `mesa-limite`, `mesa-passividade`, `mesa-fila` |
| Passos do tutor, erro no passo e tentar de novo | `tutor=longa` | ok: `mesa-passos`, `mesa-passos-fechados` |
| Anexo na caixa, `@` e `/` | regra dos menus | ok: `mesa-anexo`, `mesa-arroba`, `mesa-barra` |
| Atividade, gráfico e PDF criado, na conversa e em aba | `ver=pec`, `tutor=longa` | ok na atividade: `mesa-atividade`, `mesa-peca-fechada`, `mesa-peca-aberta`, `mesa-peca-aba`; PDF criado ok: `r-pdf`; gráfico não visto: a atividade criada pelo tutor falso não é achada na conversa |
| Livre sem nada aberto: o tutor ocupa a tela (nº 16) | `materia=livre` | ok: `livre-claro-720-pt`, `livre-escuro-1024-en` |
| Modelo de PDF, ajustar imagem, outra janela, matéria nova | `dlg=pdf`, `img`, `jan`, `nov` | ok: `mesa-pdf-tutor`, `mesa-ajustar`, `mesa-recortar`, `mesa-outra-janela`, `mesa-nova-materia` |
| Remover matéria, encerrar por hoje, marcar com nome, abrir link | `dlg=enc`, regra do diálogo | ok: `mesa-encerrar`, `mesa-marca-nome`, `mesa-link`; remover matéria fica nas Configurações (fatia 12) |
| Toast, Desfazer e avisos do sistema | regra do aviso | ok: `mesa-aviso`, `r-desf` (Desfazer devolve o item) |

## Fatia 10

| Superfície | Quadro | Estado |
| --- | --- | --- |
| Plano: próxima prova, ofertas, tarefas, observações | `ver=pla` | ok: `plano`, `plano-1024-en` |
| Menu do PDF da tarefa | regra dos menus | ok: `plano-tarefa-menu` |
| Editar e adicionar prova | regra dos campos | ok: `plano-editar-prova` |
| Estatísticas: gráfico, dica, tabela, tentativas | `plano=e` | ok: `estatisticas`, `estatisticas-1024-en` |
| Estatísticas: 30 dias, revisões, uso do tutor, cronômetro | `plano=e` | ok: `estatisticas-30dias-fim` |
| Estatísticas: outros períodos, matéria e apagar | regra dos menus | ok: `estatisticas-menu` |
| Estatísticas na Livre, sem o Plano | sem quadro | ok no claro: `estatisticas-na-livre-1024-en` |
| Prova: gerar, tentando e corrigida | `tutor=prova` | ok: `prova-gerar`, `prova-tentando`, `prova-corrigida` |

## Fatia 11

| Superfície | Quadro | Estado |
| --- | --- | --- |
| Estante: destaque, linhas, importar | `ver=liv` | ok: `livros-estante`, `livros-importando`, `livros-estante-1024-en` |
| Estante vazia e link do arXiv errado | regra dos vazios | ok: `livros-vazia`, `livros-invalido` |
| Confirmar as seções | folha do livro | ok: claro e escuro (`lv-secoes`) |
| Livro: página, trilha, Revelar, Perguntar aqui, Guardar trecho | `livro=true` | ok: `livros-livro`, `livros-livro-1024-en`, `livros-720` |
| Ler como texto | `livro=true` | ok: `livros-texto` |
| Sumário e Mais opções do livro | `menu=liv` | ok: `livros-sumario`, `livros-menu` |
| Pergunta da seção, com resposta e com erro | `livro=true` | ok: `livros-quiz`, `livros-quiz2`; erro sem texto técnico, em pt e en: `w-quiz-erro`; exercício conferido: `w-ex-conferido` |
| Exercício: dica, tentativa, resposta | `pagina=98` | ok: `livros-exercicio`, `livros-exercicio2` |
| Página só de imagem; ajustes dos blocos | folha do livro | ok: `livros-imagem`, `livros-blocos` |
| Conversa do livro, trecho anexado, coluna recolhida | uma coluna só | ok: `livros-conversa`, `livros-perguntar`, `livros-recolhido` |
| Marcas do livro (lista e nota); prova do capítulo | regra dos menus | marcas ok: `lv-marcas`; prova do capítulo não vista: só aparece no fim de um capítulo lido |

## Fatias seguintes

| Fatia | Superfícies | Quadro |
| --- | --- | --- |
| 8 | Conversa à parte em aba, com modelo (ok: `aparte`, `aparte-modelo`, `solta-modelo`); Livre (ok: `livre`); janela pequena e tela cheia (ok nos dois temas: `mini`, `cheia`) | `ver=apa`, `cheia=true`, `Mini10` |
| 9 | Caderno: revisão, todos, notas, tentativa e fim (ok: `caderno-aberto`, `caderno-fim`, `caderno-notas`, `caderno-todos`); anotações ok: `r-anot`; proposta de revisão ok: `r-prop`; escolha de material vista pela mesma lista em `r-todos`, não dentro do Caderno | `ver=cad` |
| 10 | Prova de treino na Livre: ver | `ver=sim` |
| 12 | As nove seções, Efeitos, provedores e modelos grátis, backup e restauração, Guia, atalhos, novidades, relatar, Sobre, atualização na lateral, compartilhar matéria (ok: as nove seções, Efeitos, provedores e modelos grátis sem conta, Guia, atalhos, Sobre, editar e remover matéria, atualização; claro, escuro, inglês, 1024, 720 e Minimal). Ver: backup com pasta escolhida e restauração, conta ligada | `ver=cfg&sec=…`, `ver=gui`, `dlg=atu` |
| 13 | ⌘K vazio, com resultado, sem resultado e "Procurar dentro dos PDFs" (ok: os quatro, claro e escuro, inglês, 720; abrir sessão, abrir PDF e anotar pelo teclado; cada sessão uma vez, com os trechos abaixo, e a primeira linha nasce escolhida: `w-pal1`). achado do Caderno ok: `r-pal`; de conversa à parte: ver | `dlg=pal` |
| 14 | Os 30 quadros, com os nove erros de `falha` (ok: todos, com os botões da janela no centro da marca; claro e escuro; inglês, 1024 e 720; caminho inteiro no app com tutor falso, fechar no meio e voltar, criar a matéria). Ver: permissão de tela negada e "Reabrir agora", instalação de verdade | `Abertura12` |
| 16 | Página do celular, impressão, ícone no Dock e na janela, GeoGebra, Ambitus, peças antigas, menu do sistema | tokens e marca |

## Em toda tela

- Claro e escuro; português e inglês; 1440, 1024 e 720 px; Lateral e Minimal.
- Vazio, carregando, erro e texto comprido.
- Teclado, foco à vista, Esc e movimento reduzido.
- As sete cores de matéria, uma cor livre e Grafite, ao menos uma vez cada.
