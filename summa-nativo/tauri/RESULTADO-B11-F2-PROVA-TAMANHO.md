# RESULTADO B.11 — F2 (paridade): par da prova (B8#10) em tamanho único

Achado F2 da revisão de paridade (13/12, alta): o sub-item B8#10
(captura da prova) estava `[x]` com pares de tamanhos diferentes —
painel/captura/resultado medindo 2384×1462 px na fiel × 2476×1618 px
no porte, nos dois temas (6 pares, `capturas/*b11f6*.png`).

## O que foi feito

- Os dois scripts ganharam a semente de bounds 1100×700 dos dois
  lados (mesma janela lógica da F1): fiel via `bounds` no
  `desk.json` (+ espelho `estado.json`), porte via
  `janela-limites.json`. Base (ref153 + runtime) sai do cache
  interno por `B11F6_BASE` — a cópia interna sumiu na limpeza e o
  disco interno está no piso.
- **Fiel recapturada nos dois temas, exit 0**: rodada completa em
  GUI (painel → captura → resultado, "Rodada entregue… Correto" no
  DOM), fotos 2200×1336 (viewport CDP de 1100×700 sem a barra).
  A tentativa de foto de janela via `screencapture -l` falhou
  nesta máquina (`janela.swift` não achou janela on-screen do
  Electron) — ficou o método CDP, que já provava a rodada.
- **Porte NÃO recapturou**: a sonda `prova` trava no `generate`
  em GUI nos dois temas — o log do desk mostra `examRound
  "generate"` e depois silêncio total (nenhum turno do tutor
  começa; nenhum erro) até o "painel da prova NÃO abriu" da
  sonda. A prova de integração em Node (`casca-prova-b11.test.mjs`,
  fake em estágios + tradutor) está verde 3/3, então o fake e o
  tradutor funcionam fora da GUI; a regressão é da sonda em GUI
  em algum ponto entre a fatia 6 e as fatias de sondas/editor.
  O recorte de 64 px da barra da janela já está no script do
  porte, pronto para quando a sonda voltar.

## Caixa

O sub-item B8#10 volta de `[x]` para `[~]` — sem a metade porte
do par, o `[x]` não se sustenta (regra da F1: corrigir o harness
ou baixar com dono). Dono: orquestradora. Fatia futura nomeada:
corrigir a sonda `prova` em GUI (o `generate` que silencia) e
recapturar só o lado porte nos dois temas; a fiel já está no
tamanho certo e não precisa de nova captura. A contagem do
script fica 44 `[x]` / 10 `[~]` / 0 `[ ]` — o sub-item em
negrito sempre esteve fora da conta (achado F10 da revisão).

## Disco

Durante a recaptura o disco interno caiu a 26.123.460 KiB
(abaixo do piso de 25 GiB); `tmutil thinlocalsnapshots / 100 4`
interno liberou até 26.500.816 KiB, registrado aqui conforme a
regra. A recaptura correu com `TMPDIR` e bases no HD externo.
