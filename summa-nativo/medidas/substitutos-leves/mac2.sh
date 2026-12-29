#!/bin/bash
# Fórmulas, texto do tutor, GeoGebra x JSXGraph e o processo das ferramentas, no Mac. Uso: bash mac2.sh > resultado2.txt
cd "$(dirname "$0")"; [ -d node_modules/katex ] || npm i --no-audit --no-fund --no-save --prefix . katex@0.19.1 temml@0.14.1 marked@18.4.0 dompurify@3.5.1 jsxgraph@1.14.4 node-geogebra@1.3.2 >/dev/null
ln -sfn node_modules/node-geogebra/geogebra-math-apps-bundle/GeoGebra ggb
swiftc -O bench.swift -o bench 2>&1 | grep error; node serve.mjs & S=$!; trap "kill $S" EXIT; sleep 1; U=http://127.0.0.1:8471/w
for i in 1 2 3; do echo "rodada $i"; for m in katex katexhtml temml; do ./bench "$U/math.html?m=$m"; done; ./bench "$U/pipe.html"; for g in vazia jsx ggb "ggb&app=3d"; do ./bench "$U/ggb.html?g=$g"; done; done
echo "ferramentas do tutor (Node)"; T=$(cd ../../tauri/src-tauri/src && pwd); for i in 1 2 3; do (sleep 8 | env LEARNING_DESK_ACTIVITY_BRIDGE='{"url":"http://127.0.0.1:9/activity","token":"t"}' LEARNING_DESK_CARD_BRIDGE='{"url":"http://127.0.0.1:9/activity","token":"t"}' node "$T/mesa-mcp.mjs" >/dev/null 2>&1) & done; sleep 4; for p in $(pgrep -f mesa-mcp.mjs); do footprint -p $p 2>/dev/null | grep -m1 -i "footprint:"; done; wait %2 %3 %4 2>/dev/null
