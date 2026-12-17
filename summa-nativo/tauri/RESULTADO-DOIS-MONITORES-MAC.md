# Dois monitores no macOS (B9#2): posição lógica

Prova física em 17/12/2026, com a TV ligada como segunda tela. O Duet
autorizou em 11:35 e deu OK para a correção em 11:56.

## Telas (NSScreen → CG)

| tela | origem | tamanho | escala |
|---|---|---|---|
| Retina (primária) | 0,0 | 1470×956 | 2 |
| LG TV | -1920,-365 | 1920×1080 | 1 |

O espelhamento estava desligado. O script recusa a prova com uma tela só ou com espelhamento.

## Cenários

- `tv`: bounds `-1800,-265 1100×700` semeados, inteiros na TV.
- `fora`: bounds fora de todas as telas, a 500 px da borda direita. A 1.5.3 cai no `placeWindow`, em `desk/lib.cjs:64`.

As duas apps rodaram nos dois temas, isoladas por `isolamento-captura.mjs`, sem dados reais.

## Resultado (posição onde a janela nasceu, `janela.swift`)

| cenário | 1.5.3 | porte antes (md5 `7d723b58`) | porte depois (md5 `2555dd4f`) |
|---|---|---|---|
| tv, claro e escuro | -1800,-265 | -900,-132 | -1800,-265 |
| fora, claro e escuro | -1845,-315 | -923,-157 | -1845,-315 |

Nos quatro casos, depois da correção o porte nasce na LG TV em
1100×700, igual à 1.5.3.

## Causa

No macOS as coordenadas globais já são pontos. O tao converte um
`PhysicalPosition` pela escala da própria janela, que nasce na primária
a 2×. Por isso `PhysicalPosition(x × escalaDoAlvo)`, com o alvo a 1×,
dividia as coordenadas por 2.

A correção é `geometria::posicao_para_aplicar(plataforma, x, y, escala)`:
- no macOS, devolve `Logica(x, y)`;
- nos outros SOs, devolve `Fisica(x × escala, y × escala)`, que é o comportamento anterior, sem mudança.

## Arquivos

- Correção: `src-tauri/src/geometria.rs` e `src-tauri/src/lib.rs`.
- Teste puro: `testes_posicao_aplicada`.
- Prova: `scripts/prova-dois-monitores.mjs`.
- Evidência: `provas-dois-monitores/antes` (a 1.5.3 e o porte antes) e `provas-dois-monitores/depois`. Cada caso tem um JSON e um PNG.

## Lacunas

- Windows e Linux com monitores de escalas mistas não foram provados fisicamente. A prova (a) da fatia de runner, Xvfb com 2 telas, cobre o Linux.
