"""sheet.py DIR OUT.jpg [columns]: the pictures build.sh --look made, on one page with their names."""
import sys, os
from PIL import Image, ImageDraw
d, out, n = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 8
f = sorted(x for x in os.listdir(d) if x.endswith(".png")); w = int(sys.argv[4]) if len(sys.argv) > 4 else 300; im = Image.new("RGB", (n * w, -(-len(f) // n) * w))
for i, x in enumerate(f): im.paste(Image.open(os.path.join(d, x)).convert("RGB").resize((w, w)), (i % n * w, i // n * w)); ImageDraw.Draw(im).text((i % n * w + 6, i // n * w + 4), x.split("-")[0], fill="white")
im.save(out, quality=88)
