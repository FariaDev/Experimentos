# RESULTADO B.11 — F6: material gerado/promoção com menus abertos

Achado F6 da revisão de paridade: o sub-item D2/D3 (material
gerado pelo tutor e promoção a matéria) estava `[x]` sem
nenhum menu aberto dos dois lados, e as fotos do par estavam
em estados diferentes (fiel com o material semeado aberto;
porte pós-sonda com "Nenhum material").

## O que faltava (sonda D2D3, 2026-12-12)

`RESULTADO-B11-D2D3.md`: "Os menus de gerar PDF/promover não
foram abertos em nenhum dos lados; as capturas mostram o
estado da aba Livre." A prova era sonda + arquivos, sem par
visual do menu.

## Capturas desta fatia (13/12, estados iguais dos dois lados)

Semente idêntica nos dois lados (sessão livre `s1` com o
material sintético `Aula-base.pdf` selecionado/aberto, tutor
ligado, pt-BR):

- Fiel (`capturar-153-b11d2d3.mjs`, novo `SUMMA_B11D2D3_MENU=1`:
  clique CDP no `button[aria-label="Mais opções da sessão"]`):
  `capturas-prova-b11d2d3/153-{claro,escuro}-livre-menu.png`.
- Porte (`provar-tauri-b11d2d3.mjs`, `SUMMA_B11D2D3_SEM_SONDA=1`
  + `SUMMA_B11D2D3_MENU=1`: gestos abrem o material e clicam o
  `•••` da sessão; semente com `uiLanguage:'pt-BR'`):
  `capturas-prova-b11d2d3/tauri-{claro,escuro}-livre-menu.png`.
- Composites: `capturas/par-f6-material-menu-{claro,escuro}.png`
  (fiel | porte, 4764×1526).

Menu aberto dos dois lados, mesmos itens, mesma posição:
`Montar PDF`, `Adicionar à matéria…`, `Criar matéria`.
Estados iguais antes do menu: material aberto com o aviso
"Este arquivo não é um PDF válido…" e botão "Abrir outro",
tutor ligado ("Pergunte aqui." / "automático").

## Diferenças medidas (AE, fuzz 8%, área de conteúdo sem titlebar)

| par | pixels diferentes |
|-----|-------------------|
| claro | 19.640 px (0,56% de 3.501.540) |
| escuro | 7.680 px (0,22%) |

Resíduo de bordas de glifo e sombra do menu (WebKit ×
Chromium), mesmas caixas, itens e quebras nos dois temas. A
moldura da janela (titlebar escura da fiel × clara do porte no
tema claro) é a diferença pré-existente da casca, fora do
painel.

Correção de harness no caminho: a semente do porte não fixava
`uiLanguage` e o boot saía em inglês; a semente agora fixa
`pt-BR` como a da fiel (equivalente ao `-AppleLanguages` do
lado fiel).

## Veredito

Sub-item D2/D3 segue `[x]`, agora com par visual de menu
aberto nos dois temas e estados iguais
(`RESULTADO-B11-D2D3.md` + este adendo). A equivalência exata
de motores no Linux continua `[~]` no mesmo sub-item, como já
registrado no PARIDADE.
