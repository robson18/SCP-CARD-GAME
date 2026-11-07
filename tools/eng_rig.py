# Engenheiro da mesa da Engenharia: recorta a arte da cena de conversa (assets/eng_dialog.webp, reduzida a 0.2848)
# em camadas nítidas (corpo com os braços cruzados e cabeça), gera os olhos (piscar, olhar para baixo, fechados de
# alegria, desconfiado) e monta o atlas no mesmo formato do boneco da pesquisadora (tools/pes_rig.py).
# Saída: assets/eng_rig.webp e assets/eng_rig.json
import numpy as np, json, sys
from PIL import Image, ImageDraw
from scipy import ndimage as nd
sys.path.insert(0, 'tools')
from eng_rig_mask import person_mask, small, X0, Y0, X1, Y1

A = small()                      # 952 x 536
OX, OY = 361, -69                # cena reduzida -> tabuleiro (braços apoiados na borda da mesa, y 381)
M, _ = person_mask(A)
r = A[Y0:Y1, X0:X1]; H, W = r.shape[:2]
R, G, B = r[..., 0], r[..., 1], r[..., 2]
yy, xx = np.mgrid[0:H, 0:W]; KX, KY = xx + X0, yy + Y0

def poly(pts):
    im = Image.new('L', (W, H), 0); ImageDraw.Draw(im).polygon([(x - X0, y - Y0) for x, y in pts], fill=1)
    return np.array(im).astype(bool)

# cabeça: cabelo, rosto e barba (a gola fica no corpo)
HD = M & poly([(400, 60), (560, 60), (545, 150), (538, 190), (524, 212), (506, 232), (488, 242), (462, 242), (440, 234), (424, 216), (410, 196), (404, 150)])
BODY = M & ~HD

def nearest_fill(ok):
    _, (iy, ix) = nd.distance_transform_edt(~ok, return_indices=True); return r[iy, ix]
def layer(mask, into, ext):
    rgb = nearest_fill(mask); a = mask | (into & nd.binary_dilation(mask, iterations=ext))
    return np.dstack([rgb, a * 255]).astype(np.uint8)
body = layer(BODY, HD, 12)
head = layer(HD, BODY, 8)

# ---------- olhos (coordenadas da cena reduzida) ----------
EX0, EY0, EX1, EY1 = 444, 150, 522, 180
EYES = [dict(xa=453, xb=470, t0=159.0, t1=161.0, b0=163.4, b1=164.6, skin=(456, 467, 166, 170)),     # olho verde
        dict(xa=499, xb=513, t0=166.6, t1=167.2, b0=171.0, b1=171.0, skin=(501, 512, 174, 177))]     # olho cego, com a cicatriz
LASH = np.array([30, 16, 14])
def eye_patch(kind):
    P = A[EY0:EY1, EX0:EX1].copy().astype(float); AL = np.zeros(P.shape[:2])
    def put(x, y, c):
        if EX0 <= x < EX1 and EY0 <= y < EY1: P[y - EY0, x - EX0] = c; AL[y - EY0, x - EX0] = 1
    for e in EYES:
        sx0, sx1, sy0, sy1 = e['skin']; sk = A[sy0:sy1, sx0:sx1].reshape(-1, 3); skin = np.median(sk, 0); lid = skin * .86
        n = e['xb'] - e['xa']
        for i, x in enumerate(range(e['xa'], e['xb'] + 1)):
            u = i / max(1, n); w = np.sin(np.pi * u)
            t = int(round(e['t0'] + (e['t1'] - e['t0']) * u - .8 * w)); b = int(round(e['b0'] + (e['b1'] - e['b0']) * u + .6 * w)); h = b - t
            if kind in ('closed', 'happy'):
                for y in range(t, b + 1): put(x, y, lid * (1 - .06 * (y - t) / max(1, h)))
                line = int(round(b - .5 - (1.6 * w if kind == 'happy' else -0.2 * w)))
                put(x, line, LASH)
                if kind == 'happy' or w > .25: put(x, line - 1 if kind == 'happy' else line, LASH)
                continue
            f = {'half': .55, 'narrow': .45, 'down': .4}[kind]; cut = t + int(round(h * f))
            for y in range(t, cut): put(x, y, lid)
            put(x, cut, LASH)
            if kind == 'down':
                for y in range(b, cut + 1, -1):
                    if y - 1 > cut: put(x, y, A[y - 1, x])
            if kind == 'narrow': put(x, b, lid * .95)
    return np.dstack([np.clip(P, 0, 255), AL * 255]).astype(np.uint8)
EYEK = ['half', 'closed', 'down', 'happy', 'narrow']
eyes = [eye_patch(k) for k in EYEK]

# ---------- atlas (o verso da carta vem do atlas da pesquisadora) ----------
pj = json.load(open('assets/pes_rig.json')); pa = Image.open('assets/pes_rig.webp')
bx, by, bw, bh = pj['rects']['back']; back = np.array(pa.crop((bx, by, bx + bw, by + bh)))
base = np.array(Image.open('assets/board7_eng.webp').convert('RGB'))[Y0 + OY:Y0 + OY + H, X0 + OX:X0 + OX + W]
base = np.dstack([base, np.full(base.shape[:2], 255)]).astype(np.uint8)
tiles = [('base', base), ('body', body), ('head', head)] + [('eye_' + k, e) for k, e in zip(EYEK, eyes)] + [('back', back)]
AW = W * 2; x = y = rowh = 0; rects = {}; pos = []
for n, t in tiles:
    h, w = t.shape[:2]
    if x + w > AW: x = 0; y += rowh; rowh = 0
    pos.append((n, x, y)); rects[n] = [x, y, w, h]; x += w; rowh = max(rowh, h)
atlas = Image.new('RGBA', (AW, y + rowh), (0, 0, 0, 0))
for (n, px, py), (_, t) in zip(pos, tiles): atlas.paste(Image.fromarray(t), (px, py))
atlas.save('assets/eng_rig.webp', lossless=True, quality=100, method=6)
J = {'roi': [X0 + OX, Y0 + OY, W, H], 'rects': rects, 'eyes': [EX0 + OX, EY0 + OY], 'tbl': 381, 'emote': [930, 18],
     'pile': [836, 400], 'pivot': [836, 381], 'breath': 205}
json.dump(J, open('assets/eng_rig.json', 'w'))
print('atlas', atlas.size, J)
if '--dbg' in sys.argv:
    D = sys.argv[-1]
    v = r.copy(); col = np.zeros_like(v); col[BODY] = (0, 0, 255); col[HD] = (255, 0, 0)
    v = (v * .55 + col * .45).astype(np.uint8); v[~M] = (v[~M] * .3).astype(np.uint8)
    Image.fromarray(v).resize((W * 2, H * 2), Image.NEAREST).save(D + '/emask.png')
    big = Image.new('RGBA', ((EX1 - EX0) * 8 * 3, (EY1 - EY0) * 8 * 2), (40, 40, 40, 255))
    for i, e in enumerate(eyes):
        im = Image.fromarray(A[EY0:EY1, EX0:EX1].astype(np.uint8)).convert('RGBA'); im.alpha_composite(Image.fromarray(e))
        big.paste(im.resize(((EX1 - EX0) * 8, (EY1 - EY0) * 8), Image.NEAREST), ((i % 3) * (EX1 - EX0) * 8, (i // 3) * (EY1 - EY0) * 8))
    big.save(D + '/eeyes.png')
