#!/bin/sh
# Medição do custo do webview na integração GPUI (com/sem GeoGebra).
# Uso: scripts/medir-integracao.sh <binario-com> <binario-sem> [repeticoes=5]
#
# Para cada repetição, partindo os dois binários em alternância (mesma
# máquina, mesmo momento, para a rede e a carga pesarem igual nos dois):
# - tempo: epoch do spawn -> primeira_pintura (chat) e -> geogebra_pronto;
# - memória: RSS do processo do app + descendentes + processos
#   com.apple.WebKit.* NOVOS (pid ausente no retrato tirado antes da
#   partida; os pré-existentes são de outros apps/helpers reusados e
#   ficam fora — mesmo método da medição preliminar do Tauri).
# Imprime uma linha TSV por partida; o resumo (mediana/faixa) vai para o
# README com o método. Mata todo processo que sobe.
set -eu

BIN_COM=${1:?uso: medir-integracao.sh <binario-com> <binario-sem> [repeticoes]}
BIN_SEM=${2:?segundo argumento: binario-sem (build --no-default-features)}
REP=${3:-5}
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

webkit_pids() { ps -axo pid=,comm= | grep 'com.apple.WebKit' | awk '{print $1}'; }
rss_kb() { ps -o rss= -p "$1" 2>/dev/null | tr -d ' ' || echo 0; }

memoria_total() {
  # $1 = pid do app, $2 = arquivo com pids webkit de antes
  total=$(rss_kb "$1")
  for filho in $(pgrep -P "$1" 2>/dev/null || true); do
    total=$((total + $(rss_kb "$filho")))
  done
  for pid in $(webkit_pids); do
    if ! grep -qx "$pid" "$2"; then total=$((total + $(rss_kb "$pid"))); fi
  done
  echo "$total"
}

epoch_de() { # $1 = log de eventos, $2 = nome do evento
  grep -o "\"evento\":\"$2\",\"epoch_ms\":[0-9]*" "$1" 2>/dev/null | tail -1 | sed 's/.*://'
}

esperar_evento() { # $1 = log, $2 = evento, $3 = segundos
  limite=$(( $(date +%s) + $3 ))
  while [ "$(date +%s)" -lt "$limite" ]; do
    if grep -q "\"$2\"" "$1" 2>/dev/null; then return 0; fi
    sleep 1
  done
  return 1
}

# $1 = rótulo, $2 = binário, $3 = espera geogebra (1/0)
partida() {
  rotulo=$1 binario=$2 espera_ggb=$3
  webkit_pids > "$TMP/antes-$rotulo.txt"
  spawn_ms=$(python3 -c 'import time; print(int(time.time() * 1000))')
  log="$TMP/eventos-$rotulo.jsonl"; : > "$log"
  SUMMA_NATIVO_MEDIR=1 SUMMA_NATIVO_TEMA=claro "$binario" \
    >"$log" 2>"$TMP/erro-$rotulo.log" &
  pid=$!
  if ! esperar_evento "$log" primeira_pintura 30; then
    echo "$rotulo FALHA sem primeira_pintura" >&2; kill "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true; return 1
  fi
  ggb_ms=""
  if [ "$espera_ggb" = 1 ]; then
    if esperar_evento "$log" geogebra_pronto 75; then
      ggb_ms=$(( $(epoch_de "$log" geogebra_pronto) - spawn_ms ))
    else
      ggb_ms="timeout"
    fi
    sleep 2
  else
    sleep 2
  fi
  memoria=$(memoria_total "$pid" "$TMP/antes-$rotulo.txt")
  pintura_ms=$(( $(epoch_de "$log" primeira_pintura) - spawn_ms ))
  echo "$rotulo spawn_para_primeira_pintura_ms=$pintura_ms spawn_para_geogebra_pronto_ms=${ggb_ms:-n/a} memoria_rss_kb=$memoria"
  kill "$pid" 2>/dev/null || true
  wait "$pid" 2>/dev/null || true
  sleep 2
}

echo "carga_1min=$(sysctl -n vm.loadavg | awk '{print $2}') repeticoes=$REP"
for i in $(seq 1 "$REP"); do
  partida "com-$i" "$BIN_COM" 1
  partida "sem-$i" "$BIN_SEM" 0
done
