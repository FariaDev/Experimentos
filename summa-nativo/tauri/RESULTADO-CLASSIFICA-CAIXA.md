# Classificação CAIXA/ESTILO — pares travados da varredura de paridade (leitura)

Base `8946179` (branch `t3/classifica-caixa`). Só leitura: nenhum
código de produto foi mudado, nenhum app foi lançado e nenhum
cargo/npm rodou. Fontes: `fase-1/galeria-paridade/indice.md`,
todos os `*-estrutural.txt` da galeria (contagens e deltas
recontados dos relatórios publicados), `fase-1/ESTADO.md`
(MARCOs da varredura estrutural, G3, G2, G1 e do fix textarea, e a
lista `[~]` em "Varredura — diffs estruturais e inválidos"),
`RESULTADO-VARREDURA-G4.md` e `RESULTADO-VARREDURA-G1/G2/G3.md`.

## Critério aplicado (Lucas, obrigatório)

Diferença de motor só vale se forem **só bordas de glifo, com as
mesmas caixas de texto e quebras de linha, nos dois temas**.
Caixa diferente em **mais de 1 px é layout real a corrigir** (o
comparador estrutural já usa tolerância de 1 px, então toda linha
`CAIXA` publicada já passou desse corte). Serialização de cor
(ex.: `oklab(...)` com casas decimais a mais num motor) e defs
internos de SVG (`mask`/`clippath` que um motor despeja e o outro
omite) são diferença de **motor de serialização**, não de layout:
classificados à parte, com justificativa. `ESTILO` de cor/estado
que muda o que se vê (fundo, borda, opacidade, placeholder) não é
serialização: é layout real quando as cores medidas diferem de
verdade (ex.: 118 × 128), e só é motor quando é a mesma cor com
outra grafia (ex.: `10.8333px` × `10.833333px`).

Resumo do veredito em uma linha por grupo está na seção final,
junto da lista ordenada de fatias. Convenção das tabelas:
veredito `layout-real` = corrigir no porte; `motor` = aceitável
como diferença de serialização/harness, sem correção de produto;
`layout-real (já corrigido)` = o defeito já foi corrigido no
código mesclado (`dcef461`) e só falta revalidar em recaptura.

## (a) Matérias 2 px — configurações (diálogo), 7 CAIXA por tema

| tela | tema | falhas | veredito preliminar | evidência numérica | fatia proposta |
|---|---|---|---|---|---|
| configurações (Matérias) | claro | 7 CAIXA | layout-real | 6 de 7 com dy=2 (linhas 2 px acima no porte); seção h144→142 (dh=2); dx=dw=0 em todas; zero TEXTO/ATTR/ESTILO (mesmas quebras) | Shim CSS do diálogo de config em `casca-real/shim-boot.mjs`: fixar line-height/espaço da linha acima da seção Matérias em 2 px |
| configurações (Matérias) | escuro | 7 CAIXA | layout-real | Idêntico ao claro, caixa por caixa (mesmos [x,y,w,h] dos dois lados) | Idem (a mesma regra vale nos dois temas) |

Prova pelo critério: quebras e textos iguais, mas as caixas de
texto/controles estão 2 px deslocadas (> 1 px) — não é só borda
de glifo. É a deriva de 2 px já registrada como `[~]` no ESTADO
("CAIXA 2 px Matérias — dono: thread").

## (b) Próximos mesa/curso G1 — 12 CAIXA de 1–4 px por tema

| tela | tema | falhas | veredito preliminar | evidência numérica | fatia proposta |
|---|---|---|---|---|---|
| mesa (Caderno) | claro | 12 CAIXA | layout-real | Botões Próximos h51→50; span de vencimento h16→15; dy até 3 (botão 2: y282→279); contêiner do grupo h217→213 (dh=4); dx=dw=0 | Shim CSS das linhas da lista do Caderno (`review-notebook.css` via `shim-boot.mjs`): line-height explícito do span de vencimento |
| mesa (Caderno) | escuro | 12 CAIXA | layout-real | Mesmos valores do claro | Idem |
| curso (cartão) | claro | 12 CAIXA | layout-real | Mesmos 12 deltas (matriz/série): h51→50, h16→15, dy até 3, contêiner dh=4 | Idem (mesma regra da lista) |
| curso (cartão) | escuro | 12 CAIXA | layout-real | Mesmos valores | Idem |

Prova pelo critério: x/larguras idênticos e mesmo texto, mas a
altura da caixa de texto do vencimento muda de 16 para 15 px e o
empilhamento desloca até 3 px (> 1 px) nos dois temas — arredondamento
de line-height entre motores virando layout medido. O fundo
mesa/curso (título da sessão, placeholder do composer) está fora
destes recortes e pertence ao grupo (f).

## (c) Estatísticas G1 — 7 CAIXA (claro) / 9 falhas (escuro)

| tela | tema | falhas | veredito preliminar | evidência numérica | fatia proposta |
|---|---|---|---|---|---|
| estatísticas (diálogo) | claro | 7 CAIXA | layout-real | Diálogo h607→604 (dh=3, dy=1); tabela h56→54 (dh=2); seção/p dy=2; chevron dy=2; dx=dw=0 | Shim CSS de `study-stats` (`shim-boot.mjs`): line-height da tabela/seções |
| estatísticas (diálogo) | escuro | 9 (7 CAIXA + 1 ATTR + 1 FALTA) | layout-real | Mesmas 7 CAIXA do claro + botão × com `title=null` na fiel × `"Fechar"` no porte (ATTR) e `div "Fechar"` presente só na fiel (FALTA) | Idem + paridade do tooltip `title`/`div` do × |
| estatísticas — marcador "Contando agora" | claro/escuro | fora do despejo (foto) | layout-real | Quadrado na fiel × redondo no porte; o despejo não mede `border-radius`, a evidência é a foto nos dois temas | Shim CSS: `border-radius` explícito do marcador com a forma da fiel |
| estatísticas — anel de foco no × | claro | fora do despejo (foto) | motor (estado de captura) | Anel só no porte na foto; no escuro o despejo confirma divergência de `title`/tooltip, não de anel | Sem fatia de produto; travar foco na recaptura do harness |

Prova pelo critério: diálogo/tabela/seção com dh de 2–3 px e
dy=2 (> 1 px) = layout real. O marcador é diferença de forma
visível nos dois temas (não é glifo): layout real. No escuro, o
tooltip "Fechar" é presença/ausência medida no despejo (ATTR +
FALTA), não serialização: layout real.

## (d) Leitor G2 (estante) — 15 CAIXA de 2–4 px + cores do campo arXiv

| tela | tema | falhas | veredito preliminar | evidência numérica | fatia proposta |
|---|---|---|---|---|---|
| leitor (estante) | claro | 16 (15 CAIXA + 1 ESTILO) | layout-real | Cartão h559→555 (dh=4); linhas do `dl` h15→14 com dy=2–3; progresso dy=2; botão dy=3 (h30→29); borda arXiv rgb(118)×rgb(128) | Shim CSS `livros-estante` (`shim-boot.mjs`): métrica das linhas do `dl` + `border-color` do campo arXiv com o token da fiel |
| leitor (estante) | escuro | 17 (15 CAIXA + 2 ESTILO) | layout-real | Mesmas 15 CAIXA + fundo arXiv rgb(59)×rgb(32) e borda rgb(133)×rgb(128) | Idem + `background` do campo arXiv por tema |

Prova pelo critério: capa idêntica nos dois lados (mesma caixa
[279,77,258,348] e pixels iguais — aí sim só motor de pintura, sem
falha) prova que o par está travado; o corpo do cartão, porém,
desloca 2–3 px e perde 4 px de altura (> 1 px): layout real. As
cores do arXiv são valores diferentes de verdade (não grafia):
layout real nos dois temas; o placeholder do campo já está igual
(rgb(117) dos dois lados) e não entra na fatia.

## (e) Editor G2 (anotação) — 18 falhas por tema, passo/scroll/overlays

| tela | tema | falhas | veredito preliminar | evidência numérica | fatia proposta |
|---|---|---|---|---|---|
| editor — passo da barra | claro | 18 no par (5 TEXTO/ATTR do passo contam aqui) | layout-real | Fiel `"6 / 6"` / "Passo 6 de 6" × porte `"0 / 2"` / "Passo 0 de 2"; dicas trocadas; `opacity` do Perguntar 1×0,45; segmentos dw até 18 px (82×82×163 × 73×73×181) | Fatia do núcleo de leitura (`casca-real/src/livros/leitura-dados.mjs` + `livros-shim.mjs`): alinhar `revelarNaSecao`/passo inicial e total da seção (renderer idêntico; divergência no core/host) |
| editor — passo da barra | escuro | 18 no par | layout-real | Idêntico ao claro | Idem |
| editor — scroll do canvas | claro/escuro | 2 CAIXA do par | layout-real | Canvas y −228 (fiel) × +112 (porte): dy=340, mesma caixa 620×877 | Mesma fatia do núcleo: scroll-into-view do passo revelado na abertura |
| editor — overlays da página | claro/escuro | 2 FALTA + 2 SOBRA do par | layout-real | Fiel monta `span` (+`i` na faixa) onde o porte monta 2 `div` no contêiner da página | Mesma fatia: marcação dos overlays de blocos/seleção igual à da fiel |
| editor — placeholder textarea | claro | 2 ESTILO do par | layout-real (já corrigido) | Fiel rgb(100) × porte rgb(117) nos 2 textareas (nota e lateral) | Nenhuma fatia nova: `dcef461` (merge `85d6319`) restringiu o override a `input::placeholder`; revalidar em recaptura |
| editor — placeholder textarea | escuro | 2 ESTILO do par | layout-real (já corrigido) | Fiel rgb(168) × porte rgb(117) | Idem (`dcef461` + recaptura) |
| editor — setas do campo "p." | claro/escuro | 0 no despejo (só foto) | layout-real | Caixa idêntica [343,309,64,30] e `appearance:auto` dos dois lados; o porte (WebKit) pinta o spinner e a fiel (Chromium) não | Shim CSS escopado: `#study-note-page::-webkit-inner-spin-button/::-webkit-outer-spin-button{display:none}` em `shim-boot.mjs` |

Prova pelo critério: passo, scroll (340 px) e overlays mudam
texto, presença e posição muito além de 1 px — layout real de
estado, não de glifo. O placeholder é o único item já corrigido
no código: a classificação dele é "revalidar", não "corrigir".

## (f) Tutor G3 (lateral) — 55 falhas por tema

| tela | tema | falhas | veredito preliminar | evidência numérica | fatia proposta |
|---|---|---|---|---|---|
| tutor — bolhas e selo | claro | 55 no par (42 CAIXA) | layout-real | Selo OpenCode 66→68 px (dw=2); bolha do usuário h72→64 (dh=8), texto dy=4, ações dy=8; resposta dy=8–14 (p3 y246→232); painel/contêiner dy até 22 em cadeia; larguras iguais (375) e mesmos textos/quebras (p h24=24) | Shim CSS das bolhas do lateral (`sidechat-message-view`/`tutor-chat.css` via `shim-boot.mjs`): padding/line-height da bolha e do selo |
| tutor — bolhas e selo | escuro | 55 no par (42 CAIXA) | layout-real | Mesmos deltas do claro | Idem |
| tutor — placeholder composer | claro | 1 ESTILO do par | layout-real (já corrigido) | Fiel rgb(100) × porte rgb(117) (`var(--faint)` vencido pelo override) | Nenhuma fatia nova: `dcef461`; revalidar em recaptura |
| tutor — placeholder composer | escuro | 1 ESTILO do par | layout-real (já corrigido) | Fiel rgb(168) × porte rgb(117) | Idem (`dcef461` + recaptura) |
| tutor — botão enviar/textarea (despejo relançado) | claro/escuro | 10 ESTILO + 1 ATTR + parte das CAIXA | motor (artefato de harness) | Porte despeja com rascunho `"o que é limite?"` restaurado (textarea h76→86); nas fotos das duas fases os dois botões estão apagados sobre a caixa vazia | Sem fatia de produto; recaptura do tutor sem relaunch com rascunho (harness) |
| tutor — rodapé p. 1 | claro/escuro | 1 SOBRA por tema | motor (artefato de semente) | `span "leitura-teste.pdf p. 1"` só no porte; fiel sem material aberto; `Só aqui`/`Atualizar contexto` iguais | Sem fatia de produto; alinhar a semente (PDF aberto/nenhum) na recaptura completa |

Prova pelo critério: nas bolhas, texto e quebras são os mesmos
(nenhum `TEXTO` no painel), mas as caixas verticais diferem de
2 a 14 px (> 1 px) nos dois temas — layout real pela regra do
Lucas, ainda que a causa provável seja métrica de fonte/padding
entre motores. Os 10 `ESTILO` do botão enviar e o `ATTR value`
não são produto: são o estado do relaunch da sonda, provado pelas
fotos com os dois lados vazios.

## (g) G4 sistema — Leitores, Abas, Recursos, Aparência, Pastas, paleta, setup

| tela | tema | falhas | veredito preliminar | evidência numérica | fatia proposta |
|---|---|---|---|---|---|
| config-leitores | claro | 45 (43 CAIXA + 2 ESTILO) | layout-real (CAIXA); motor (ESTILO) | `legend` w87/42 (fiel) × 720 (porte), dw até 678; dy acumulado até 11; seção h861→850 (dh=11). Os 2 ESTILO são `font-size:10.8333px × 10.833333px` (mesmo valor, outra grafia) | Shim CSS do fieldset/`legend` do diálogo (`shim-boot.mjs`): neutralizar o rect do `legend` no WebKit; ESTILO sem fatia |
| config-leitores | escuro | 45 (43 CAIXA + 2 ESTILO) | layout-real (CAIXA); motor (ESTILO) | Idêntico ao claro | Idem |
| config-abas | claro | 22 CAIXA | layout-real | Cada linha de toggle abre ~7 px a mais; dy até 30 (último rótulo y364→393); seção h393→430 (dh=37); larguras iguais, zero TEXTO/ATTR/ESTILO | Shim CSS das linhas de toggle do diálogo (`shim-boot.mjs`): line-height/espaço das linhas |
| config-abas | escuro | 22 CAIXA | layout-real | Idêntico ao claro | Idem |
| config-recursos | claro | 64 CAIXA | layout-real | Mesma deriva do Abas por ~14 linhas: dy até 109; seção h832→940 (dh=108); zero TEXTO/ATTR/ESTILO | Idem (mesma regra de toggle do diálogo) |
| config-recursos | escuro | 64 CAIXA | layout-real | Idêntico ao claro | Idem |
| config-aparência — densidade | claro | 111 no par (8 ESTILO) | layout-real | Densidade "Padrão" na fiel × "Compacta" no porte (cor/fundo/peso dos 2 botões trocados); mesma semente sem campo de densidade | Shim de estado/config (`casca-real/estado-shim.mjs`, conferir `config-shim.mjs`): default de densidade = Padrão, igual ao da fiel |
| config-aparência — densidade | escuro | 111 no par (8 ESTILO) | layout-real | Idêntico (default invertido nos dois temas) | Idem |
| config-aparência — deriva | claro/escuro | 103 CAIXA do par | layout-real | Deriva de toggle do Abas/Recursos: dy até 34; seção h1015→1057 (dh=42) | Fatia de toggle acima (mesma regra) |
| config-pastas — captura/provedores | claro | 87 (46 CAIXA + 7 ESTILO + 3 TEXTO + 2 ATTR + 26 FALTA + 3 SOBRA) | layout-real | Hints invertidos: fiel "A captura de janela não está disponível… conecte o Ambitus" × porte "Abra o programa e clique em Escolher…"; fiel lista ChatGPT/OpenAI e Grok/xAI "Não conectado" + Entrar/chave de API (26 FALTA no porte) × fallback do porte "O OpenCode não respondeu… `opencode auth login`" (SOBRA); `opacity` 0,65/0,5 × 1 | Ligar os provedores de verdade (`casca-real/provedores-shim.mjs` + `src/opencode-providers.mjs`) e usar a mesma checagem de disponibilidade de captura dos dois lados (shim/host) |
| config-pastas — captura/provedores | escuro | 83 (45 CAIXA + 2 ESTILO + 2 TEXTO + 1 ATTR + 29 FALTA + 4 SOBRA) | layout-real | Mesma inversão de hints/provedores (contagens de CAIXA com dy até 96) | Idem |
| paleta ⌘K — seção Matérias | claro | 65 no par | layout-real | `div36` fiel `"Matérias"` × porte `"Layouts"`; item `"Matéria: Livre"` ausente no porte (a lista sobe uma seção) | Catálogo da paleta do porte (`casca-real/src/`, arquivo das ações de layout): incluir a seção Matérias e suas ações |
| paleta ⌘K — seção Matérias | escuro | 87 no par | layout-real | Mesma ausência nos dois temas | Idem |
| paleta ⌘K — itens de captura | claro | parte das 65 | layout-real | Fiel desabilita "Conferir Xournal++"/"Escolher outra janela…" com nota "A captura de janela não está disponível…" (FALTA da nota, `opacity` 1×0,72) × porte ativos com chip `⌘J` (SOBRA) | Mesma checagem de disponibilidade da fatia de Pastas, aplicada ao catálogo |
| paleta ⌘K — itens de captura | escuro | parte das 87 | layout-real | Fiel desabilita com "Espere a resposta terminar." (tutor ocupado na sessão) × porte com tutor desligado; mesma ausência de Matérias | Idem + semente com o mesmo estado do tutor na recaptura |
| setup-virgem (assistente) | claro | 5 (3 ESTILO + 2 SOBRA), 0 CAIXA | motor | `oklab(0.309184 0.000014022 0.00000619888 / 0.11)` × `oklab(0.309186 0 0 / 0.11)`: mesma cor, casas decimais do motor. 2 SOBRA são `mask/path` e `clippath/rect` internos do SVG do hero (defs que o despejo da fiel omite). 1 ESTILO é o `:hover` do cursor sobre o cartão Violeta na foto da fiel (rgb(232) × transparente) | Nenhuma fatia de produto. Opcional (harness): normalizar `oklab`/defs no comparador para não reabrir como falha |
| setup-virgem (assistente) | escuro | 4 (2 ESTILO + 2 SOBRA), 0 CAIXA | motor | `oklab(0.924934 0.0000422001 0.000018537 / 0.11)` × `oklab(0.92494 0 0 / 0.11)` + mesmos 2 defs; sem o hover do claro | Idem |

Prova pelo critério, por subgrupo do G4:

- **Leitores/Abas/Recursos/Aparência (deriva):** textos, atributos
  e quebras iguais (zero `TEXTO/ATTR` em Abas/Recursos; larguras
  iguais), mas as caixas de texto deslocam de 11 a 109 px em
  cascata (> 1 px) nos dois temas. Pelo critério do Lucas isso é
  layout real a corrigir, mesmo com a causa enraizada no motor
  (`legend` com rect de 720 px no WebKit; respiro de linha entre
  Chromium e WebKit). O veredito "IGUAL-C" do relatório G4 não se
  sustenta sob a regra nova: IGUAL-C pressupunha aceitar a deriva.
  Só os 2 `ESTILO` de `font-size` de Leitores são motor puro
  (mesmo valor, grafia distinta) e os `rect` de `legend` são o
  sintoma de motor dentro de um defeito de layout real.
- **Aparência (densidade):** estado de produto invertido com a
  mesma semente — layout real por definição (não é glifo nem
  serialização).
- **Pastas/paleta (captura e provedores):** texto, presença e
  estado invertidos entre os lados — layout real; a paleta
  escura soma o estado do tutor da semente, que a recaptura deve
  travar igual antes de reclassificar essa parte.
- **Setup:** zero `CAIXA` nos dois temas; as 5/4 falhas são
  serialização `oklab`, defs internos de SVG e (só no claro) o
  `:hover` da posição do cursor na foto. Motor aceitável, sem
  fatia de produto.

### Backup e novidades (fora das letras a–g, incluídos para fechar o G4)

| tela | tema | falhas | veredito preliminar | evidência numérica | fatia proposta |
|---|---|---|---|---|---|
| backup (diálogo) | claro | 22 (21 CAIXA + 1 SOBRA) | layout-real | Coluna +12 px mais larga no porte (303→315; campo 180→192); dy ≤ 1, dw=12 em 16 linhas; SOBRA do tooltip "Fechar" sobre o × no porte; spinners dos campos 24/30/10 visíveis só no porte (foto) | Shim CSS do diálogo de backup (`shim-boot.mjs`): larguras da coluna + esconder spin-buttons de número |
| backup (diálogo) | escuro | inválido (porte não abriu em 3 tentativas) | sem veredito (limite de harness) | O relatório de 36 FALTA ficou só na base e mede o painel ausente, não produto | Recaptura do escuro (harness: popover Estudar › Backup sem disputa de foco) antes de classificar |
| novidades (diálogo) | claro/escuro | 0 / 0 | motor (nada a classificar) | Diálogo idêntico nos dois temas, zero falhas | Nenhuma fatia |

## Fatias de correção sugeridas (ordem proposta)

Ordem: primeiro os defeitos de estado/produto (independem de
métrica), depois as métricas de layout por tela, por fim a
revalidação em recaptura. Uma fatia por subgrupo; nada aqui foi
implementado.

1. **Densidade default (Aparência)** — default Compacta → Padrão
   no estado do porte (fatia mínima, defeito de produto puro).
   Arquivo provável: `casca-real/estado-shim.mjs` (conferir
   `config-shim.mjs`).
2. **Pastas: provedores + disponibilidade de captura** — ligar
   `opencodeProviders` (sair do stub que cai em "O OpenCode não
   respondeu…") e usar a mesma checagem de captura dos dois
   lados. Arquivos prováveis: `casca-real/provedores-shim.mjs`,
   `casca-real/src/opencode-providers.mjs` (+ checagem no
   host/shim). Destrava a fatia 3.
3. **Paleta: seção Matérias + itens de captura** — incluir
   "Matérias"/"Matéria: Livre" no catálogo do porte e aplicar a
   checagem de disponibilidade da fatia 2 aos itens de captura.
   Arquivo provável: módulo do catálogo ⌘K em `casca-real/src/`
   (o mesmo que monta as ações de layout).
4. **Editor: passo inicial do núcleo de leitura** — alinhar
   revelação/total da seção à fiel (6/6), token dos segmentos e
   dicas. Arquivos prováveis:
   `casca-real/src/livros/leitura-dados.mjs` + `livros-shim.mjs`
   (renderer idêntico; divergência no core/host).
5. **Editor: scroll de abertura + overlays** — scroll-into-view
   do passo revelado (fim dos 340 px) e marcação `span`/`i` dos
   overlays igual à da fiel. Arquivos prováveis: módulos de
   página/blocos do leitor no porte (`leitura-pagina.mjs`,
   `blocos-view.mjs`) na mesma fatia do núcleo.
6. **Tutor: métricas das bolhas** — padding/line-height da bolha
   do usuário, da resposta e do selo OpenCode (fechar os 42
   CAIXA dos dois temas). Arquivos prováveis: CSS do lateral via
   `shim-boot.mjs` sobre `src/sidechat/sidechat-message-view.mjs`.
7. **Leitor: cartão da estante + campo arXiv** — line-height das
   linhas do `dl`/corpo (fechar 4 px de altura e dy de 2–3) e
   cores `border`/`background` do arXiv por tema. Arquivo:
   override em `shim-boot.mjs` sobre `livros-estante.css`.
8. **Mesa/curso: linhas "Próximos"** — line-height explícito do
   span de vencimento (16×15 e o dy acumulado do grupo).
   Arquivo: override em `shim-boot.mjs` sobre
   `review-notebook.css`.
9. **Estatísticas: diálogo, marcador e tooltip** — line-height
   de tabela/seções (607×604), `border-radius` quadrado do
   marcador "Contando agora" e paridade do `title`/tooltip
   "Fechar" do × (escuro). Arquivo: override de `study-stats` em
   `shim-boot.mjs`.
10. **Config: deriva de toggles (Abas/Recursos/Aparência)** —
    espaço/line-height das linhas de toggle que hoje acumula
    29–109 px. Arquivo: override do diálogo de config em
    `shim-boot.mjs`. (Fatia irmã da 8/9, mesmo padrão de fix.)
11. **Config: `legend` de Leitores** — neutralizar no shim o
    rect de largura cheia do `legend` do WebKit que desloca os
    fieldsets (dy até 11). Arquivo: `shim-boot.mjs` (escopo do
    diálogo de config). Os 2 `ESTILO` de `font-size` não têm
    fatia: são motor aceitável.
12. **Config: Matérias 2 px** — fechar os 2 px da seção Matérias
    dos dois temas. Arquivo: `shim-boot.mjs` (mesma família das
    fatias 10–11; pode ir junto se o fix de linha for o mesmo).
13. **Backup: larguras, spinners e tooltip** — coluna 303→315,
    spin-buttons dos campos numéricos escondidos como no
    Chromium e tooltip "Fechar" que não aparece ao abrir.
    Arquivo: `shim-boot.mjs` (diálogo de backup). O escuro
    depende antes da recaptura do harness.
14. **Editor: spinner do campo "p."** — esconder o spin-button
    do WebKit só em `#study-note-page`, igualando a pintura da
    fiel sem tocar no CSS fiel. Arquivo: `shim-boot.mjs`.
15. **Revalidação em recaptura (sem código novo)** — recapturar
    editor (G2) e tutor (G3) já sobre `dcef461` para confirmar o
    `ESTILO` de placeholder textarea zerado nos dois temas, e
    recapturar tutor/backup-escuro sem os artefatos de relaunch/
    semente. Opcional de harness: normalizar `oklab` e defs de
    SVG no comparador para o setup não reabrir como falha.

## Resumo por grupo (uma linha cada)

- (a) Matérias: 7/7 CAIXA de 2 px nos dois temas — layout-real.
- (b) Próximos mesa/curso: 12 CAIXA por par (1–4 px) — layout-real.
- (c) Estatísticas: 7 CAIXA + tooltip no escuro (9) + marcador
  quadrado×redondo — layout-real (anel de foco = estado de captura).
- (d) Leitor: 15 CAIXA (2–4 px) + cores arXiv (16/17 falhas) —
  layout-real.
- (e) Editor: passo 6/6×0/2, scroll de 340 px e overlays —
  layout-real; placeholder textarea já corrigido (`dcef461`),
  revalidar; setas do "p." — layout-real de pintura WebKit.
- (f) Tutor: 55 falhas (42 CAIXA nas bolhas) — layout-real;
  placeholder já corrigido (`dcef461`); botão enviar e rodapé
  p. 1 são artefatos de harness/semente (motor).
- (g) G4: Leitores/Abas/Recursos/Aparência com deriva de
  11–109 px — layout-real sob a regra de 1 px (só os 2
  `font-size` de Leitores são motor); densidade invertida,
  Pastas e paleta sem Matérias — layout-real de estado;
  setup (oklab/SVG/hover) — motor aceitável, sem fatia.
