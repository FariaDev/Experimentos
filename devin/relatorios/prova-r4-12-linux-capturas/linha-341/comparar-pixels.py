import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

base = Path(sys.argv[1])
results = []
for theme in ("claro", "escuro"):
    for state in ("pensando", "streaming", "streaming-avancado", "concluido"):
        prefix = f"{theme}-{state}"
        if state == "streaming-avancado" and not (base / f"{prefix}-fiel.png").exists():
            continue
        pair = [np.asarray(Image.open(base / f"{prefix}-{app}.png").convert("RGB"), dtype=np.int16)
                for app in ("fiel", "porte")]
        assert pair[0].shape == pair[1].shape == (731, 1190, 3), (prefix, [p.shape for p in pair])
        delta = np.abs(pair[0] - pair[1]).max(axis=2)
        heatmap = np.zeros((*delta.shape, 3), dtype=np.uint8)
        heatmap[delta > 0] = (128, 0, 128)
        heatmap[delta > 2] = (255, 128, 0)
        heatmap[delta > 32] = (255, 255, 255)
        Image.fromarray(heatmap).save(base / f"{prefix}-diff.png")
        entries = {}
        for name, crop in (("janela", delta), ("tutor", delta[43:, 800:])):
            ys, xs = np.where(crop > 32)
            entries[name] = {
                "total": int(crop.size), "deltaMax": int(crop.max()), "deltaMedio": float(crop.mean()),
                **{f"maiorQue{t}": int((crop > t).sum()) for t in (0, 2, 32)},
                "bboxMaiorQue32": [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())] if xs.size else None,
            }
        results.append({"par": prefix, **entries})
print(json.dumps(results, indent=2))
