# Rodada 4 — Parte B, tarefa 13 — Linux

**Estado: parcial — ambiente preparado e abertura verificada; provas de paridade pendentes.** Nenhum item de `PARIDADE.md` foi fechado.

## Base e ambiente

- Porte: `FariaDev/Experimentos`, base `origin/summa-nativo/fase-1` no commit `bb477babf9840b037f56a7297fe3ec84dd073d02`, branch `devin/prova-r4-13-linux`.
- Fiel: `FariaDev/summa`, tag `v1.5.3`, commit `4ff6c30692485c715875035b96467270b3e2a683`, Electron 45.6.1. A pasta `desk` foi exportada com `git archive` para fora dos repos; a referência reutilizou as dependências instaladas, com lockfile idêntico ao da tag. Nada foi escrito no checkout da fiel.
- Ubuntu 22.04.5 LTS, X11/Xvfb com tela 1440 × 960 × 24 e Openbox 3.6.1, WebKitGTK 2.50.4, GTK 3.24.33, tauri-driver 2.2.0, Node 22.24.0, npm 10.9.9 e Rust/Cargo 1.100.0.
- `npm ci` e `npx tauri build --debug --no-bundle` concluíram. O binário ficou em `summa-nativo/tauri/src-tauri/target/debug/summa-nativo-tauri`.
- O roteiro `scripts/prova-barra-janela.mjs` abriu os dois apps em perfis independentes via `scripts/isolamento-captura.mjs`, com fake OpenCode e o curso sintético B9. O título X11 “Summa — Curso sintético B9” foi observado no PID lançado em cada lado, em janela de 1100 × 700 px no tema claro; ambos fecharam com código 0 após Alt+F4. É só uma prova de abertura, não um par de paridade. O portal do ambiente sem PipeWire/RealtimeKit emitiu avisos não fatais; a acessibilidade com Orca ainda não foi testada.

## Escopo da auditoria

| Linha na auditoria | Seção no commit-base | Prova pendente no Linux |
| --- | --- | --- |
| 1148 | [`PARIDADE.md:1160–1163`](../../summa-nativo/fase-1/PARIDADE.md#L1160-L1163) — Tela de configurações inteira | Pares de todas as seções em claro e escuro, incluindo Aparência e Pastas no regime clássico, Leitores em claro e gravação de provedor sintético pela interface. Registrar diferenças e situação da prova de acessibilidade com Orca. |
| 1177 | [`PARIDADE.md:1190–1193`](../../summa-nativo/fase-1/PARIDADE.md#L1190-L1193) — Atalhos da 1.5.3 | Inventário e gestos Linux, pares do menu nativo sem semente B.7 e do editor, incluindo captura, conflito e persistência de combinações com Shift e Alt (Option no macOS). |

As linhas 1148 e 1177 do commit-base não são os cabeçalhos desses itens; os números do pedido referem-se à auditoria de 20/12.

## Pares e medidas

Pendente. Registrar por cenário e tema: tamanho da janela e do viewport, PNGs da fiel e do porte, mapa de diferenças e contagem pixel a pixel, com medidas separadas das diferenças visuais ou funcionais observadas.
