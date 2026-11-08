# Mesa nova da Engenharia (arte raw/board7_eng.png, mesmo layout da mesa da Pesquisa) e o engenheiro animado.
# Igual ao tools/pes_rig.py: recorta o engenheiro da própria arte em camadas nítidas (corpo, cabeça, mãos com o leque),
# gera os olhos (piscar, olhar para baixo, fechados de alegria, desconfiado) e limpa a mesa: tira ele (fundo e cadeira
# completados), as molduras dos espaços, os baralhos, a mão e o hexágono pintados (o jogo desenha tudo isso por cima).
# Saída: assets/board7_eng.webp, assets/eng_rig.webp, assets/eng_rig.json, assets/deck_e7.webp, assets/deck_p7.webp
import numpy as np, json, sys
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import cv2

RAW = np.array(Image.open('raw/board7_eng.png').convert('RGB')).astype(int)
H0, W0 = RAW.shape[:2]
X0, Y0, X1, Y1 = 540, 0, 1110, 386          # recorte do engenheiro + cadeira
TBL = 381                                   # borda da mesa
r = RAW[Y0:Y1, X0:X1]; H, W = r.shape[:2]
L = r.max(2)
DBG = '--dbg' in sys.argv

def poly(pts, w=W, h=H, ox=X0, oy=Y0):
    im = Image.new('L', (w, h), 0); ImageDraw.Draw(im).polygon([(x - ox, y - oy) for x, y in pts], fill=1)
    return np.array(im).astype(bool)

# ---------- pessoa: contorno à mão, ajustado ao traço preto do desenho ----------
OUT = [(745, 75), (760, 55), (780, 35), (820, 20), (840, 12), (890, 25), (910, 45), (920, 65), (912, 88), (907, 115), (897, 150), (890, 170),
       (980, 210), (1030, 240), (1060, 280), (1080, 310), (1095, 350), (1100, 386), (570, 386), (575, 350), (590, 310), (615, 260), (655, 230),
       (705, 205), (750, 185), (765, 165), (760, 140), (755, 100)]
pm = poly(OUT)
core = nd.binary_erosion(pm, iterations=7); zone = nd.binary_dilation(pm, iterations=9)
black = L < 48; free = zone & ~black
lab, _ = nd.label(free); ids = np.unique(lab[core & free]); ids = ids[ids > 0]
M = np.isin(lab, ids) | core
for _ in range(3): M |= nd.binary_dilation(M) & black & zone
M = nd.binary_fill_holes(nd.binary_opening(M, iterations=1))
M[TBL - Y0:] = False                         # nada abaixo da borda da mesa é dele

# ---------- partes ----------
HN = M & poly([(714, 252), (745, 226), (800, 212), (880, 212), (944, 228), (972, 252), (956, 300), (950, 335), (942, 372), (905, 380), (840, 380),
               (762, 380), (734, 366), (726, 320), (720, 290)])
HD = M & ~HN & poly([(730, 0), (940, 0), (936, 100), (920, 110), (910, 120), (898, 160), (884, 190), (862, 204), (832, 210), (804, 204), (780, 192), (765, 170),
                     (756, 140), (740, 110), (730, 100)])
HD = nd.binary_fill_holes(HD) & ~HN
BODY = M & ~HN & ~HD

def nearest_fill(ok):
    _, (iy, ix) = nd.distance_transform_edt(~ok, return_indices=True); return r[iy, ix]
def layer(mask, into, ext):
    rgb = nearest_fill(mask); a = mask | (into & nd.binary_dilation(mask, iterations=ext))
    return np.dstack([rgb, a * 255]).astype(np.uint8)
body = layer(BODY, HD | HN, 12)
head = layer(HD, HN | BODY, 10)
hands = np.dstack([r, HN * 255]).astype(np.uint8)

# ---------- olhos ----------
EX0, EY0, EX1, EY1 = 798, 116, 892, 150
EYES = [dict(xa=806, xb=832, T=lambda u: 123.6 + 6.2 * u ** 1.6, B=lambda u: 129.6 + 2.6 * np.sin(np.pi * u) + .6 * u, skin=(808, 828, 134, 138)),
        dict(xa=859, xb=882, T=lambda u: 134.0 - .6 * np.sin(np.pi * u), B=lambda u: 139.2 + 1.0 * np.sin(np.pi * u), skin=(862, 880, 141, 146))]
LASH = np.array([26, 14, 12])
def eye_patch(kind):
    P = RAW[EY0:EY1, EX0:EX1].copy().astype(float); AL = np.zeros(P.shape[:2])
    def put(x, y, c):
        if EX0 <= x < EX1 and EY0 <= y < EY1: P[y - EY0, x - EX0] = c; AL[y - EY0, x - EX0] = 1
    for k, e in enumerate(EYES):
        sx0, sx1, sy0, sy1 = e['skin']; sk = RAW[sy0:sy1, sx0:sx1].reshape(-1, 3); sk = sk[sk.max(1) > 150]
        lid = np.median(sk, 0) * .9; n = e['xb'] - e['xa']
        for i, x in enumerate(range(e['xa'], e['xb'] + 1)):
            u = i / max(1, n); w = np.sin(np.pi * u); t = int(round(e['T'](u))); b = int(round(e['B'](u))); h = b - t
            if kind in ('closed', 'happy'):
                for y in range(t, b + 1): put(x, y, lid * (1 - .07 * (y - t) / max(1, h)))
                line = int(round(b - .5 - (1.8 * w if kind == 'happy' else -.3 * w)))
                put(x, line, LASH)
                if kind == 'happy' or w > .25: put(x, line - 1, LASH)
                continue
            f = {'half': .55, 'narrow': .45, 'down': .4}[kind]; cut = t + int(round(h * f))
            for y in range(t, cut): put(x, y, lid * (1 - .08 * (y - t) / max(1, cut - t)))
            put(x, cut, LASH)
            if kind == 'down':
                for y in range(b, cut + 1, -1):
                    if y - 2 > cut: put(x, y, RAW[y - 2, x])
            if kind == 'narrow': put(x, b, lid * .95)
    return np.dstack([np.clip(P, 0, 255), AL * 255]).astype(np.uint8)
EYEK = ['half', 'closed', 'down', 'happy', 'narrow']
eyes = [eye_patch(k) for k in EYEK]

# ---------- mesa limpa ----------
B = RAW.astype(np.uint8)[..., ::-1].copy()        # BGR para o OpenCV
# baralhos: recortes da arte (com o fundo em volta, como deck_e/deck_p da Pesquisa)
Image.fromarray(RAW[281:444, 209:392].astype(np.uint8)).save('assets/deck_e7.webp', quality=95)
Image.fromarray(RAW[756:938, 1281:1480].astype(np.uint8)).save('assets/deck_p7.webp', quality=95)
yy, xx = np.mgrid[0:H0, 0:W0]
def bpoly(pts): return poly(pts, W0, H0, 0, 0)
# molduras dos espaços (vermelhas e azuis), só dentro das duas fileiras
R_, G_, B_ = RAW[..., 0], RAW[..., 1], RAW[..., 2]
rows = bpoly([(405, 404), (1272, 404), (1286, 536), (396, 536)]) | bpoly([(318, 604), (1360, 604), (1376, 764), (300, 764)])
frame = rows & (((R_ > 110) & (R_ - G_ > 55) & (R_ - B_ > 40)) | ((B_ > 110) & (B_ - R_ > 35)) | ((RAW.max(2) > 150) & (RAW.max(2) - RAW.min(2) < 60)))
frame = nd.binary_dilation(frame, iterations=2) & rows
hole = frame.copy()
hole |= bpoly([(1540, 794), (1654, 794), (1654, 924), (1540, 924)])             # hexágono (fica atrás dos botões)
hole |= bpoly([(1430, 750), (1490, 750), (1490, 806), (1430, 806)])            # canto da mesa atrás do baralho do jogador
# baralho do oponente, parte de cima: armário e parede continuam para baixo; embaixo do monitor, a prateleira da direita
RAWF = RAW.astype(float)
for y in range(276, 366):
    src = 275 - ((y - 276) % 40)
    RAWF[y, 205:340] = RAWF[src, 205:340]
    RAWF[y, 340:393] = RAWF[y, 410:463]
# mesa embaixo do baralho: cor da mesa (das bordas) + textura do tapete, com sombra da prateleira em cima
top = np.median(RAW[366:370, 205:393].reshape(-1, 3), 0); bot = np.median(RAW[447:452, 300:380].reshape(-1, 3), 0)
rng = np.random.default_rng(7); tex = np.repeat(np.repeat(rng.normal(0, 3, (41, 94, 1)), 2, 0), 2, 1) * np.ones(3)
for y in range(366, 448):
    u = (y - 366) / 81; c = top * (1 - u) + bot * u; c = c * (.82 + .18 * min(1, u * 3))
    RAWF[y, 205:393] = c + tex[(y - 366) % 81, :188]
# borda de trás da mesa (a linha laranja que vem da direita) continua atrás do baralho
for x in range(205, 393):
    k = (x - 205) % 106; sx = 410 + (k if k < 53 else 105 - k)
    RAWF[366:378, x] = RAW[366:378, sx]
# emenda: 3 px de transição em volta
for (ya, yb, xa, xb) in [(443, 451, 200, 398), (366, 448, 200, 212), (366, 448, 386, 398)]:
    blk = RAWF[ya:yb, xa:xb].copy(); RAWF[ya:yb, xa:xb] = nd.uniform_filter(blk, size=(5, 5, 1))
B = np.clip(RAWF, 0, 255).astype(np.uint8)[..., ::-1].copy()
B = cv2.inpaint(B, hole.astype(np.uint8) * 255, 4, cv2.INPAINT_TELEA)
out = B[..., ::-1].astype(float)
# mão e baralho do jogador: borda da mesa e chapas do chão são horizontais -> repete (indo e voltando, sem emenda)
# uma faixa limpa do lado esquerdo da mão
def tile(x0, x1, y0, y1, s0, s1):
    n = s1 - s0
    for x in range(x0, x1):
        k = (x - x0) % (2 * n); sx = s0 + (k if k < n else 2 * n - 1 - k)
        out[y0:y1, x] = RAW[y0:y1, sx]
tile(448, 1430, 764, 806, 336, 448)
tile(448, 1488, 806, H0, 336, 448)
for i in range(16):                          # emenda suave com o chão original à direita
    u = (i + 1) / 17; out[806:, 1488 + i] = out[806:, 1487] * (1 - u) + RAW[806:, 1488 + i] * u
# --- pessoa: fundo e cadeira completados (TELEA) no recorte
full = np.zeros((H0, W0), bool); full[Y0:Y1, X0:X1] = nd.binary_dilation(M, iterations=2)
o8 = np.clip(out, 0, 255).astype(np.uint8)[..., ::-1].copy()
o8 = cv2.inpaint(o8, full.astype(np.uint8) * 255, 9, cv2.INPAINT_TELEA)
out = o8[..., ::-1].astype(float)
board = np.clip(out, 0, 255).astype(np.uint8)
Image.fromarray(board).save('assets/board7_eng.webp', quality=93, method=6)
base = board[Y0:Y1, X0:X1]

# ---------- atlas (o verso da carta vem do atlas da pesquisadora) ----------
pj = json.load(open('assets/pes_rig.json')); pa = Image.open('assets/pes_rig.webp')
bx, by, bw, bh = pj['rects']['back']; pk = pj.get('k', 1); back = np.array(pa.crop((bx, by, bx + bw, by + bh)).resize((bw // pk, bh // pk), Image.LANCZOS))   # atlas da pesquisadora pode estar em 2× (hires_rigs.py)
tiles = [('base', np.dstack([base, np.full(base.shape[:2], 255)]).astype(np.uint8)), ('body', body), ('head', head), ('hands', hands)] + \
        [('eye_' + k, e) for k, e in zip(EYEK, eyes)] + [('back', back)]
AW = W * 2; x = y = rowh = 0; rects = {}; pos = []
for n, t in tiles:
    h, w = t.shape[:2]
    if x + w > AW: x = 0; y += rowh; rowh = 0
    pos.append((n, x, y)); rects[n] = [x, y, w, h]; x += w; rowh = max(rowh, h)
atlas = Image.new('RGBA', (AW, y + rowh), (0, 0, 0, 0))
for (n, px, py), (_, t) in zip(pos, tiles): atlas.paste(Image.fromarray(t), (px, py))
atlas.save('assets/eng_rig.webp', lossless=True, quality=100, method=6)
J = {'roi': [X0, Y0, W, H], 'rects': rects, 'eyes': [EX0, EY0], 'tbl': TBL, 'emote': [930, 30], 'fan': [842, 248], 'rise': 62, 'breath': 205, 'pivot': [835, TBL]}
json.dump(J, open('assets/eng_rig.json', 'w'))
print('atlas', atlas.size)
if DBG:
    D = sys.argv[-1]
    v = r.copy(); col = np.zeros_like(v); col[BODY] = (0, 0, 255); col[HD] = (255, 0, 0); col[HN] = (0, 255, 0)
    v = (v * .55 + col * .45).astype(np.uint8); v[~M] = (v[~M] * .3).astype(np.uint8)
    Image.fromarray(v).resize((W * 2, H * 2), Image.NEAREST).save(D + '/masks.png')
    Image.fromarray(board).save(D + '/board.png')
    big = Image.new('RGBA', ((EX1 - EX0) * 6 * 3, (EY1 - EY0) * 6 * 2), (40, 40, 40, 255))
    for i, e in enumerate([None] + eyes):
        im = Image.fromarray(RAW[EY0:EY1, EX0:EX1].astype(np.uint8)).convert('RGBA')
        if e is not None: im.alpha_composite(Image.fromarray(e))
        big.paste(im.resize(((EX1 - EX0) * 6, (EY1 - EY0) * 6), Image.NEAREST), ((i % 3) * (EX1 - EX0) * 6, (i // 3) * (EY1 - EY0) * 6))
    big.save(D + '/eyes.png')
