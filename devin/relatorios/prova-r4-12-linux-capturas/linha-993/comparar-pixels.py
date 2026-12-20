import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

base = Path(sys.argv[1])
results = []
for theme in ("claro", "escuro"):
    snapshots = json.loads((base / f"{theme}-medidas.json").read_text())
    for state, apps in snapshots.items():
        prefix = f"{theme}-{state}"
        with Image.open(base / f"{prefix}-x11.png") as desktop:
            assert desktop.size == (2460, 800)
            pair = []
            for side in ("fiel", "porte"):
                d = apps[side]
                j = d["janela"]
                assert j["mapeada"] and d["visibilidade"] == "visible"
                assert d["viewport"] == [1190, 731, 1]
                assert (j["width"], j["height"]) == (1190, 731)
                assert d["tema"] == {"claro": "light", "escuro": "dark"}[theme]
                with Image.open(base / f"{prefix}-{side}.png") as app:
                    assert app.size == (1190, 731)
                    rgb = np.asarray(app.convert("RGB"), dtype=np.int16)
                    crop = desktop.crop((j["x"], j["y"], j["x"] + 1190, j["y"] + 731)).convert("RGB")
                    assert np.array_equal(rgb, np.asarray(crop)), (prefix, side)
                    pair.append(rgb)
        delta = np.abs(pair[0] - pair[1]).max(axis=2)
        heatmap = np.zeros((*delta.shape, 3), dtype=np.uint8)
        heatmap[delta > 0] = (128, 0, 128)
        heatmap[delta > 2] = (255, 128, 0)
        heatmap[delta > 32] = (255, 255, 255)
        Image.fromarray(heatmap).save(base / f"{prefix}-diff.png")
        result = {"par": prefix}
        for name, area in (("janela", delta), ("tutor", delta[43:, 800:])):
            ys, xs = np.where(area > 32)
            result[name] = {
                "total": int(area.size), "deltaMax": int(area.max()), "deltaMedio": float(area.mean()),
                **{f"maiorQue{t}": int((area > t).sum()) for t in (0, 2, 32)},
                "bboxMaiorQue32": [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())] if xs.size else None,
            }
        results.append(result)
print(json.dumps(results, indent=2))
