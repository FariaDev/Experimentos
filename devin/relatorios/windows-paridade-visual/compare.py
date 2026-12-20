import argparse
from PIL import Image, ImageChops, ImageOps

parser = argparse.ArgumentParser()
parser.add_argument("reference")
parser.add_argument("port")
parser.add_argument("heatmap")
parser.add_argument("--crop", type=int, nargs=4, metavar=("LEFT", "TOP", "RIGHT", "BOTTOM"))
args = parser.parse_args()

with Image.open(args.reference) as image:
    reference = image.convert("RGB")
with Image.open(args.port) as image:
    port = image.convert("RGB")
if reference.size != port.size:
    parser.error(f"image sizes differ: {reference.size} and {port.size}")
if args.crop:
    x0, y0, x1, y1 = args.crop
    if not (0 <= x0 < x1 <= reference.width and 0 <= y0 < y1 <= reference.height):
        parser.error("crop outside source")
    reference = reference.crop(args.crop)
    port = port.crop(args.crop)
else:
    x0 = y0 = 0
r, g, b = ImageChops.difference(reference, port).split()
max_delta = ImageChops.lighter(r, ImageChops.lighter(g, b))
heatmap = ImageOps.grayscale(reference).point(lambda v: v // 4 + 36).convert("RGB")
heatmap.paste((255, 40, 40), mask=max_delta.point(lambda v: 255 if v else 0))
heatmap.save(args.heatmap, optimize=True)
area = reference.width * reference.height
for threshold in (0, 16, 64):
    mask = max_delta.point(lambda v: 255 if v > threshold else 0)
    altered = mask.histogram()[255]
    box = mask.getbbox()
    bounds = [box[0] + x0, box[1] + y0, box[2] + x0, box[3] + y0] if box else None
    print(f">{threshold}: {altered}/{area} ({altered/area:.4%}); bbox={bounds}")
