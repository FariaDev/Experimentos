#!/usr/bin/env python3
"""Captura as linhas visíveis de uma janela X11 e devolve hashes por linha.

Usado pela prova ao vivo do menu Alt no CI Linux (Xvfb): lê a imagem da
janela via XGetImage (libX11, presente porque o app GTK linka nela) e
devolve, em JSON, dimensões e o hash de cada linha mais se a linha é
uniforme (todas as cores iguais), para medir o deslocamento do conteúdo
quando a barra do menu aparece/esconde sem depender de janela filha do
WebKitGTK.

Uso: python3 scripts/x11-linhas-janela.py <window-id> <width> <height>
"""
import ctypes
import hashlib
import json
import os
import sys


class XImage(ctypes.Structure):
    _fields_ = [
        ("width", ctypes.c_int),
        ("height", ctypes.c_int),
        ("xoffset", ctypes.c_int),
        ("format", ctypes.c_int),
        ("data", ctypes.c_void_p),
        ("byte_order", ctypes.c_int),
        ("bitmap_unit", ctypes.c_int),
        ("bitmap_bit_order", ctypes.c_int),
        ("bitmap_pad", ctypes.c_int),
        ("depth", ctypes.c_int),
        ("bytes_per_line", ctypes.c_int),
        ("bits_per_pixel", ctypes.c_int),
        ("red_mask", ctypes.c_ulong),
        ("green_mask", ctypes.c_ulong),
        ("blue_mask", ctypes.c_ulong),
    ]


def falhar(mensagem):
    sys.stderr.write("x11-linhas-janela: %s\n" % mensagem)
    sys.exit(1)


def main():
    if len(sys.argv) != 4:
        falhar("uso: x11-linhas-janela.py <window-id> <width> <height>; recebido %r" % (sys.argv[1:],))
    try:
        janela = int(sys.argv[1], 0)
        largura = int(sys.argv[2], 10)
        altura = int(sys.argv[3], 10)
    except ValueError as erro:
        falhar("argumentos inválidos: %s" % erro)
    if largura <= 0 or altura <= 0:
        falhar("tamanho inválido: %dx%d; esperado positivo" % (largura, altura))

    lib = ctypes.CDLL("libX11.so.6")
    lib.XOpenDisplay.argtypes = [ctypes.c_char_p]
    lib.XOpenDisplay.restype = ctypes.c_void_p
    lib.XGetImage.argtypes = [
        ctypes.c_void_p, ctypes.c_ulong, ctypes.c_int, ctypes.c_int,
        ctypes.c_uint, ctypes.c_uint, ctypes.c_ulong, ctypes.c_int,
    ]
    lib.XGetImage.restype = ctypes.c_void_p
    lib.XFree.argtypes = [ctypes.c_void_p]
    lib.XSetErrorHandler.argtypes = [ctypes.c_void_p]
    lib.XSetErrorHandler.restype = ctypes.c_void_p

    # Handler de erro que não mata o processo (Xlib chama exit por padrão);
    # mantido em variável para o ponteiro continuar válido durante a chamada.
    ignorar_erro_x = ctypes.CFUNCTYPE(ctypes.c_int, ctypes.c_void_p, ctypes.c_void_p)(lambda _d, _e: 0)

    display = lib.XOpenDisplay(None)
    if not display:
        falhar("XOpenDisplay(None) nulo (DISPLAY=%r); esperado display X11 do Xvfb" % os.environ.get("DISPLAY"))
    lib.XSetErrorHandler(ctypes.cast(ignorar_erro_x, ctypes.c_void_p))

    imagem_ptr = lib.XGetImage(display, janela, 0, 0, largura, altura, ctypes.c_ulong(-1), 2)
    if not imagem_ptr:
        falhar("XGetImage(0x%x, %dx%d) nulo; esperado janela viewable" % (janela, largura, altura))
    imagem = ctypes.cast(imagem_ptr, ctypes.POINTER(XImage)).contents
    largura_img = imagem.width
    altura_img = imagem.height
    bits_por_pixel = imagem.bits_per_pixel
    bpl = imagem.bytes_per_line
    if bpl < largura_img * 4 or bits_por_pixel not in (24, 32):
        lib.XFree(imagem_ptr)
        falhar("XImage inesperado: %dx%d bpp=%d bytes_per_line=%d" % (
            largura_img, altura_img, bits_por_pixel, bpl))
    total = bpl * altura_img
    bruto = ctypes.string_at(imagem.data, total)
    linhas = []
    for y in range(altura_img):
        linha = bruto[y * bpl:(y + 1) * bpl]
        pixel = linha[0:4]
        uniforme = linha == pixel * (bpl // 4)
        linhas.append({
            "h": hashlib.blake2b(linha, digest_size=8).hexdigest(),
            "u": uniforme,
        })
    lib.XFree(imagem_ptr)
    # Prévia ASCII (40x20, brilho) só para diagnóstico no log do CI.
    previa = []
    if bits_por_pixel in (24, 32):
        passo_x = max(1, largura_img // 40)
        passo_y = max(1, altura_img // 20)
        simbolos = " .:-=+*#%@"
        for gy in range(min(20, altura_img)):
            y = gy * passo_y
            linha = bruto[y * bpl:(y + 1) * bpl]
            letras = []
            for gx in range(min(40, largura_img)):
                off = gx * passo_x * 4
                b, g, r = linha[off], linha[off + 1], linha[off + 2]
                lum = (r * 299 + g * 587 + b * 114) // 1000
                letras.append(simbolos[min(9, lum * 10 // 256)])
            previa.append("".join(letras))
    print(json.dumps({
        "largura": largura_img,
        "altura": altura_img,
        "bitsPorPixel": bits_por_pixel,
        "bytesPorLinha": bpl,
        "linhas": linhas,
        "previa": previa,
    }))


if __name__ == "__main__":
    main()
