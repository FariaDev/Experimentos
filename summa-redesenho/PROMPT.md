# Redesenho da Summa: tela principal primeiro, depois o resto

Quero que você redesenhe a interface da Summa quase do zero. A meta é ficar
bom de verdade, não só arrumado. Você tem liberdade: pode questionar o layout,
a hierarquia, a identidade visual e até decisões que já foram aprovadas. A
única condição é dizer o que mudou e por quê. Se achar que algo atual já está
certo, mantenha e diga isso também.

## O que é a Summa

Um app de estudo local (Electron) que fica **ao lado** de um programa de
escrita à mão (Xournal++ por padrão). O aluno abre os PDFs da matéria (apostila,
lista, formulário) em dois leitores lado a lado, conversa com um tutor
(OpenCode) que **não dá a resposta antes da tentativa**, e resolve à mão no
outro app. O botão Conferir manda a página escrita para o tutor. Há também as
abas Caderno (revisão espaçada), GeoGebra, Livros, Livre (estudo sem matéria)
e Plano.

Leia antes de desenhar:

- `AGENTS.md`: regras do projeto.
- `CONTEXT.md`: vocabulário do domínio.
- `docs/design/DECISOES.md`: o visual que vale hoje, com tokens, acentos e
  telas aprovadas.
- `docs/design/carbon-r2/`: protótipos HTML da rodada atual.
- `docs/design/marca/`: marca, nome e movimento.
- `docs/agents/customizar.md`: o que o `config.json` permite hoje.

## O que pode mudar

Tudo que é visual e de organização da tela, por exemplo:

- layout;
- disposição dos painéis;
- barra de abas e cabeçalhos;
- composer;
- tipografia;
- cores e acentos;
- densidade;
- ícones;
- movimento;
- a marca (∫ Summa, *Solvitur ambulando*).

Isso inclui a identidade inteira e tudo que está em `docs/design/DECISOES.md`
e `docs/design/marca/`. Essas decisões são o ponto de partida, não um limite:
foram aprovadas porque eram o melhor que havia na época. Se você tiver algo
melhor, proponha, mesmo que contrarie uma decisão aprovada:

- outra tipografia;
- outra paleta;
- outro logotipo;
- outro movimento;
- outra forma de dispor a tela.

Mostre a proposta ao lado da versão atual e diga o que se ganha e o que se
perde. Quem decide sou eu, então pode ousar.

## O que fica

- **Dois apps.** A Mesa fica ao lado do programa de escrita. Não desenhe canvas
  de tinta dentro da Mesa. Pense no uso com as duas janelas dividindo a tela.
- **O GeoGebra, o pdf.js e o KaTeX ficam.** O PDF nunca é alterado; só a
  exibição muda.
- **O tutor não entrega a resposta antes da tentativa.** Nenhuma tela pode
  mostrar a solução antes disso.
- **Texto na tela:**
  - sem sobretítulo (o rótulo pequeno acima do título);
  - sem subtítulo desnecessário;
  - antes de cada frase, pergunte o que o aluno perderia sem ela.
- **Os padrões atuais continuam padrão até eu escolher.** O visual novo entra
  primeiro como protótipo; depois, se eu aprovar, como padrão ou como opção nos
  Ajustes.
- **Dois idiomas, PT e EN.** O inglês costuma ser mais curto e o português mais
  longo: desenhe para o texto mais longo.

## Boas práticas que espero ver

- **Contraste WCAG AA.** O teste de contraste do app pede 5:1 nos botões cheios.
- **Teclado e acessibilidade:**
  - foco visível;
  - tudo alcançável pelo teclado;
  - movimento reduzido respeitado;
  - alvos de clique confortáveis.
- **Telas de 1024 a 1920 px de largura.** Inclua o caso da Summa em meia tela
  ao lado do Xournal++.
- **Claro e escuro desde o início.** Não deixe para depois.
- **Tokens.** Cor, espaço, raio e tipo saem de variáveis, não de valores soltos.
- **Os três sistemas.** O app roda em macOS, Windows e Linux; repare na barra de
  título e nos atalhos de cada um.
- **Todos os estados:**
  - vazio;
  - carregando;
  - erro;
  - tutor desligado;
  - resposta longa com fórmulas;
  - conversa com dezenas de mensagens.

## Personalização

Hoje os Ajustes já têm:

- em Aparência e avisos: tema, acento, densidade, tamanho do texto do chat,
  largura da coluna de leitura, tamanho das fórmulas e página escura do PDF;
- em Recursos da mesa: botões e recursos que podem ser ligados e desligados.

Quero que o redesenho proponha **o que vira opção**. Exemplos:

- disposição dos painéis (chat à direita ou à esquerda, um ou dois leitores);
- densidade;
- tipografia;
- acentos;
- variações do visual novo.

Prefiro **poucos conjuntos coerentes** a dezenas de chaves soltas: cada opção é
mais uma combinação a manter e testar. Diga quais você deixaria de fora e por
quê.

## Como entregar

1. **Comece pela tela principal:** matéria aberta, dois PDFs lado a lado e o
   tutor.
2. **Faça uma rodada nova em `docs/design/carbon-r3/`,** no mesmo formato da
   `carbon-r2/`: HTML que abre no navegador, com troca de tema e acento.
3. **Desenhe duas ou três direções diferentes,** não variações da mesma. Cada
   uma deve cobrir:
   - 1440 e 1024 px;
   - claro e escuro;
   - estados reais.
4. **Escreva um `decisoes.md` na rodada,** no formato do
   `docs/design-loop/decisoes.md`: cada escolha com as opções, a sua
   recomendação e o porquê.
5. **Não mexa em `desk/` até eu aprovar uma direção.** Depois disso, a ida para o
   app é em fatias pequenas, com os testes de janela passando (eles dependem dos
   ids dos elementos).
6. **Com a tela principal aprovada, siga para o resto, nesta ordem:**
   1. Ajustes;
   2. primeira abertura (setup);
   3. abas Caderno, Livros, GeoGebra, Livre e Plano;
   4. site (`site/`), que mostra uma demonstração do app e deve acompanhar o
      visual novo.

## Capturas do app de hoje

Todas saíram de um runtime de teste. Os PDFs, a matéria e a conversa são
inventados. A resposta do tutor é do motor falso dos testes, por isso só ecoa o
caminho do PDF.

**Tela principal**

| | |
| --- | --- |
| 1440, claro | ![](capturas/01-principal-1440-claro.png) |
| 1440, escuro | ![](capturas/02-principal-1440-escuro.png) |
| 1024, escuro | ![](capturas/03-principal-1024-escuro.png) |
| 1024, claro | ![](capturas/04-principal-1024-claro.png) |

**Abas**

| | |
| --- | --- |
| Caderno vazio | ![](capturas/05-caderno.png) |
| Livros vazio | ![](capturas/06-livros.png) |
| GeoGebra (o applet não carrega no runtime de teste; no app real ele ocupa a área em branco) | ![](capturas/07-geogebra.png) |

**Primeira abertura**

| | |
| --- | --- |
| Boas-vindas | ![](capturas/10-setup-boas-vindas.png) |
| Como funciona | ![](capturas/11-setup-como-funciona.png) |

**Ajustes**

| | |
| --- | --- |
| Matérias | ![](capturas/20-ajustes-materias.png) |
| Leitores | ![](capturas/21-ajustes-leitores.png) |
| Abas | ![](capturas/22-ajustes-abas.png) |
| Recursos da mesa | ![](capturas/23-ajustes-mesa.png) |
| Aparência e avisos | ![](capturas/24-ajustes-avisos.png) |
| Pastas e programas | ![](capturas/25-ajustes-pastas.png) |

**Site**

O site tem seções que entram com a rolagem. Na captura de página inteira, elas
aparecem como uma faixa vazia no fim.

| | |
| --- | --- |
| 1440 | ![](capturas/30-site-1440.png) |
| Celular | ![](capturas/31-site-celular.png) |

Se precisar de outra captura, gere com os helpers de `desk/tests/helpers.mjs`
(`launchDesk`, `seedCourse`, `writeDeskJson`, `tinyPdf`), sempre com material
inventado. Material de curso real não entra em captura.
