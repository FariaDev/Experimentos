# Rodada 4 — tarefa 13 — Windows

**Estado: parcial.** Base do porte: `bb477babf9840b037f56a7297fe3ec84dd073d02` (`origin/summa-nativo/fase-1`). Referência: release Windows `v1.5.3` de FariaDev/summa, somente leitura. VM Windows Server 2022.

| Critério | Evidência desta rodada |
| --- | --- |
| L1148 — Configurações inteiras, nos dois temas, com o mesmo tamanho de janela | 10 estados da 1.5.3 por tema; falta o porte e a comparação pixel a pixel. |
| L1148 — Salvar provedores pela interface | Pendente: verificar no armazenamento isolado e após reabrir, sem contas ou chaves reais. |
| L1177 — Todos os atalhos da 1.5.3, incluindo Shift e Alt, conflito e persistência no editor | Guia e editor capturados na 1.5.3 nos dois temas; ainda faltam o porte, a comparação, o menu nativo e o restante dos gestos. |

Consulta inicial: `summa-nativo/fase-1/{ESTADO,PARIDADE,DEVIN}.md`, resumos das três rodadas, provas anteriores de paridade visual e atalhos Windows. O plano `orq5/plano-reabertos-20-12.md` não está no topo testado. As provas anteriores não substituem a recaptura neste SHA. Nenhum item de paridade foi alterado.

## Referência Windows (1.5.3)

NSIS oficial `Summa-Setup-1.5.3.exe`, SHA-256 `423c2f49d5a94251f6bbb5fabcd472b628463750f96235a8ef02d0c62b2b5488`; pacote declara `1.5.3`, Electron `45.6.1`. Perfis independentes por tema via `isolamento-captura.mjs`; marcador “Estudo sintético R4-13” conferido antes de cada captura, sem material real e com Tutor desligado. Janela em primeiro plano confirmada por `GetForegroundWindow`, recorte DWM em `(48,49)` com tamanho externo de **1200×820 px**, viewport **1198×819 CSS px** e DPR 1.

[Capturas e metadados](prova-r4-13-windows/): seis seções de Configurações, com posição inicial e final de rolagem onde necessário, em cada tema. Para a 1.5.3, a área de conteúdo rolável tem 755 px de altura e usa uma barra clássica de 10 px em Leitores, Recursos, Aparência e Pastas. Alturas do conteúdo: 898, 876, 1057 e 798 px, respectivamente, iguais nos dois temas. Em Pastas, os provedores indicam que o OpenCode não foi encontrado; não houve gravação de chave nesse perfil.

Gestos físicos (`SendInput`) para abrir Configurações com Ctrl+, e o Guia com Ctrl+/. No editor aberto pelo Guia, Ctrl+Alt+Shift+Y é aceito para Configurações; tentar Ctrl+K na mesma ação exibe conflito com “Buscar ações”. Capturas `editor-*` não representam ainda uma prova de persistência após reinício nem dos demais atalhos.
