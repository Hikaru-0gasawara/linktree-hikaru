# The Magic card's blueprint, drawn flat for Higgsfield to finish (docs/adr/0001): a full-art card like a real borderless
# Magic card. The art runs to every edge; the name bar, type bar and text box are solid plates over it, the mana cost sits at
# the right end of the name bar, a collector strip closes the bottom. The words are the site's own (site/i18n.js, Portuguese).
# usage: python design/magic-frame/template.py <out-dir>   (needs node on the PATH; writes <card>-blueprint.png for every card)
import json
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
W, H = 1088, 1520         # Higgsfield size (multiples of 16), the card's 460x642 proportion
S = W / 460               # card px -> blueprint px
# the geometry, in card px (460x642); site/styles.css holds each finished card's own measured boxes
GEO = {
    'title': (24, 20, 436, 56),
    'type': (24, 346, 436, 376),
    'text': (30, 376, 430, 594),
    'pt': (354, 570, 440, 604),   # Hikaru's card only
    'collector': (24, 608, 436, 634),
}
PLAQUE_Y = (554, 582)
# plate: the solid colour of the bars and the text box; line: their pinline; ink: the text on them
CARDS = {
    'hikaru': dict(plate='#4a3512', line='#e0b750', ink='#fff6dc', mana='WUBRG', pt='*/*'),
    'portfolio': dict(k='pf', plate='#5c1a1c', line='#5aa0e0', ink='#fff0ea', mana='UR', play=True),
    'aquasense': dict(k='aq', plate='#0c4a44', line='#8fd6a0', ink='#eefcf4', mana='GU', play=True),
    'ecos': dict(k='ec', plate='#1d1a24', line='#5fd6cf', ink='#eef0f4', mana='1B'),
    'ferrovia': dict(k='fe', plate='#efe6cf', line='#b8392c', ink='#2a1a12', mana='RW'),
    'fabio': dict(k='fb', plate='#14294d', line='#f0a63a', ink='#eef5ff', mana='UB'),
    'cofre': dict(k='cf', plate='#2b3138', line='#c3ccd4', ink='#f1f5f8', mana='2'),
    'mylarplist': dict(k='ml', plate='#1f1d45', line='#a7adff', ink='#f3f2ff', mana='WU'),
}
PIP = {'W': '#f8f3d0', 'U': '#a9d8f0', 'B': '#b9b0ac', 'R': '#f3a583', 'G': '#9bcfa8', '1': '#cfc8c2', '2': '#cfc8c2'}

def strings():
    js = "import('./site/i18n.js').then(m => process.stdout.write(JSON.stringify(m.STRINGS.pt)))"
    return json.loads(subprocess.run(['node', '-e', js], cwd=ROOT, capture_output=True, check=True).stdout.decode('utf-8'))

def font(size, style=''):
    return ImageFont.truetype(f'C:/Windows/Fonts/pala{style}.ttf', round(size * S))

def box(k):
    return [round(v * S) for v in GEO[k]]

def wrap(d, text, f, width):
    lines, cur = [], ''
    for w in text.split():
        t = f'{cur} {w}'.strip()
        if cur and d.textlength(t, font=f) > width: lines.append(cur); cur = w
        else: cur = t
    return lines + [cur]

def draw(card, s, n):
    c = CARDS[card]; k = c.get('k')
    im = Image.new('RGB', (W, H), '#6f7f86')
    d = ImageDraw.Draw(im)
    ink, plate, line = c['ink'], c['plate'], c['line']
    d.text((W / 2, 200 * S), 'FULL-BLEED ART', font=font(20, 'b'), fill='#8d9ca2', anchor='mm')
    d.rectangle((0, round(604 * S), W, H), fill='#0b0b0d')
    r = dict(outline=line, width=4)
    d.rectangle(box('text'), fill=plate, **r)
    for b in ('title', 'type'): d.rounded_rectangle(box(b), radius=round(9 * S), fill=plate, **r)
    x0, y0, x1, y1 = box('title'); mid = (y0 + y1) / 2
    name = 'Hikaru Ogasawara' if card == 'hikaru' else s[k + 'Title']
    d.text((x0 + 12 * S, mid), name, font=font(19, 'b'), fill=ink, anchor='lm')
    for i, m in enumerate(reversed(c['mana'])):
        cx = x1 - (18 + i * 21) * S; q = 9 * S
        d.ellipse((cx - q, mid - q, cx + q, mid + q), fill=PIP[m], outline='#111', width=2)
        d.text((cx, mid), m, font=font(12, 'b'), fill='#111', anchor='mm')
    x0, y0, x1, y1 = box('type')
    typ = f"Criatura Lendária — {s['role']} · {s['school']}" if card == 'hikaru' else s[k + 'Type']
    d.text((x0 + 12 * S, (y0 + y1) / 2), typ, font=font(11.5 if card == 'hikaru' else 13, 'b'), fill=ink, anchor='lm')
    x0, y0, x1, y1 = box('text'); y = y0 + 8 * S; pad = 14 * S
    f, lh = font(12.5), 17 * S
    def para(text, fnt=f):
        nonlocal y
        for ln in wrap(d, text, fnt, x1 - x0 - 2 * pad): d.text((x0 + pad, y), ln, font=fnt, fill=ink); y += lh
    def pair(label, value):
        nonlocal y
        d.text((x0 + pad, y), label, font=font(12.5, 'bi'), fill=ink)
        d.text((x0 + pad + d.textlength(label + '  ', font=font(12.5, 'bi')), y), value, font=f, fill=ink); y += lh
    if card == 'hikaru':
        for a in ('focus', 'speaks', 'base'): pair(s[a + 'Label'], s[a].replace('日本語', 'JP'))
        para(s['about'], font(12.5, 'i')); para(s['skills'], font(11.5))
        buttons = [s['email'], s['linkedin'], s['github'], s['resume']]
    else:
        para(s[k + 'Desc']); y += 4 * S
        for lab, a in (('pfStackLabel', 'Stack'), ('pfHighlightsLabel', 'Highlights'), ('pfStatusLabel', 'Status')): pair(s[lab], s[k + a])
        buttons = ([s['play']] if c.get('play') else []) + [s['pfCode']]
    bw = 70 if card == 'hikaru' else 118
    for i, b in enumerate(buttons):
        bx = (42 + i * (bw + 8)) * S; by0, by1 = (v * S for v in PLAQUE_Y)
        d.rounded_rectangle((bx, by0, bx + bw * S, by1), radius=round(5 * S), fill=plate, **r)
        d.text((bx + bw * S / 2, (by0 + by1) / 2), b, font=font(12, 'b'), fill=ink, anchor='mm')
    if c.get('pt'):
        p = box('pt'); d.rounded_rectangle(p, radius=round(7 * S), fill=plate, **r)
        d.text(((p[0] + p[2]) / 2, (p[1] + p[3]) / 2), c['pt'], font=font(19, 'b'), fill=ink, anchor='mm')
    x0, y0, x1, y1 = box('collector')
    status = s['open'] if card == 'hikaru' else s[k + 'Status']
    d.text((x0 + 6 * S, (y0 + y1) / 2), f'HKR • {n:04d} • PT     {status}', font=font(9.5, 'b'), fill='#d9d4c6', anchor='lm')
    d.text((x1 - 6 * S, (y0 + y1) / 2), 'SP · BR' if card == 'hikaru' else '2026', font=font(9.5, 'b'), fill='#d9d4c6', anchor='rm')
    assert y <= PLAQUE_Y[0] * S, f'{card}: the text runs into the plaques'
    return im

if __name__ == '__main__':
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    s = strings()
    for n, card in enumerate(CARDS, 1): draw(card, s, n).save(out / f'{card}-blueprint.png')
