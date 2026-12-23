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
| Tutor ligando, com erro, sem internet e resposta interrompida | `tutor=lig`, `err`, `net`, `ret` | ok: `mesa-ligando`, `mesa-erro-tutor`, `mesa-sem-rede`; resposta parada no meio ok: `s-parada` (o texto vinha dobrado enquanto o tutor escrevia; corrigido) |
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
| Marcas do livro (lista e nota); prova do capítulo | regra dos menus | ok: `lv-marcas`, `s-capitulo-pergunta`, `s-capitulo-resposta` (perguntas postas à mão; o caminho até ela é o do quiz) |

## Fatias seguintes

| Fatia | Superfícies | Quadro |
| --- | --- | --- |
| 8 | Conversa à parte em aba, com modelo (ok: `aparte`, `aparte-modelo`, `solta-modelo`); Livre (ok: `livre`); janela pequena e tela cheia (ok nos dois temas: `mini`, `cheia`) | `ver=apa`, `cheia=true`, `Mini10` |
| 9 | Caderno: revisão, todos, notas, tentativa e fim (ok: `caderno-aberto`, `caderno-fim`, `caderno-notas`, `caderno-todos`); anotações ok: `r-anot`; proposta de revisão ok: `r-prop`; escolha de material: a mesma lista de `r-todos`; dentro do Caderno não foi fotografada | `ver=cad` |
| 10 | Prova de treino na Livre: não existe no app, porque a rodada nasce no Plano e a Livre não tem Plano. "Gerar simulado" (no Plano) cria o PDF e o abre na folha | `ver=sim` |
| 12 | As nove seções, Efeitos, provedores e modelos grátis, backup e restauração, Guia, atalhos, novidades, relatar, Sobre, atualização na lateral, compartilhar matéria (ok: as nove seções, Efeitos, provedores e modelos grátis sem conta, Guia, atalhos, Sobre, editar e remover matéria, atualização; claro, escuro, inglês, 1024, 720 e Minimal). Backup com pasta, versões e prévia da restauração ok: `s-backup`, `s-restaurar`, `s-previa`. Conta ligada: não vista, pede conta de verdade | `ver=cfg&sec=…`, `ver=gui`, `dlg=atu` |
| 13 | ⌘K vazio, com resultado, sem resultado e "Procurar dentro dos PDFs" (ok: os quatro, claro e escuro, inglês, 720; abrir sessão, abrir PDF e anotar pelo teclado; cada sessão uma vez, com os trechos abaixo, e a primeira linha nasce escolhida: `w-pal1`). achado do Caderno ok: `r-pal`; de conversa à parte ok: `s-parte` | `dlg=pal` |
| 14 | Os 30 quadros, com os nove erros de `falha` (ok: todos, com os botões da janela no centro da marca; claro e escuro; inglês, 1024 e 720; caminho inteiro no app com tutor falso, fechar no meio e voltar, criar a matéria). Permissão de tela negada, "Reabrir agora" e instalação de verdade: teste do Lucas, pedem o sistema | `Abertura12` |
| 16 | Página do celular ok: `s-celular` (marca nova, claro e escuro, pt e en, código vencido). O script dela não carregava e nenhuma foto saía; corrigido. O envio de um celular de verdade é teste do Lucas | tokens e marca |
| 16 | Ícone em 16, 32, Dock e 256 ok: `s-icones`. Em 16 px a primeira barra se perde e as quatro viram três; o ∫ se lê | `marca/icone-16`, `icone-32` |
| 16 | Impressão: `materials/print.css`, `pdf-template.css` e `pdf-models.css` iguais aos da 1.5.3; é o estilo do documento, sem marca. PDF do tutor visto em `r-pdf` | sem quadro |
| 16 | GeoGebra ok: `s-geogebra`. O applet fica em português também no inglês, como na 1.5.3 (`ggb.html`, `language:'pt'`) | tokens |
| 16 | Ambitus ok: não tem tela própria; a página chega como cartão na caixa: `s-nota-ambitus` | cartão da caixa |
| 16 | "Relatar um problema": o diálogo abre, mas o relatório não é montado, porque `triageReport` e `triageOpenIssue` da 1.5.3 nunca foram portados: `s-relatar`. Falta do porte, fora do redesenho | `triage.mjs` |
| 16 | Menu do sistema: textos conferidos no `menu.rs` e nos catálogos; não aberto na tela, porque pede o mouse | `menu.rs` |
| 16 | Restaurar uma versão: saiu o "Salvar configurações", que não salvava nada ali | `s-restaurar` |

## Em toda tela

| O que conferir | Estado |
| --- | --- |
| Claro e escuro; português e inglês; 1440, 1024 e 720 px | ok: `s-telas-1024-en-escuro`, `s-telas-720-pt-claro` e as folhas de cada fatia. "1440" sai com 1191 px quando a TV está desligada |
| Lateral e Minimal | ok: `s-minimal`. A lateral escondida fica fora do Tab |
| Vazio | ok: Caderno, Livros, Livre e matéria sem PDF. Esta mostrava duas folhas vazias; agora uma |
| Carregando e erro | ok: GeoGebra, tutor ligando e com erro, quiz e geração (`w-*`), backup |
| Texto comprido | ok: nome de matéria comprido corta com reticências (`s-cores-*`); caminho corta no meio (`s-pasta`) |
| Teclado e foco | ok: contorno só no teclado nas seções das Configurações e do Guia; nenhum botão sem nome acessível nas seis telas, em três larguras. A 720 px o nome da linha da lateral sumia enquanto a dica aparecia; corrigido em `side.css`. Setas, Enter e Esc conferidos por evento, não por tecla física |
| Escondido | ok: auditoria nas oito telas; nada com `hidden` aparece nem recebe Tab |
| Movimento reduzido | ok, por medida: com a opção ligada só cor, sombra e opacidade ainda mudam |
| Sete cores, cor livre e Grafite | ok, nos dois temas: `s-cores-claro`, `s-cores-escuro` |
