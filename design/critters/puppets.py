# The characters, moved like paper puppets: one drawing of each, from the pictures Hikaru supplied, cut at the joints. No part is redrawn.
# Everything is a sum of whole turns of t, so the last frame runs into the first.
import math
import numpy as np
from PIL import Image, ImageDraw

BIG = 4 # drawn this much larger, then shrunk by build.py: smooth steps smaller than a pixel
PAD = 30 # room round the drawing, in its own pixels
STAND = .58 # the part of a stride that a foot spends on the ground

# points are pixels of the 149x131 cell of characters.webp, facing right. row: the drawing used. a, up: how far a foot swings and lifts
# legs: poly, top (still above it), ankle (moves as one below it), phase, mid (where its swing is centered, from where it is drawn), order
# (before the body: -1, after it: 1), drop (how much lower it stands), reach: the cut
# side goes on this far, for what another part hid. belly: down to here (y), and from x to x, the body stays whole behind the near legs; trim: bits left hanging between two legs
# arms: anything that swings from a root: poly, root, degrees in the walk, degrees in the air, phase, order, keep: a still copy under it, so no hole opens
RIGS = dict(
    mudkip=dict(row=0, a=10, up=7, bob=.9, roll=1.2, belly=(117, 57, 90), trim=[(90, 119), (90, 112), (98, 104), (98, 119)], legs=[
        dict(poly=[(96, 107), (107, 103), (116, 100), (116, 132), (94, 132)], top=104, ankle=120, phase=0, order=-1),
        dict(poly=[(46, 104), (69, 104), (69, 121), (66, 121), (65, 132), (46, 132)], top=104, ankle=120, phase=0, order=1),
        dict(poly=[(69, 104), (88, 104), (88, 132), (67, 132), (67, 121), (69, 121)], top=106, ankle=122, phase=.5, order=1)], arms=[
        dict(poly=[(16, 52), (45, 52), (62, 88), (52, 97), (50, 117), (16, 117)], root=(56, 98), walk=8, air=20, phase=.1, order=-1),
        dict(poly=[(78, 2), (118, 2), (114, 50), (84, 50)], root=(98, 54), walk=5, air=12, phase=.3, order=1)]),
    piplup=dict(row=0, a=10, up=7, bob=.8, roll=3.5, legs=[
        dict(poly=[(78, 117), (84, 113), (92, 111), (100, 115), (100, 124), (78, 124)], top=100, ankle=110, phase=.5, order=-1, mid=-6, drop=5),
        dict(poly=[(52, 118), (75, 118), (75, 133), (52, 133)], top=100, ankle=112, phase=0, order=-1, mid=6)], arms=[
        dict(poly=[(30, 70), (45, 70), (52, 80), (50, 100), (30, 103)], root=(54, 86), walk=9, air=30, phase=.25, order=-1)]),
    totodile=dict(row=1, a=12, up=9, bob=1.1, roll=2, legs=[
        dict(poly=[(80, 110), (88, 110), (97, 107), (104, 102), (113, 112), (113, 126), (80, 126)], top=100, ankle=112, phase=.5, order=-1, mid=-13, drop=5),
        dict(poly=[(39, 104), (66, 105), (64, 133), (34, 133), (38, 112)], top=104, ankle=119, phase=0, order=1, mid=10)], arms=[
        dict(poly=[(95, 63), (119, 63), (119, 83), (95, 83)], root=(94, 74), walk=14, air=35, phase=0, order=-1),
        dict(poly=[(12, 68), (35, 68), (46, 86), (42, 92), (42, 113), (12, 113)], root=(48, 98), walk=7, air=16, phase=.2, order=-1),
        dict(poly=[(30, 40), (45, 40), (50, 51), (62, 59), (62, 72), (46, 72), (30, 54)], root=(61, 67), walk=14, air=30, phase=.5, order=1)]),
    bulbasaur=dict(row=3, a=11, up=7, bob=.9, roll=1.2, belly=(118, 38, 90), legs=[
        dict(poly=[(100, 107), (124, 100), (124, 132), (96, 132), (96, 117)], top=106, ankle=121, phase=0, order=-1),
        dict(poly=[(22, 103), (50, 103), (50, 132), (22, 132)], top=104, ankle=120, phase=0, order=1),
        dict(poly=[(61, 103), (82, 103), (89, 116), (94, 132), (70, 132), (62, 118)], top=104, ankle=122, phase=.5, order=1)], arms=[]),
    creeper=dict(row=6, a=7, up=5, bob=.8, roll=1.6, legs=[
        dict(poly=[(30, 84), (55, 84), (55, 128), (30, 128)], top=70, ankle=80, phase=.5, order=-1, reach=64),
        dict(poly=[(99, 84), (124, 84), (124, 128), (93, 128), (93, 99), (99, 99)], top=70, ankle=80, phase=.5, order=-1, reach=86),
        dict(poly=[(56, 97), (93, 97), (93, 133), (56, 133)], top=80, ankle=90, phase=0, order=1)], arms=[]),
    toph=dict(row=0, a=12, up=7, bob=1, roll=1.2, legs=[
        dict(poly=[(76, 87), (97, 87), (106, 133), (79, 133), (76, 118), (74, 112), (76, 110)], top=88, ankle=121, phase=.5, order=-1, mid=-12),
        dict(poly=[(46, 87), (60, 87), (61, 111), (60, 119), (52, 133), (26, 133), (32, 100)], top=88, ankle=121, phase=0, order=-1, mid=13)], arms=[
        dict(poly=[(80, 51), (104, 51), (104, 80), (80, 80)], root=(78, 64), walk=9, air=28, phase=0, order=1),
        dict(poly=[(30, 55), (50, 55), (53, 69), (61, 70), (61, 83), (30, 83)], root=(50, 61), walk=6, air=8, phase=.5, order=1, keep=True)]),
)

def step(t, a, up): # where a foot is, from the middle of its swing: on the ground it goes back as fast as the ground does, then lifts and comes forward
    t %= 1
    if t < STAND: return a - 2 * a * t / STAND, 0
    s = (t - STAND) / (1 - STAND); return -a + 2 * a * (s * s * (3 - 2 * s)), up * math.sin(math.pi * s) ** 1.3

def mask(poly, shape):
    m = Image.new('L', (shape[1] * BIG, shape[0] * BIG)); ImageDraw.Draw(m).polygon([((x + PAD) * BIG, (y + PAD) * BIG) for x, y in poly], fill=1)
    return np.asarray(m) > 0

def outline(img, solid): # a dark line, one pixel of the drawing wide, inside the edge
    inner = solid.copy()
    for _ in range(BIG): inner[1:-1, 1:-1] &= inner[:-2, 1:-1] & inner[2:, 1:-1] & inner[1:-1, :-2] & inner[1:-1, 2:]
    img[solid & ~inner & (img[..., 3] > 0), :3] = (8, 20, 18)

def puppet(base, rig, walk, air):
    src = np.pad(base, ((PAD, PAD), (PAD, PAD), (0, 0))); shape = src.shape; big = src.repeat(BIG, 0).repeat(BIG, 1); H, W = big.shape[:2]
    Y, X = np.mgrid[0:H, 0:W].astype('float32'); X = X / BIG - PAD; Y = Y / BIG - PAD # in the drawing's own points
    parts = []; rest = big.copy(); low, left, right = rig.get('belly', (-99, 0, 0))
    for kind in 'legs', 'arms':
        for p in rig[kind]:
            m = mask(p['poly'], shape); piece = big.copy(); piece[~m, 3] = 0
            if not p.get('keep'): rest[m & ~((Y < low) & (X > left) & (X < right) & (p['order'] == 1)), 3] = 0
            if 'reach' in p:
                end = (p['reach'] + PAD) * BIG
                for row in piece:
                    on = np.flatnonzero(row[:, 3])
                    if len(on) > 12 * BIG: i, j = (on[-1], end) if end > on[-1] else (end, on[0]); row[i:j] = row[on[-1] - BIG if end > on[-1] else on[0] + BIG]
                    else: row[:, 3] = 0 # a crumb of the outline
                outline(piece, piece[..., 3] > 0)
            parts.append((kind, p, piece))
    if 'trim' in rig: rest[mask(rig['trim'], shape), 3] = 0
    if 'belly' in rig: outline(rest, (rest[..., 3] > 0) | (Y < low - 8))
    ys, xs = np.nonzero(base[..., 3]); cx, cy = (xs.min() + xs.max()) / 2, ys.max() * .75

    def draw(t, flying): # t: the turn of the walk, or 0 to 1 and back in the air
        sway = math.cos(math.pi * t)
        roll = math.radians(rig['roll'] * (2 * sway if flying else math.sin(2 * math.pi * t))); lift = 0 if flying else -rig['bob'] * (1 + math.cos(4 * math.pi * (t - .04))) # lowest when a foot lands
        c, s = math.cos(roll), math.sin(roll)
        bx, by = cx + (X - cx) * c + (Y + lift - cy) * s, cy - (X - cx) * s + (Y + lift - cy) * c # the point of the still body that shows here
        out = np.zeros((H, W, 4), 'uint8')
        def lay(img, x, y):
            i = np.clip(((y + PAD) * BIG).round().astype(int), 0, H - 1); j = np.clip(((x + PAD) * BIG).round().astype(int), 0, W - 1)
            q = img[i, j]; on = q[..., 3] > 0; out[on] = q[on]
        def move(kind, p, img):
            if kind == 'arms':
                turn = p['air'] * math.cos(math.pi * t + p['phase'] * 2) if flying else p['walk'] * math.sin(2 * math.pi * (t + p['phase']))
                rx, ry = p['root']; dx, dy = bx - rx, by - ry; r = np.hypot(dx, dy); g = -math.radians(turn) * np.clip(r / 25, 0, 1) # it bends: the root holds still
                lay(img, rx + dx * np.cos(g) - dy * np.sin(g), ry + dx * np.sin(g) + dy * np.cos(g))
            else:
                near = 1 if p['phase'] else -1
                fx, up = (rig['a'] * 1.1 * sway * near, 4 + 3 * sway * near) if flying else step(t + p['phase'], rig['a'], rig['up'])
                fx += p.get('mid', 0); fy = p.get('drop', 0) - up
                y = np.arange(-PAD, shape[0] - PAD, .25); w = np.clip((y - p['top']) / (p['ankle'] - p['top']), 0, 1)
                goes = np.maximum.accumulate(y + (1 - w) * -lift + w * fy) # each height of the leg: with the body at the top, with the foot at the bottom
                ly = np.interp(Y, goes, y); ly = np.interp(Y + (1 - np.interp(ly, y, w)) * (by - Y - lift), goes, y); w = np.interp(ly, y, w); lay(img, X - w * fx - (1 - w) * (X - bx), ly)
        for o in -1, 0, 1:
            if o: [move(*q) for q in parts if q[1]['order'] == o]
            else: lay(rest, bx, by)
        return out
    return [draw(j / walk, False) for j in range(walk)], [draw(j / (air - 1), True) for j in range(air)], 2 * rig['a'] / STAND * BIG

# Steve is made of boxes, so his picture gives him whole: each face is cut from it as it is, and the arms and legs turn at the shoulder and the hip.
# faces of the standing figure in steve.webp: corners in the order top left, top right, bottom right, bottom left
FACE = dict(
    head_side=[(609, 1095), (735, 1089), (735, 1290), (609, 1288)], head_front=[(735, 1089), (886, 1095), (886, 1291), (735, 1290)],
    body_front=[(708, 1291), (856, 1291), (856, 1579), (708, 1583)],
    arm_side=[(568, 1290), (634, 1290), (634, 1588), (568, 1584)], arm_front=[(634, 1290), (708, 1291), (708, 1586), (634, 1588)],
    far_front=[(856, 1291), (926, 1292), (926, 1578), (856, 1581)],
    leg_side=[(641, 1588), (708, 1588), (708, 1883), (641, 1874)], leg_front=[(708, 1588), (782, 1586), (782, 1878), (708, 1883)], leg2_front=[(782, 1586), (856, 1583), (856, 1873), (782, 1878)],
    body_side=[(690, 480), (714, 480), (714, 588), (690, 588)], sole=[(836, 893), (868, 880), (888, 884), (856, 902)], palm=[(888, 602), (950, 584), (962, 588), (908, 608)])
TURN = .675, .738 # how much of the way he faces, and of his width, the picture shows

def steve(path, walk, air, unit=14):
    im = Image.open(path).convert('RGB')
    def face(name, w, h): return np.asarray(im.transform((w * 8, h * 8), Image.QUAD, [v for k in (0, 3, 2, 1) for v in FACE[name][k]], Image.BICUBIC))
    skin = {n: face(n, *s) for n, s in dict(head_side=(8, 8), head_front=(8, 8), body_front=(8, 12), body_side=(4, 12), arm_side=(4, 12), arm_front=(4, 12), far_front=(4, 12), leg_side=(4, 12), leg_front=(4, 12), leg2_front=(4, 12), sole=(4, 4), palm=(4, 4)).items()}
    H, W = 44 * unit, 40 * unit; Y, X = np.mgrid[0:H, 0:W].astype('float32'); X = X / unit - 20; Y = 38 - Y / unit # y up, from the ground
    def box(out, depth, skins, size, at, joint, turn): # size: forward, up, across; at: its low back near corner; turned at the joint, forward for more than 0
        c, s = math.cos(turn), math.sin(turn); (l, h, d), (x0, y0, z0) = size, at
        def flat(f, u, z): x, y = f - joint[0], u - joint[1]; x, y = joint[0] + x * c - y * s, joint[1] + x * s + y * c; return np.array([x * TURN[0] + z * TURN[1], y, x * TURN[1] - z * TURN[0]])
        x1, y1, z1 = x0 + l, y0 + h, z0 + d
        for skinned, o, u, v in ((skins[0], (x0, y1, z0), (x1, y1, z0), (x0, y0, z0)), (skins[1], (x1, y1, z0), (x1, y1, z1), (x1, y0, z0)), (skins[2], (x0, y0, z0), (x1, y0, z0), (x0, y0, z1)), (skins[3], (x0, y1, z0), (x1, y1, z0), (x0, y1, z1))):
            if skinned is None: continue
            o, u, v = flat(*o), flat(*u), flat(*v); u, v = u - o, v - o; det = u[0] * v[1] - u[1] * v[0]
            if abs(det) < 1e-3: continue
            p = ((X - o[0]) * v[1] - (Y - o[1]) * v[0]) / det; q = (u[0] * (Y - o[1]) - u[1] * (X - o[0])) / det; z = o[2] + p * u[2] + q * v[2]
            on = (p >= 0) & (p < 1) & (q >= 0) & (q < 1) & (z > depth + 1e-3); th, tw = skinned.shape[:2]
            out[on, :3] = skinned[(q[on] * th).astype(int), (p[on] * tw).astype(int)]; out[on, 3] = 255; depth[on] = z[on]
    top = {n: np.broadcast_to(skin[n][:6].mean((0, 1)), (4, 4, 3)).astype('uint8') for n in ('arm_front', 'head_front', 'leg_front')} # the tops, which the picture does not show: the color at their edge
    def draw(near, far, arm, arm2, nod, ground):
        out = np.zeros((H, W, 4), 'uint8'); depth = np.full((H, W), -99.); k = skin
        def low(a): return 12 - 12 * math.cos(a) - abs(2 * math.sin(a)) # how far the foot's lowest corner is off the ground
        y = -min(low(near), low(far)) if ground else 0
        for skins, size, at, joint, turn in (
            ((k['leg_side'], k['leg2_front'], k['sole'], top['leg_front']), (4, 12, 4), (-2, 0, 0), (0, 12), far), ((k['leg_side'], k['leg_front'], k['sole'], top['leg_front']), (4, 12, 4), (-2, 0, -4), (0, 12), near),
            ((k['body_side'], k['body_front'], None, None), (4, 12, 8), (-2, 12, -4), (0, 12), 0),
            ((k['arm_side'], k['far_front'], k['palm'], top['arm_front']), (4, 12, 4), (-2, 12, 4), (0, 22), arm2), ((k['arm_side'], k['arm_front'], k['palm'], top['arm_front']), (4, 12, 4), (-2, 12, -8), (0, 22), arm),
            ((k['head_side'], k['head_front'], None, top['head_front']), (8, 8, 8), (-4, 24, -4), (0, 24), nod)):
            box(out, depth, skins, size, (at[0], at[1] + y, at[2]), (joint[0], joint[1] + y), turn)
        return out
    reach = 6.5 # how far a foot goes out, of a leg of 12
    def leg(t): return math.asin(step(t, reach, 0)[0] / 12)
    W1 = [draw(leg(t), leg(t + .5), -.62 * math.cos(2 * math.pi * (t - .02)), .62 * math.cos(2 * math.pi * (t - .02)), .03 * math.sin(4 * math.pi * t), True) for t in (j / walk for j in range(walk))]
    A1 = [draw(.75 * c, -.75 * c, 2.85 + .3 * c, 2.85 - .3 * c, .12 * c, False) for c in (math.cos(math.pi * j / (air - 1)) for j in range(air))]
    return W1, A1, 2 * reach / STAND * TURN[0] * unit
