# Galeria de paridade — varredura de tela inteira (14 pares, índice refeito)

Método (obrigatório desde 14/12): nenhum veredito sai da métrica
AE. Cada par passa pela comparação estrutural (despejo DOM dos dois
lados: texto, atributos, presença, estilos computados, caixa com
tolerância de 1 px), com o estado travado antes da captura
(mesma semente, locale pt-BR forçado nos dois lados — o despejo
recusa locale ≠ pt-BR com exit ≠ 0 — mesmo tamanho, tema, rota e
modo do tutor; relógio só entra como segunda camada de pixel).
"Só antialias" exige lista de diferenças visíveis vazia. Par com
estado diferente é INVÁLIDO e é recapturado antes de qualquer
veredito. Arquivos por par: `<tela>-<tema>-{fiel,porte,diff}.png`
(difusão ×4, 1400×891); onde há, `<tela>-<tema>-estrutural.txt`
com o relatório do diff estrutural.

| tela | tema | estado |
|---|---|---|
| mesa (Caderno) | claro | **[~] estrutural travado (recorte do Caderno)** — estado igual nos dois lados (Revisão 1, Notas 2, tutor automático, pt-BR forçado); recorte com 12 CAIXA (linhas "Próximos" 1–4 px mais compactas no porte). Fundo diverge (título da sessão, estado do botão do lateral, cor do placeholder do composer — grupo tutor). Relatório: `mesa-claro-estrutural.txt`. |
| mesa (Caderno) | escuro | **[~] estrutural travado (recorte do Caderno)** — idem claro: 12 CAIXA nas linhas "Próximos"; fundo do tutor fora do recorte. Relatório: `mesa-escuro-estrutural.txt`. |
| curso (cartão) | claro | **[~] estrutural travado (recorte do Caderno)** — estado igual nos dois lados (Revisão 2, Notas 2, Plano com "agora", tutor automático, pt-BR forçado); recorte com 12 CAIXA (linhas "Próximos"). Relatório: `curso-claro-estrutural.txt`. |
| curso (cartão) | escuro | **[~] estrutural travado (recorte do Caderno)** — idem claro: 12 CAIXA nas linhas "Próximos"; Notas, Plano e título travados dos dois lados. Relatório: `curso-escuro-estrutural.txt`. |
| leitor (estante) | claro | **estrutural travado (página inteira, sem escopo)**: textos, atributos e placeholder iguais (pt-BR forçado; `::placeholder` rgb(117) dos dois lados, último dígito visível no porte); capa mesma caixa [279,77,258,348] e pixels idênticos. Restam 15 CAIXA de 2–4 px no corpo do cartão (progresso/linhas/botão 2–3 px acima no porte; cartão 555×559) e a borda do campo arXiv rgb(118)×rgb(128) → `[~]` dono thread. Relatório: `leitor-claro-estrutural.txt`. |
| leitor (estante) | escuro | **estrutural travado (página inteira, sem escopo)**: idem claro (15 CAIXA) + campo arXiv fundo rgb(59)×rgb(32) e borda rgb(133)×rgb(128); placeholder rgb(117) dos dois lados. Relatório: `leitor-escuro-estrutural.txt`. |
| editor (anotação) | claro | **estrutural travado (página inteira, sem escopo)** — livro aberto na p. 1 dos dois lados, diálogo no mesmo lugar: restam o passo da barra (fiel "6 / 6" × porte "0 / 2", textos/segmentos/títulos), o scroll do canvas (fiel y −228 × porte +112), overlays da página (FALTA/SOBRA), placeholder do textarea rgb(100)×rgb(117) e as setas do campo "p." só no porte (WebKit; `appearance` auto dos dois lados no despejo, caixa idêntica) → `[~]` dono thread. Fundo da foto fiel sem a página pintada (canvas não pinta neste harness — limite declarado no RESULTADO G2). Relatório: `editor-claro-estrutural.txt`. |
| editor (anotação) | escuro | **estrutural travado (página inteira, sem escopo)**: idem claro (passo, scroll, overlays, setas) com placeholder do textarea rgb(168)×rgb(117). Relatório: `editor-escuro-estrutural.txt`. |
| estatísticas | claro | **[~] estrutural travado (diálogo)** — relógio travado dos dois lados (3 h 30 min, "menos de 1 min neste bloco", seg `<1`, dom 30, tutor automático); recorte com 7 CAIXA de 1–3 px. Visível: marcador do "Contando agora" redondo no porte × quadrado na fiel; anel de foco no × só no porte. Relatório: `estatisticas-claro-estrutural.txt`. |
| estatísticas | escuro | **[~] estrutural travado (diálogo)** — idem claro: 9 falhas no recorte (as 7 CAIXA + tooltip "Fechar" só na fiel: `title` e div ausentes no porte). Relatório: `estatisticas-escuro-estrutural.txt`. |
| configurações | claro | **estrutural travado (diálogo)**: textos, atributos e cores iguais nos dois lados (pt-BR forçado); restam 7 CAIXA de 2 px na seção Matérias (linhas 2 px acima no porte) → `[~]` dono thread. Fundo fora do escopo (semente de PDF/novidades). Relatório: `configuracoes-claro-estrutural.txt`. |
| configurações | escuro | **estrutural travado (diálogo)**: idem, 7 CAIXA de 2 px. Relatório: `configuracoes-escuro-estrutural.txt`. |
| tutor (lateral) | claro | **estrutural travado (painel)**: painel na mesma posição/largura ([401,44,399,687]), textos iguais e chip OpenCode presente dos dois lados; restam 55 falhas — caixas verticais das bolhas (bolha do usuário 8 px mais alta na fiel), placeholder do shim sobre a regra fiel (rgb(100)×rgb(117)) e referência `leitura-teste.pdf p. 1` no rodapé do porte → `[~]` dono thread. Fundo fora do escopo (PDF aberto×nenhum material, selo do Caderno, `Sessão de…`×`Conversa 1`). Relatório: `tutor-claro-estrutural.txt`. |
| tutor (lateral) | escuro | **estrutural travado (painel)**: idem (55 falhas; placeholder rgb(168)×rgb(117)). Relatório: `tutor-escuro-estrutural.txt`. |

## Grupo G4 — sistema, diálogos e cromo (14/12, base fad602b)

Mesma semente dos dois lados, locale pt-BR com recusa de `≠pt`,
mesmo tamanho/tema e foco travado no ato da foto. Escopos
estruturais declarados em
[RESULTADO-VARREDURA-G4](../../tauri/RESULTADO-VARREDURA-G4.md)
(config: diálogo 8; backup/novidades: diálogo 16; virgem: só o
assistente; paleta escura: escopo por lado no cabeçalho do txt).

| tela | fotos | ver-nota | estrutural |
|---|---|---|---|
| setup-virgem<br>(wizard 1200x700, semeado virgem) | [claro fiel](setup-virgem-claro-fiel.png)·[porte](setup-virgem-claro-porte.png)·[diff](setup-virgem-claro-diff.png)<br>[escuro fiel](setup-virgem-escuro-fiel.png)·[porte](setup-virgem-escuro-porte.png)·[diff](setup-virgem-escuro-diff.png) | [RES-G4-setup](../../tauri/RESULTADO-VARREDURA-G4.md) IGUAL c/ ressalvas | [claro](setup-virgem-claro-estrutural.txt) 5<br>[escuro](setup-virgem-escuro-estrutural.txt) 4 |
| config-leitores | [claro fiel](config-leitores-claro-fiel.png)·[porte](config-leitores-claro-porte.png)·[diff](config-leitores-claro-diff.png)<br>[escuro fiel](config-leitores-escuro-fiel.png)·[porte](config-leitores-escuro-porte.png)·[diff](config-leitores-escuro-diff.png) | [RES-G4-leitores](../../tauri/RESULTADO-VARREDURA-G4.md) IGUAL-C | [claro](config-leitores-claro-estrutural.txt) 45<br>[escuro](config-leitores-escuro-estrutural.txt) 45 |
| config-abas | [claro fiel](config-abas-claro-fiel.png)·[porte](config-abas-claro-porte.png)·[diff](config-abas-claro-diff.png)<br>[escuro fiel](config-abas-escuro-fiel.png)·[porte](config-abas-escuro-porte.png)·[diff](config-abas-escuro-diff.png) | [RES-G4-abas](../../tauri/RESULTADO-VARREDURA-G4.md) IGUAL-C | [claro](config-abas-claro-estrutural.txt) 22<br>[escuro](config-abas-escuro-estrutural.txt) 22 |
| config-recursos | [claro fiel](config-recursos-claro-fiel.png)·[porte](config-recursos-claro-porte.png)·[diff](config-recursos-claro-diff.png)<br>[escuro fiel](config-recursos-escuro-fiel.png)·[porte](config-recursos-escuro-porte.png)·[diff](config-recursos-escuro-diff.png) | [RES-G4-recursos](../../tauri/RESULTADO-VARREDURA-G4.md) IGUAL-C | [claro](config-recursos-claro-estrutural.txt) 64<br>[escuro](config-recursos-escuro-estrutural.txt) 64 |
| config-aparencia | [claro fiel](config-aparencia-claro-fiel.png)·[porte](config-aparencia-claro-porte.png)·[diff](config-aparencia-claro-diff.png)<br>[escuro fiel](config-aparencia-escuro-fiel.png)·[porte](config-aparencia-escuro-porte.png)·[diff](config-aparencia-escuro-diff.png) | [RES-G4-aparencia](../../tauri/RESULTADO-VARREDURA-G4.md) DIFERENTE (densidade default) | [claro](config-aparencia-claro-estrutural.txt) 111<br>[escuro](config-aparencia-escuro-estrutural.txt) 111 |
| config-pastas | [claro fiel](config-pastas-claro-fiel.png)·[porte](config-pastas-claro-porte.png)·[diff](config-pastas-claro-diff.png)<br>[escuro fiel](config-pastas-escuro-fiel.png)·[porte](config-pastas-escuro-porte.png)·[diff](config-pastas-escuro-diff.png) | [RES-G4-pastas](../../tauri/RESULTADO-VARREDURA-G4.md) DIFERENTE | [claro](config-pastas-claro-estrutural.txt) 87<br>[escuro](config-pastas-escuro-estrutural.txt) 83 |
| paleta ⌘K | [claro fiel](paleta-claro-fiel.png)·[porte](paleta-claro-porte.png)·[diff](paleta-claro-diff.png)<br>[escuro fiel](paleta-escuro-fiel.png)·[porte](paleta-escuro-porte.png)·[diff](paleta-escuro-diff.png) | [RES-G4-paleta](../../tauri/RESULTADO-VARREDURA-G4.md) DIFERENTE | [claro](paleta-claro-estrutural.txt) 65<br>[escuro](paleta-escuro-estrutural.txt) 87 |
| backup | [claro fiel](backup-claro-fiel.png)·[porte](backup-claro-porte.png)·[diff](backup-claro-diff.png)<br>[escuro fiel](backup-escuro-fiel.png)·[porte](backup-escuro-porte.png) (sem painel no porte) | [RES-G4-backup](../../tauri/RESULTADO-VARREDURA-G4.md) claro IGUAL-C c/ ressalvas; escuro INVÁLIDO (limite) | [claro](backup-claro-estrutural.txt) 22<br>escuro — limite, txt só na base |
| novidades | [claro fiel](novidades-claro-fiel.png)·[porte](novidades-claro-porte.png)·[diff](novidades-claro-diff.png)<br>[escuro fiel](novidades-escuro-fiel.png)·[porte](novidades-escuro-porte.png)·[diff](novidades-escuro-diff.png) | [RES-G4-novidades](../../tauri/RESULTADO-VARREDURA-G4.md) IGUAL | [claro](novidades-claro-estrutural.txt) 0<br>[escuro](novidades-escuro-estrutural.txt) 0 |
| sobre/atualização | — (não alcançado) | [RES-G4-sobre](../../tauri/RESULTADO-VARREDURA-G4.md) LIMITE (menu Ajuda não abre por AX) | — |

## Cromo nativo (fora do DOM, lista à parte) — medido no G4 (14/12)

- **Fundo da barra de título por pixel** (ponto 1000,30 das fotos):
  fiel **45,45,45 sempre** (claro, escuro, ativa, inativa e com o
  sistema trocado para Light no ato); porte **claro 255,255,255
  no par ativo/inativo (184–218 nas capturas da sessão) e escuro
  22,22,22**.
- **Não é foco:** ativa × inativa na mesma sessão (Finder ativo),
  o fundo não muda em nenhum lado (45→45; 255→255) — só o peso
  dos discos do semáforo e do texto do título muda. Nenhuma
  captura chegou a disco colorido (app frontmost não se obtém a
  partir do processo do agente nesta sessão).
- **Porte segue o tema do app; fiel não segue o tema do app:**
  na mesma sessão e no mesmo sistema Dark, a fiel pinta a barra
  escura nos dois temas e o porte pinta claro no tema claro. A
  troca do sistema para Light no ato (conferida e restaurada
  para Dark) não mudou a barra de nenhum lado — o toggle não
  isolou sistema × forçado nesta sessão; a assimetria fica
  provada pelo par na mesma sessão. Detalhe e tabela completa:
  [RESULTADO-VARREDURA-G4 — Cromo](../../tauri/RESULTADO-VARREDURA-G4.md).
- Faixas do topo (64 px) de cada condição:
  [claro ativo fiel](cromo-claro-ativo-fiel.png)·[porte](cromo-claro-ativo-porte.png) —
  [claro inativo fiel](cromo-claro-inativo-fiel.png)·[porte](cromo-claro-inativo-porte.png) —
  [escuro c/ sistema Light fiel](cromo-escuro-sistema-claro-fiel.png)·[porte](cromo-escuro-sistema-claro-porte.png).
- Fora da lista de defeitos de tela (veredito próprio no fechamento).

## Correções já feitas nesta rodada

- Locale do produto (caso B via LaunchServices): sem idioma
  salvo e com AppleLanguages pt-BR primeiro, o porte saía em
  inglês (payload sem `systemLocale` + Rust lendo o
  AppleLocale); corrigido com as línguas preferidas no Rust e
  `desk.systemLocale()` no shim — UI em pt-BR confirmada por
  despejo. Caso A (en-BR primeiro) sai em inglês dos dois lados.
- Cor padrão do placeholder: override no shim para
  rgb(117,117,117) (medido na fiel nos dois temas); as regras
  fiéis `var(--faint)`, mais específicas, não mudam.
- Sonda do lateral: clique de envio repetido até o turno ocupar
  (a pergunta ficava digitada sem enviar).

As recapturas travadas dos pares inválidos/pendentes seguem nos
grupos da varredura completa (mesa/curso, leitor/editor, tutor,
sistema), cada um com despejo estrutural publicado aqui.
