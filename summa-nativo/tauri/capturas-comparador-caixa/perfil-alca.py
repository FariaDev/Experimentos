# Perfil de pixels da alca do textarea nos PNGs nativos (sem interpolacao).
# Uso: python3 perfil-alca.py <png> <x0> <y0> <x1> <y1> <cinza-borda> [col-borda lin-borda]
#   col/lin manuais (primeiro pixel da borda direita/inferior) para
#   cantos onde a deteccao por run erra (editorpar: borda dupla do
#   foco e fundo do dialogo da mesma cor da borda).
#   (x0,y0)-(x1,y1): regiao aproximada do canto inferior direito do
#   textarea; cinza-borda: cinza da borda do textarea no tema.
# Detecta a borda inferior/direita (runs longos do cinza), o canto
# interno e mede os pixels de traco do interior por distancia
# Manhattan (dx+dy, px do PNG = px de dispositivo) ao canto interno,
# agrupando por anti-diagonal. Imprime bandas de soma com dx/dy.
import subprocess
import sys


def ler_png(caminho):
    bruto = subprocess.check_output(["magick", caminho, "-depth", "8", "ppm:-"])
    cabeca, resto = bruto.split(b"\n", 3)[0:3], bruto.split(b"\n", 3)[3]
    largura, altura = (int(v) for v in cabeca[1].split())
    return largura, altura, resto


def cinza(px, i):
    return (px[i] + px[i + 1] + px[i + 2]) // 3


def analisar(caminho, x0, y0, x1, y1, cinza_borda, col_manual=None, lin_manual=None):
    largura, altura, px = ler_png(caminho)

    def pixel(x, y):
        i = (y * largura + x) * 3
        return px[i], px[i + 1], px[i + 2]

    def maior_run(valores):
        mais, atual = 0, 0
        for v in valores:
            atual = atual + 1 if v else 0
            mais = max(mais, atual)
        return mais

    # Borda inferior: linha com o maior run contiguo do cinza-borda.
    melhor_linha, mais = None, 0
    for y in range(y0, y1):
        n = maior_run(
            abs(cinza(pixel(x, y), 0) - cinza_borda) <= 4 for x in range(x0, x1)
        )
        if n > mais:
            melhor_linha, mais = y, n
    # Borda direita: coluna com o maior run contiguo do cinza-borda.
    melhor_col, mais = None, 0
    for x in range(x0, x1):
        n = maior_run(
            abs(cinza(pixel(x, y), 0) - cinza_borda) <= 4 for y in range(y0, y1)
        )
        if n > mais:
            melhor_col, mais = x, n
    if col_manual is not None and lin_manual is not None:
        melhor_col, melhor_linha = col_manual, lin_manual
    fundo = pixel(melhor_col - 30, melhor_linha - 30)
    fundo_cinza = sum(fundo) // 3
    print(f"{caminho}: borda inf y={melhor_linha} dir x={melhor_col} fundo={fundo}")
    tracos = []
    for y in range(melhor_linha - 70, melhor_linha):
        for x in range(melhor_col - 70, melhor_col):
            r, g, b = pixel(x, y)
            if abs(r - g) > 12 or abs(g - b) > 12:
                continue
            if abs((r + g + b) // 3 - fundo_cinza) < 30:
                continue
            # Zona da borda (2 px de dispositivo) fora: o anti-alias
            # da borda inferior/direita viraria banda continua nas
            # somas. Os tracos da fiel comecam a 3 px do canto.
            if melhor_col - 1 - x < 2 or melhor_linha - 1 - y < 2:
                continue
            tracos.append((melhor_col - 1 - x, melhor_linha - 1 - y, (r + g + b) // 3))
    if not tracos:
        print("  nenhum traco")
        return
    somas = sorted({dx + dy for dx, dy, _ in tracos})
    print(f"  traco_px={len(tracos)} Manhattan min={somas[0]} max={somas[-1]}")
    cores = {}
    for _, _, c in tracos:
        cores[c] = cores.get(c, 0) + 1
    print(f"  cinzas: {sorted(cores.items(), key=lambda kv: -kv[1])[:5]}")
    bandas = []
    ini = ant = somas[0]
    for s in somas[1:] + [None]:
        if s is None or s > ant + 1:
            bandas.append((ini, ant))
            ini = s if s is not None else ini
        ant = s if s is not None else ant
    for ini, fim in bandas:
        pts = [(dx, dy) for dx, dy, _ in tracos if ini <= dx + dy <= fim]
        print(
            f"  banda soma {ini}..{fim} (CSS {ini/2:.1f}..{fim/2:.1f}): "
            f"dx {min(d for d, _ in pts)}..{max(d for d, _ in pts)} "
            f"dy {min(d for _, d in pts)}..{max(d for _, d in pts)} n={len(pts)}"
        )


if __name__ == "__main__":
    analisar(sys.argv[1], *(int(v) for v in sys.argv[2:9]))
