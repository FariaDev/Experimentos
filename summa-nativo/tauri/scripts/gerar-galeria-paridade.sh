#!/bin/bash
# Galeria de paridade (varredura): reduz cada par fiel×porte para
# 1400x891, gera o diff (diferença ×4) e imprime a métrica AE por par.
# Uso: bash scripts/gerar-galeria-paridade.sh
# Requer ImageMagick (`magick`). Saída em
# ../../fase-1/galeria-paridade/ (PNGs), métricas no stdout.
set -u
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
CAP="$RAIZ/capturas"
GAL="$RAIZ/../fase-1/galeria-paridade"
mkdir -p "$GAL"
W=1400; H=891

# tela|arquivo-fiel|arquivo-porte (sem tema/extensão; tema entra no loop)
PARES=(
  "mesa|153-b7-caderno|casca-b7-caderno"
  "curso|153-b11f3-caderno|casca-b11f3-caderno"
  "leitor|153-b7-livros|casca-b7-livros"
  "editor|153-b7-tinta|casca-b7-tinta"
  "estatisticas|153-b7-estatisticas|casca-b7-estatisticas"
  "configuracoes|config-153|config-tauri"
  "tutor|153-b11f5-lateral|casca-b11f5-lado"
)

for par in "${PARES[@]}"; do
  tela="${par%%|*}"; resto="${par#*|}"; fiel="${resto%%|*}"; porte="${resto##*|}"
  for tema in claro escuro; do
    f="$CAP/$fiel-$tema.png"; p="$CAP/$porte-$tema.png"
    if [ ! -f "$f" ] || [ ! -f "$p" ]; then
      echo "AUSENTE $tela-$tema fiel=$([ -f "$f" ] && echo sim || echo nao) porte=$([ -f "$p" ] && echo sim || echo nao)"
      continue
    fi
    magick "$f" -resize "${W}x${H}!" "$GAL/$tela-$tema-fiel.png"
    magick "$p" -resize "${W}x${H}!" "$GAL/$tela-$tema-porte.png"
    ae=$(magick compare -metric AE "$GAL/$tela-$tema-fiel.png" "$GAL/$tela-$tema-porte.png" null: 2>&1 || true)
    magick "$GAL/$tela-$tema-fiel.png" "$GAL/$tela-$tema-porte.png" -compose difference -composite -evaluate Multiply 4 "$GAL/$tela-$tema-diff.png"
    total=$((W * H))
    echo "PAR $tela-$tema AE=$ae de $total"
  done
done
