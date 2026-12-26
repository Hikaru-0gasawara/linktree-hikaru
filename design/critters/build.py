# python design/critters/build.py [name ...]   (from the repo root; needs ffmpeg, Pillow and NumPy)
# one sheet per critter in site/img/critters/, 12 frames to a row: four rows for its walk, then one in the air, at 2x the page size, feet on one line;
# prints the lines for CAST in site/critters.js
import sys, site, subprocess; sys.path.append(site.getusersitepackages())
from pathlib import Path
from PIL import Image
import numpy as np
from puppets import puppet, steve, RIGS
HERE = Path(__file__).parent; OUT = HERE.parent.parent / 'site/img/critters'; OUT.mkdir(exist_ok=True)
WALK, AIR = 48, 12
HEAD = 10 # room over the head, in page pixels: ears and tails fly up in a throw
PETS = dict(yuki=60, momo=50, kana=45, hana=45, sansao=55, lab=65, ryo=65, sakura=40) # page height; clips/NAME.mp4 (walk-prompt.md)
# Hikaru's sheet, characters.webp, 8 columns by 12 rows: one drawing of each moves like a puppet (puppets.py); Steve and Darkrai have pictures of their own.
# left: this drawing looks left, so it is mirrored; shut: see cut()
SHEET = dict(mudkip=dict(h=45, left=True), piplup=dict(h=40), totodile=dict(h=50), bulbasaur=dict(h=40, shut=190), darkrai=dict(h=60),
             creeper=dict(h=60, shut=190), toph=dict(h=55, left=True, shut=190), steve=dict(h=55))

def grow(m, n=1):
    for _ in range(n):
        g = m.copy(); g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]; m = g
    return m

def cut(im, near, below=1, shut=190): # the green screen made transparent, and its reflection taken off the edge, or off all of the figure under `below` of its height;
    # shut: how green a patch closed in by the figure must be to go too
    a = np.asarray(im.convert('RGB')).astype(int); top = np.maximum(a[..., 0], a[..., 2]); green = (a[..., 1] - top > near) & (a[..., 1] > 140)
    seen = np.zeros_like(green); seen[0], seen[-1], seen[:, 0], seen[:, -1] = green[0], green[-1], green[:, 0], green[:, -1]
    while True: # only the green that reaches the border is background
        g = grow(seen) & green
        if (g == seen).all(): break
        seen = g
    seen |= (a[..., 1] - top > shut)
    ys = np.nonzero((~seen).any(1))[0]; edge = grow(seen, 2) & ~seen; edge[int(ys[0] + (ys[-1] - ys[0]) * below) + 1:] = True; a[..., 1] = np.where(edge, np.minimum(a[..., 1], top), a[..., 1])
    return np.dstack([a, np.where(seen, 0, 255)]).astype('uint8')

def whole(f): # nothing loose: all of it can be reached from its middle
    m = f[..., 3] > 0; ys, xs = np.nonzero(m); seen = np.zeros_like(m); k = np.argmin(abs(ys - ys.mean()) + abs(xs - xs.mean())); seen[ys[k], xs[k]] = True
    while True:
        g = grow(seen, 2) & m
        if (g == seen).all(): return (m & ~seen).sum() < 12
        seen = g

def far(p, q, low): # how unlike two frames are, the legs counted three times
    u = (p[..., 3] | q[..., 3]) > 0; e = (np.abs(p[..., :3].astype(int) - q[..., :3]).max(2) > 50) & u; w = np.where(np.arange(len(u)) > low, 3, 1)
    return (e.sum(1) * w).sum() / (u.sum(1) * w).sum()

def film(name, fps):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', HERE / f'clips/{name}.mp4', '-vf', 'scale=480:480:flags=area' + (f',minterpolate=fps={fps}:mi_mode=mci:mc_mode=aobmc:vsbmc=1:mb_size=8:search_param=32' if fps != 24 else ''), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, 'uint8').reshape(-1, 480, 480, 3)

def murk(f, low): # how much of the paws is half green: a paw smeared into the screen
    a = f[low:].astype(int); g = a[..., 1] - np.maximum(a[..., 0], a[..., 2]); return ((g > 12) & (g <= 60)).sum()

def clip(name):
    raw = film(name, 24); F = [cut(Image.fromarray(f), 60, .5) for f in raw] # the only green of a pet's own is in its eyes
    foot = max(np.nonzero(f[..., 3].any(1))[0].max() for f in F[:50]); low = foot - 60; top = int(len(F) * .55)
    # one full stride: the stretch whose end is most like its start
    _, i, L = min((far(F[i], F[i + L], low) + far(F[i + 1], F[i + L + 1], low), i, L) for i in range(2, top - 17) for L in range(16, min(31, top - i)))
    # a stride has fewer than 48 frames: the ones between are worked out from the motion. Where a paw comes out smeared or broken off, the nearest real frame stands in
    between = film(name, f'{24 * WALK}/{L}')[round(i * WALK / L):][:WALK]; near = [i + round(j * L / WALK) for j in range(WALK)]; walk = []; real = 0
    for f, n in zip(between, near):
        c = cut(Image.fromarray(f), 60, .5); bad = murk(f, low) > 1.5 * max(murk(raw[k], low) for k in (n - 1, n, n + 1)) or not whole(c)
        walk.append(F[n] if bad else c); real += bad
    print(name, 'worked out', WALK - real, 'of', WALK)
    air = [F[round(j)] for j in np.linspace(len(F) - 26, len(F) - 2, AIR)]
    return walk, air, (i, L)

def darkrai(): # his picture holds two poses, one over the other: used as they are, half the time each, mirrored to face right
    a = np.array(Image.open(HERE / 'darkrai.webp'))[:, ::-1]; a[a[..., 3] < 128] = 0
    red = ((a[..., 0] > 150) & (a[..., 1] < 90)).any(1); low = np.argmax(red[1000:]) + 1000 - np.argmax(red) # the collar is at one height in both
    one, two = np.pad(a[:900], ((40, 0), (0, 0), (0, 0))), np.pad(a[low - 40:], ((0, 940), (0, 0), (0, 0)))[:940]
    return [one] * (WALK // 2) + [two] * (WALK // 2), [one] * (AIR // 2) + [two] * (AIR // 2), 0

def character(name, left=False, shut=50, **_):
    if name == 'darkrai': return darkrai()
    if name == 'steve': return steve(HERE / 'steve.webp', WALK, AIR)
    im = Image.open(HERE / 'characters.webp').convert('RGB'); W, H = im.size; c = list(SHEET).index(name); r = RIGS[name]['row']
    f = cut(im.crop((round(c * W / 8) + 6, round(r * H / 12) + 6, round(c * W / 8) + 155, round(r * H / 12) + 137)), 110, shut=shut)
    return puppet(f[:, ::-1] if left else f, RIGS[name], WALK, AIR)

def strip(name, h, frames):
    walk, air, note = frames
    def box(fs): m = np.any([f[..., 3] > 0 for f in fs], 0); ys, xs = np.nonzero(m); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    wx0, wy0, wx1, wy1 = box(walk); k = h * 2 / (wy1 - wy0); mid = (wx0 + wx1) / 2; ax0, ay0, ax1, ay1 = box(air)
    half = max(mid - min(wx0, ax0), max(wx1, ax1) - mid) # the walk in the middle of the cell, so that a turn never jumps
    five = lambda v: int(-(-v // 5) * 5); body = five((wx1 - wx0) * k / 2 + 1); side = max(0, five(half * k / 2 + 1 - body / 2)) # side: room beside the walking body for the stretched one
    w = (body + side * 2) * 2; H = (h + HEAD) * 2; span = w / k; up = H / k; cells = []
    assert (ay1 - ay0) * k <= H, name
    for f, foot in [(f, wy1) for f in walk] + [(f, ay1) for f in air]:
        cells.append(Image.fromarray(np.pad(f, ((200, 200), (200, 200), (0, 0))), 'RGBA').resize((w, H), Image.LANCZOS, box=(mid - span / 2 + 200, foot - up + 200, mid + span / 2 + 200, foot + 200)))
    s = Image.new('RGBA', (w * AIR, H * len(cells) // AIR)) # a row is 12 frames: four of the walk, one of the air
    for j, c in enumerate(cells): s.paste(c, (j % AIR * w, j // AIR * H))
    s.save(OUT / f'{name}.webp', 'WEBP', quality=40, alpha_quality=70, method=6)
    print(f"  {{ img: '{name}', w: {body}, h: {h}, side: {side}" + (f", stride: {round(note * k / 2)}" if name in SHEET else '') + ' },', '' if name in SHEET else note, (OUT / f'{name}.webp').stat().st_size // 1024, 'KB')

for name in sys.argv[1:] or [*PETS, *SHEET]:
    strip(name, PETS[name], clip(name)) if name in PETS else strip(name, SHEET[name]['h'], character(name, **SHEET[name]))
