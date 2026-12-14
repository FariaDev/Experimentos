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
| mesa (Caderno) | claro | **INVÁLIDO** — estados diferentes (Caderno 2×1, Revisão 2×1, "1 de 2"×"1 de 1", Próximos, Sessão, tutor automático×desligado). Recaptura travada pendente (grupo mesa). |
| mesa (Caderno) | escuro | **INVÁLIDO/pendente** — mesmo par-base da recaptura; sem despejo travado ainda. |
| curso (cartão) | claro | **pendente** — sem despejo travado; recaptura no grupo mesa. |
| curso (cartão) | escuro | **INVÁLIDO** — Notas 0×2, "Sessão de 11/12, 08:11"×"Sessão", Plano sem "agora"×com "agora", tutor automático×desligado, título sem "— p. 1"×com. |
| leitor (estante) | claro | **pendente** — estrutural pendente; placeholder do arXiv: cor medida na irmã configurações (fiel rgb(117) × porte rgb(169) antes do override, corrigido no shim) e corte a rever na recaptura; capa a rever. |
| leitor (estante) | escuro | **pendente** — idem. |
| editor (anotação) | claro | **INVÁLIDO** — fundos diferentes (fiel no leitor PDF p.1/12; porte na estante). Diferença real: campo "p." com setas de spinner no porte (WebKit), nenhuma na fiel → `[~]` dono thread. |
| editor (anotação) | escuro | **INVÁLIDO** — posição da página/diálogo diversa no par antigo; recaptura travada pendente. |
| estatísticas | claro | **INVÁLIDO** — relógio não travado (3 h 31×3 h 30; dom 31×30), tutor automático×"Tutor sem resposta", tooltip "Fechar" só na fiel, "1 min neste bloco"×"menos de 1 min", marcador "Contando agora" quadrado×redondo a confirmar por crop. |
| estatísticas | escuro | **pendente** — sem despejo travado; recaptura no grupo mesa. |
| configurações | claro | **estrutural travado (diálogo)**: textos, atributos e cores iguais nos dois lados (pt-BR forçado); restam 7 CAIXA de 2 px na seção Matérias (linhas 2 px acima no porte) → `[~]` dono thread. Fundo fora do escopo (semente de PDF/novidades). Relatório: `configuracoes-claro-estrutural.txt`. |
| configurações | escuro | **estrutural travado (diálogo)**: idem, 7 CAIXA de 2 px. Relatório: `configuracoes-escuro-estrutural.txt`. |
| tutor (lateral) | claro | **pendente** — painel lateral em posição/largura diversa no par antigo e nome da matéria da semente divergente nos scripts; sonda de envio corrigida (repetição até ocupar), recaptura alinhada no grupo tutor. |
| tutor (lateral) | escuro | **INVÁLIDO** — estados diferentes (fiel com resposta do fake sobre o PDF; porte com lateral vazio). |

## Cromo nativo (fora do DOM, lista à parte)

- Barra de título: nas fotos antigas a fiel aparece escura em
  temas claros (configurações/estatísticas/mesa/editor) e clara
  em leitor-claro/curso-escuro; o porte aparece claro. Hipótese:
  foco da janela × tema nativo no instante da captura
  (Electron com aparência própria × WKWebView seguindo o
  sistema). Travar foco/tema na recaptura e comparar aqui;
  `[~]` dono thread.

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
