# python build.py out.webp sheet.webp:cols:name=height,name=height ...  (needs Pillow and NumPy; the command is in README.md)
# both frames of each figure at 2x the page size, feet on one line, in a cell whose height is a multiple of 5; prints the lines for CAST in site/critters.js
import sys, site; sys.path.append(site.getusersitepackages())
from PIL import Image
import numpy as np
out, specs = sys.argv[1], sys.argv[2:]; cells = []
for s in specs:
    path, cols, names = s.split(':'); cols = int(cols)
    im = Image.open(path).convert('RGBA'); a = np.asarray(im).copy(); a[..., 3] = np.where(a[..., 3] > 200, 255, 0); im = Image.fromarray(a)
    W, H = im.size; col = (a[..., 3] > 0).any(0)
    # cut between figures at the emptiest column near each even division
    cuts = [0]
    for i in range(1, cols):
        m = i * W // cols; z = [x for x in range(m - 90, m + 90) if not col[x]]; cuts.append(min(z, key=lambda x: abs(x - m)) if z else m)
    cuts.append(W)
    row = (a[..., 3] > 0).any(1); mid = [y for y in range(H // 2 - 120, H // 2 + 120) if not row[y]]; mid = mid[len(mid) // 2]
    for i, n in enumerate(names.split(',')):
        if n == '-': continue # a column the page does not use
        name, h = n.split('='); h = int(h); ch = -(-h // 5) * 10; fr = [im.crop((cuts[i], y0, cuts[i + 1], y1)) for y0, y1 in ((0, mid), (mid, H))]
        bx = [f.getbbox() for f in fr]; k = h * 2 / max(b[3] - b[1] for b in bx)
        x0, x1 = min(b[0] for b in bx), max(b[2] for b in bx)
        fw = round((x1 - x0) * k); w = -(-(fw + 4) // 10) * 10; pad = (w - fw) // 2; cell = Image.new('RGBA', (w * 2, ch))
        for j, (f, b) in enumerate(zip(fr, bx)):
            p = f.crop((x0, b[1], x1, b[3])); p = p.resize((fw, min(h * 2, round(p.height * k))), Image.LANCZOS); cell.paste(p, (j * w + pad, ch - p.height))
        cells.append((name, w // 2, ch // 2, cell))
W = max(c[3].width for c in cells); H = sum(c[3].height for c in cells); sheet = Image.new('RGBA', (W, H)); y = 0
for n, w, h, c in cells: sheet.paste(c, (0, y)); print(f"  {{ name: '{n.title()}', w: {w}, h: {h}, y: {y // 2} }},"); y += c.height
print('sheet', W // 2, H // 2); sheet.save(out, 'WEBP', quality=88, alpha_quality=100, method=6, exact=False)
