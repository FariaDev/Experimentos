# Prova de campo macOS — VoiceOver (B.11, item 13)

## Ambiente e artefatos

- macOS **26.6.2 (25G83), arm64**, conta de teste; VoiceOver **10 (993)**.
  Voz principal Samantha (en-US), detecção automática de idiomas ligada,
  verbosidade de fala alta e Painel de Legendas ativo nas quatro corridas.
- Porte **0.1.0** instalado em Aplicativos a partir de
  `Summa Nativo Tauri_0.1.0_aarch64.dmg` do
  [CI 49198085940](https://github.com/FariaDev/Experimentos/actions/runs/49198085940),
  commit `fc31f1b0eb474f22c32a05aa221134734ddebc8b`. A base do ramo
  `t3/leitores-de-tela` usada para esta prova (`b876c453`) acrescenta
  documentação/evidências sem alterar o código do artefato.
  SHA-256 do ZIP (id 16710604089), conferido com o publicado no run:
  `8e95e0dae25256512216d03b95755fb3a5a06524219e032159ebd865016ae90f`.
  SHA-256 do DMG:
  `4de5a2215af03fc80907f4b8ae23638aa15072a0316f701c567ca97f0cde6026`.
  Assinatura ad hoc; `codesign --verify --deep --strict` aceitou o
  bundle `dev.fariaexperiments.summa-nativo-tauri`. WKWebView/WebKit:
  `21624.5.1.11.3`.
- Fiel **v1.5.3**, `4ff6c30692485c715875035b96467270b3e2a683`,
  Electron **45.6.1**, de uma cópia de `desk` extraída de `git archive`.
  Dependências instaladas apenas nessa cópia com `npm ci --ignore-scripts`
  e `node node_modules/electron/install.js`.
- Um app por vez, para cada tema, com uma base isolada nova
  (`prova-barra-janela.mjs` / `isolamento-captura.mjs`, adaptação
  macOS via stdin conforme o roteiro). Mesmo **Curso sintético B9**,
  pt-BR, janela principal 1100 × 700 pontos, sem PDF carregado.
  Conferi o marcador no título nativo do PID lançado antes de
  capturar. O porte mostrou também dados sintéticos da demonstração
  (p. ex. o exercício do Plano e “Conversa 1”); a fiel mostrou a
  sessão nova com data/hora. Não comparei esses valores como rótulos.

## Como ler a evidência

As transcrições são amostras da propriedade `content of last phrase`
do **VoiceOver** após cada gesto, em ordem. Não são uma leitura da
árvore AX nem uma gravação de áudio. `|` separa mudanças de frase
na janela de amostragem (inclusive dicas do próprio VoiceOver).
Uma linha sem mudança não prova silêncio se o cursor não avançou
ou se o leitor repetiu o mesmo texto. A numeração é local a cada
bloco de teclas.

- `w`: VO+F2 (título); `f`: VO+F4 (foco de teclado).
- `t` / `b`: Tab / Shift+Tab; `r` / `l`: VO+→ / VO+←.
- `d` / `u`: VO+Shift+↓ / VO+Shift+↑ (interagir/sair de grupo).
- `q`: ⌘, (abrir Configurações); `e`: Escape.

As capturas são da tela com o Painel de Legendas ativo. O caminho
local da pasta sintética foi tarjado nas imagens e substituído por
`[pasta sintética]` nas frases que o incluem.

## Sequência comparada

- **Principal:** título “Summa — Curso sintético B9”. VO+→ percorre
  Matérias, Livre, Nova matéria, Caderno, GeoGebra, Livros, Plano,
  Estudar, Buscar ações e Configurações. O ciclo de Tab passa
  pelo link “Pular para o tutor”, seletor da matéria e ações do
  cabeçalho, depois “Referências de estudo”/“Enunciado”, “Nenhum
  material Documento de Enunciado”, Mais opções, Abrir, Pasta, Pedir ao
  tutor, Formulário & apoio, divisor do tutor, sessão, Chat lateral,
  Nova sessão, Mais opções, divisor do compositor, “Mensagem para o
  tutor”, Anexar, Referências (selecionado), Enviar, modelo/esforço e
  calculadora. O compositor foi anunciado como `text entry area`.
- **Lateral solta:** título nativo “Chat lateral”; após entrar na
  região, a ordem de controles a partir do cabeçalho é Chat lateral
  novo → Mais opções do chat lateral → Trazer de volta à Mesa →
  Fechar o chat lateral → Fora da sessão principal (imagem) →
  Atualizar contexto → Mensagem no chat lateral (`text entry area`)
  → Anexar. Por elemento, o VoiceOver lê também o texto estático
  e “Enviar mensagem” como `dimmed button` no compositor vazio
  (registrado na fiel nos dois temas e no porte escuro).
- **Modal Configurações (Matérias):** “Configurações” → “Buscar”
  (`search text field`) → Matérias (`current page`), Leitores,
  Abas, Recursos da mesa, Aparência e avisos, Pastas e programas →
  Nome da matéria e Pasta dos PDFs → Escolher, Remover, Adicionar
  matéria, Cancelar e Salvar. Na fiel, o log da pasta dos PDFs com
  Tab reteve apenas a dica de edição nos dois temas; VO+F4 no
  escuro confirmou o rótulo “Pasta dos PDFs da matéria”. Não testei
  edição nem salvamento.
  Escape voltou à “Mensagem para o tutor”, previamente focada, como
  confirmado por VO+F4.

## Evidências por app, tema e superfície

| App / superfície | Claro | Escuro |
| --- | --- | --- |
| Fiel / principal | [Fala](fiel-claro-principal.txt) · [Painel](fiel-claro-principal.png) | [Fala](fiel-escuro-principal.txt) · [Painel](fiel-escuro-principal.png) |
| Fiel / lateral solta | [Fala](fiel-claro-lateral.txt) · [Painel](fiel-claro-lateral.png) | [Fala](fiel-escuro-lateral.txt) · [Painel](fiel-escuro-lateral.png) |
| Fiel / modal | [Fala](fiel-claro-modal.txt) · [Painel](fiel-claro-modal.png) | [Fala](fiel-escuro-modal.txt) · [Painel](fiel-escuro-modal.png) |
| Porte / principal | [Fala](porte-claro-principal.txt) · [Painel](porte-claro-principal.png) | [Fala](porte-escuro-principal.txt) · [Painel](porte-escuro-principal.png) |
| Porte / lateral solta | [Fala](porte-claro-lateral.txt) · [Painel](porte-claro-lateral.png) | [Fala](porte-escuro-lateral.txt) · [Painel](porte-escuro-lateral.png) |
| Porte / modal | [Fala](porte-claro-modal.txt) · [Painel](porte-claro-modal.png) | [Fala](porte-escuro-modal.txt) · [Painel](porte-escuro-modal.png) |

## Divergências — paridade parcial

1. **Lateral solta, claro e escuro — foco inicial.** Após “Soltar
   em outra janela”, a fiel põe o foco em “Mensagem no chat lateral”,
   anunciado como `text entry area`. No porte, o VoiceOver chega ao
   conteúdo web da janela (dica para entrar no grupo), e VO+F4 lê
   `nothing has keyboard focus`. O compositor existe e depois
   recebe o foco com Tab; nessa posição o nome e o papel foram
   anunciados corretamente. O porte também anuncia “Sempre por cima
   ligado” no cabeçalho; a opção começa ligada no porte e desligada
   na fiel isolada, portanto é uma diferença de estado, não um nome
   incorreto.
2. **Modal, claro e escuro — volta do ciclo de Tab/Shift+Tab.** Na
   fiel, Tab de Salvar vai a Buscar e Shift+Tab de Buscar vai a
   Salvar. No porte, há duas teclas sem anúncio novo entre esses
   controles, nos dois sentidos. As sondas VO+F4 no escuro
   identificaram, na ida, `Summa — Curso sintético B9 web content
   has keyboard focus` e `Seções das configurações and 3 more
   items form has keyboard focus`; na volta, as mesmas paradas em
   ordem inversa. Nenhum controle da janela principal por trás do
   modal recebeu foco durante o percurso registrado, mas o ciclo
   não se manteve só nos controles acionáveis do diálogo.
   Escape fechou e restaurou o foco nos dois apps.
3. **Principal, claro e escuro — estado e volta do ciclo.** A fiel
   anuncia “Configurações menu pop up **collapsed** button”; no
   porte, “Configurações menu pop up button”, sem o estado fechado.
   Também faltou `collapsed` para o seletor da matéria, Plano,
   Estudar, Sessão e Mais opções do tutor. Depois de “Expandir
   calculadora” houve um Tab sem fala nova no porte antes de “Pular
   para o tutor”; VO+F4 no escuro informou foco no conteúdo web
   raiz. Isso não interrompeu o percurso de Busca a Configurações,
   leitor e tutor. No ciclo da lateral também houve um Tab sem fala
   entre Anexar e Chat lateral novo no porte.

Não observei uma região inteira muda nem rótulo trocado que
impedisse encontrar um dos controles-alvo após navegar. As
divergências de foco/estado acima impedem aceitar paridade completa.
Não alterei o código; a prova é de uma VM, sem NVDA/Orca, PDFs
carregados ou gravação de áudio.
