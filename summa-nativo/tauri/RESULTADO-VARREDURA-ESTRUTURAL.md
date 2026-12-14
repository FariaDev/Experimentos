# Varredura estrutural — locale travado, comparador e prova LaunchServices (14/12)

## O que esta fatia entrega

1. **Comparador estrutural** (`scripts/estrutural.mjs` +
   `estrutural-comparar.mjs` + `estrutural-do-log.mjs`): a função
   `despejarEstrutura()` mora no shim entre marcadores
   (`INICIO-ESTRUTURAL`) e é a mesma nos dois lados — no porte pela
   sonda `estrutura` (allowlist `lado_prova_de` + despacho antes do
   lateral), na fiel via CDP (`capturar-153-b6.mjs` com
   `ESTRUTURA_SAIDA`). Cada elemento visível vira um registro:
   caminho DOM, tag, texto próprio, atributos
   (role/aria-label/title/placeholder/alt/value/id de campo), caixa
   arredondada, estilos computados (cor, fundo, borda, fonte,
   peso, display, visibility, opacity, appearance e
   `::placeholder-color`). O comparador reprova texto, atributo,
   presença e estilo; caixa tolera 1 px; fonte (tamanho/família)
   só vira aviso com texto e caixa do pai iguais. Recorte por
   prefixo (`ESTRUTURA_ESCOPO`) para pares cujo fundo diverge por
   mecânica de semente. Testes em `tests/casca-estrutural.test.mjs`
   (8, verdes).
2. **Trava de estado de locale**: fiel sobe com
   `LANG/LC_ALL=pt_BR.UTF-8` + `--lang=pt-BR` e o despejo sai com
   erro se `locale ≠ pt-BR`; o porte decodifica com
   `exigirLocalePt` (exit ≠ 0). Antes, a fiel despejava
   `locale=en-US` (404 linhas nos dois temas) mesmo com a UI em
   português pela semente — despejo recusado, recapturado com
   locale pt-BR.
3. **Canal do despejo no porte**: gravação única via
   `casca_ggb_guardados_gravar` (chave `sonda-estrutura`, arquivo
   no runtime isolado). A reserva em pedaços base64 no `desk.log`
   foi abandonada como canal principal porque o log rotaciona no
   meio de despejos grandes e perde o começo (medido: 228 de 418
   índices sobreviviam).
4. **Sonda do lateral**: o clique único de envio podia cair antes
   do apoio ficar pronto e a pergunta ficava digitada sem enviar
   (foto da varredura). Agora repete até o turno ocupar ou a
   caixa esvaziar (máx. 8), com `envio tentativas=N` no log.
5. **Cor padrão do placeholder**: onde a fiel não tem regra
   `::placeholder`, Chromium pinta rgb(117,117,117) nos dois
   temas e WebKit, rgb(169,169,169) (medido nos despejos). Override
   no shim com a cor medida; as regras fiéis `var(--faint)`
   (específicas) não mudam — conferido nos dois temas.

## Prova de locale do produto (LaunchServices, `open`, sem uiLanguage)

Despejo DOM pela sonda `estrutura`, user-data temporário, app do
bundle aberto pelo caminho que o Lucas abre:

- **Caso A** (LANG=C.UTF-8, AppleLanguages en-BR > pt-BR):
  porte `navigator.language=en-GB`, UI inglês ("Skip to the
  tutor"). Fiel nas mesmas condições (CDP): navigator en-US,
  languages [en-US, en-BR, pt-BR] → `app.getLocale()` en. Virgem
  em inglês dos dois lados.
- **Caso B** (LANG=C.UTF-8 herdado + AppleLanguages pt-BR > en):
  antes da correção, navigator pt-BR e UI inglesa — bug: o Rust
  lia `NSLocale.currentLocale()` (AppleLocale único) e o payload
  da casca não expunha `systemLocale` ao renderer. Correção:
  `primeiro_locale_preferido` sobre `NSLocale.preferredLanguages`
  no Rust, campo `systemLocale` no `casca_config` e
  `desk.systemLocale()` no shim. Depois: UI pt-BR ("Pular para o
  tutor", "Caderno"). AppleLanguages restaurado para
  (en-BR, pt-BR). Teste Rust `locale_preferido_e_a_primeira_lingua_da_lista`.

## Par de configurações com estado travado (os dois temas)

Mesma semente dos dois lados (runtime da fiel copiado para o
porte, com espelho `desk.json` → `estado.json` — sem ele o porte
nasce sem idioma salvo e sem PDFs). Escopo: diálogo de
configurações (`body>dialog:nth-of-type(8)`).

- Textos, atributos e cores: iguais (placeholder corrigido acima).
- Restam **7 CAIXA de 2 px** na seção Matérias nos dois temas
  (porta: linhas 2 px acima; seção 142×144) → `[~]` no ESTADO,
  dono thread, correção em fatia própria.
- Fundo fora do escopo: diálogo de novidades e painel lateral
  divergem por mecânica de semente entre os harnesses (não é
  veredito do par). Relatórios em `galeria-paridade/`
  (`configuracoes-*-estrutural.txt`).

## Índice da galeria refeito

`galeria-paridade/indice.md` reescrito pela regra nova: nenhum
"só antialias" sem estrutural limpo. Mesa/editor/curso/
estatísticas/tutor marcados INVÁLIDO ou pendentes com as listas
de diferenças visíveis da revisão das 02:05; recapturas travadas
ficam para os grupos da varredura completa. Cromo nativo (barra
de título) em lista à parte no índice e `[~]` no ESTADO.
