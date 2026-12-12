# B.11 — Recaptura seleção/tinta no mesmo tamanho (+ par blob)

Fatia de capturas sobre a base `b05dff6` (antes do merge R1). Fecha o par
visual do item "Seleção de texto e tinta" do PARIDADE, que seguia `[~]` só
pelos tamanhos diferentes (fiel 2382×1526 × porte 3200×1606).

## O que foi recapturado

- Bounds 1191×763 semeados dos dois lados (`capturar-153-b11sel.mjs` e
  `provar-tauri-b11sel.mjs`): as 28 fotos `capturas-prova-b11sel/` (7 tempos
  × fiel/porte × claro/escuro) medem **2382×1526 dos dois lados e dos dois
  temas** (conferido por `sips` e olhando as imagens).
- Lado fiel reexecutado pelo orquestrador (2026-12-12, claro e escuro):
  `RESULTADO claro selecao=ok citar=ok envio=ok tinta=ok reaberta=ok` e
  idem no escuro. Lado porte recapturado pelo roteiro da fatia
  (`provar-tauri-b11sel.mjs`), com a sonda republicando o quadro lateral
  depois que a citação assenta no composer (diff só de harness em
  `casca-real/shim-boot.mjs`, função `sondarProvaLateral`).

## Diagnóstico de semente (por que a primeira leva fiel saiu em inglês)

As duas sementes de captura são estruturalmente idênticas e nenhuma grava
`uiLanguage`. A fiel virgem resolve o idioma do locale do sistema
(`language.core.js` `fromSystem`: pt só quando o locale começa com "pt"; o
Electron isolado herdou en desta máquina). O porte virgem cai em pt-BR por
default do shim quando não há idioma salvo. O par saía, portanto, com
idiomas de semente diferentes dos dois lados.

Correção só de harness: `--lang=pt-BR` no spawn do Electron em
`capturar-153-b11sel.mjs`, com comentário do porquê. Nenhum produto mudou.
A diferença de default virgem em si (fiel segue o sistema; porte cai em
pt-BR sem nada salvo) é um achado à parte, registrado no ESTADO como
candidato de escopo da fatia R5 (menu i18n) — aqui ela não é corrigida nem
escondida: o par abaixo é pt-BR dos dois lados por alinhamento de semente.

Ruído de semente que resta e fica fora do escopo do item: o cabeçalho do
tutor mostra `Conversa 1` no porte e o título derivado da citação na fiel
(estado da sessão semeada, não texto de produto). O miolo provado é igual
nos dois lados: selecionar → "Citar" leva o trecho ao composer
(`> (livro-outline.pdf, p. 1)`); ⌘⇧N → "Anotações do material", 1 anotação,
"Nova anotação"/"Editar"/"Remover" com os mesmos textos; tinta salva e
reabre depois de matar o processo.

## Blob (B8#9): segue `[~]`

As fotos do porte `capturas/casca-b11-blob-figura-{claro,escuro}.png`
medem 2382×1526 e o xadrez magenta/lima renderiza nos dois temas, mas a
composição difere da fiel (`casca-b11-blob-153-*`, janela cheia limpa): no
porte a figura é uma janela pequena sobre o assistente de primeira
execução e a legenda sai cortada ("xadrez magenta e limao"). Prova de
renderização sim; par limpo mesmo-tamanho não. A nota do B8#9 no PARIDADE
segue `[~]` com esse motivo; dono: fatia de capturas/sonda GUI da B.11.

## Veredito registrado

- Seleção de texto e tinta: `[x]` — par 2382×1526 nos dois temas, mesma
  semente de idioma (pt-BR), comportamento provado dos dois lados. Fecha a
  DECISÃO B.2 nº 4 no comportamento e no visual.
- B8#9 (blob): `[~]` — par limpo do porte pendente, motivo acima.
