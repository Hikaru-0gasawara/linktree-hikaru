"""Crops this folder's 3:2 originals into the site's 16:10 project pictures: python design/pictures/build.py"""
from pathlib import Path
from PIL import Image, ImageOps

HERE = Path(__file__).parent
TOP = {'portfolio': .03, 'aquasense': .03, 'ecos': .03, 'ferrovia': .03, 'fabio': .02, 'cofre': 0, 'mylarplist': .05}  # cut from the top
MIRRORED = {'fabio'}  # the page fades the picture's right side there, so the fish goes left

for name, top in TOP.items():
    im = Image.open(HERE / f'{name}.webp')
    w, h = im.size
    y = round(h * top)
    im = im.crop((0, y, w, y + round(w / 1.6))).resize((1120, 700), Image.LANCZOS)
    if name in MIRRORED:
        im = ImageOps.mirror(im)
    out = HERE.parents[1] / 'site/img' / f"{'portfolio' if name == 'portfolio' else 'proj-' + name}.webp"
    im.save(out, quality=74, method=6)
    print(out.name, out.stat().st_size // 1024, 'KB')
