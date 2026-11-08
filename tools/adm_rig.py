# Mesa nova da Administração (arte raw/board8_adm.png, mesmo layout da mesa da Pesquisa) e a Rebeca animada (gerado a partir de tools/eng_rig.py).
# Igual ao tools/pes_rig.py: recorta a Rebeca da própria arte em camadas nítidas (corpo, cabeça, mãos com o leque),
# gera os olhos (piscar, olhar para baixo, fechados de alegria, desconfiado) e limpa a mesa: tira ele (fundo e cadeira
# completados), as molduras dos espaços, os baralhos, a mão e o hexágono pintados (o jogo desenha tudo isso por cima).
# Saída: assets/board8_adm.webp, assets/adm_rig.webp, assets/adm_rig.json, assets/deck_e8.webp, assets/deck_p8.webp
import numpy as np, json, sys
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import cv2

RAW = np.array(Image.open('raw/board8_adm.png').convert('RGB')).astype(int)
H0, W0 = RAW.shape[:2]
X0, Y0, X1, Y1 = 590, 0, 1100, 386          # recorte da Rebeca + cadeira
TBL = 381                                   # borda da mesa
r = RAW[Y0:Y1, X0:X1]; H, W = r.shape[:2]
L = r.max(2)
DBG = '--dbg' in sys.argv

def poly(pts, w=W, h=H, ox=X0, oy=Y0):
    im = Image.new('L', (w, h), 0); ImageDraw.Draw(im).polygon([(x - ox, y - oy) for x, y in pts], fill=1)
    return np.array(im).astype(bool)

# ---------- pessoa: contorno à mão, ajustado ao traço preto do desenho ----------
OUT = [(800, 0), (880, 0), (900, 20), (908, 45), (916, 80), (914, 120), (906, 150), (898, 175), (896, 192), (878, 200), (892, 214), (960, 234), (1010, 250),
       (1030, 272), (1036, 320), (1042, 386), (645, 386), (648, 320), (655, 270), (675, 248), (720, 232), (788, 212), (796, 200), (776, 192), (772, 175),
       (760, 150), (752, 120), (750, 80), (758, 45), (775, 15)]
pm = poly(OUT)
core = nd.binary_erosion(pm, iterations=7); zone = nd.binary_dilation(pm, iterations=9)
black = L < 48; free = zone & ~black
lab, _ = nd.label(free); ids = np.unique(lab[core & free]); ids = ids[ids > 0]
M = np.isin(lab, ids) | core
for _ in range(3): M |= nd.binary_dilation(M) & black & zone
M = nd.binary_fill_holes(nd.binary_opening(M, iterations=1))
M[TBL - Y0:] = False                         # nada abaixo da borda da mesa é dele

# ---------- partes ----------
HN = M & poly([(750, 240), (800, 210), (860, 206), (906, 210), (952, 238), (946, 292), (934, 302), (944, 348), (915, 354), (870, 348), (840, 354),
               (800, 348), (764, 350), (760, 302), (750, 292)])
HD = M & ~HN & poly([(745, 0), (925, 0), (920, 180), (897, 192), (870, 198), (800, 198), (778, 192), (752, 180)])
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
EX0, EY0, EX1, EY1 = 790, 112, 882, 134
W6 = lambda u: np.sin(np.pi * u) ** .6
EYES = [dict(xa=796, xb=820, T=lambda u: 123.6 - 3.6 * W6(u), B=lambda u: 124.0 + 3.0 * W6(u), skin=(800, 816, 129, 132)),
        dict(xa=851, xb=874, T=lambda u: 123.3 - 3.6 * W6(u), B=lambda u: 123.7 + 3.0 * W6(u), skin=(855, 870, 129, 132))]
LASH = np.array([26, 14, 12])
def eye_patch(kind):
    P = RAW[EY0:EY1, EX0:EX1].copy().astype(float); AL = np.zeros(P.shape[:2])
    def put(x, y, c):
        if EX0 <= x < EX1 and EY0 <= y < EY1: P[y - EY0, x - EX0] = c; AL[y - EY0, x - EX0] = 1
    for k, e in enumerate(EYES):
        sx0, sx1, sy0, sy1 = e['skin']; sk = RAW[sy0:sy1, sx0:sx1].reshape(-1, 3); sk = sk[sk.max(1) > 150]
        lid = np.median(sk, 0) * .86; n = e['xb'] - e['xa']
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
Image.fromarray(RAW[281:444, 209:392].astype(np.uint8)).save('assets/deck_e8.webp', quality=95)
Image.fromarray(RAW[756:938, 1281:1480].astype(np.uint8)).save('assets/deck_p8.webp', quality=95)
yy, xx = np.mgrid[0:H0, 0:W0]
def bpoly(pts): return poly(pts, W0, H0, 0, 0)
# molduras dos espaços (vermelhas e azuis), só dentro das duas fileiras
R_, G_, B_ = RAW[..., 0], RAW[..., 1], RAW[..., 2]
rows = bpoly([(405, 404), (1272, 404), (1286, 536), (396, 536)]) | bpoly([(318, 604), (1360, 604), (1376, 764), (300, 764)])
frame = rows & (((R_ > 110) & (R_ - G_ > 55) & (R_ - B_ > 40)) | ((B_ > 110) & (B_ - R_ > 35)) | ((RAW.max(2) > 150) & (RAW.max(2) - RAW.min(2) < 60)))
frame = nd.binary_dilation(frame, iterations=2) & rows
hole = frame.copy()
hole |= bpoly([(1540, 794), (1654, 794), (1654, 924), (1540, 924)])             # hexágono (fica atrás dos botões)
# baralho do oponente: janela (repete as linhas de cima), parapeito e painéis (repetem na horizontal), mesa (veio horizontal)
RAWF = RAW.astype(float)
def htile(y0, y1, x0, x1, s0, s1):
    n = s1 - s0
    for x in range(x0, x1):
        k = (x - x0) % (2 * n); RAWF[y0:y1, x] = RAW[y0:y1, s0 + (k if k < n else 2 * n - 1 - k)]
for y in range(280, 299): RAWF[y, 205:396] = RAW[y - 19, 205:396]
htile(299, 372, 205, 396, 396, 446)
rng = np.random.default_rng(3)
def wood(h, w, rows, amp=.06):
    # cor por linha (veio horizontal) + variação lenta ao longo do x
    n = rng.normal(0, 1, (h, w // 40 + 3)); n = np.array(Image.fromarray(n.astype(np.float32), 'F').resize((w, h), Image.BICUBIC))
    return rows[:, None, :] * (1 + amp * n[..., None])
top = np.median(RAW[372:424, 20:80].astype(float), 1); top = np.concatenate([top, np.repeat(top[-1:] * .92, 26, 0)], 0)
RAWF[372:450, 205:396] = wood(78, 191, top) * .8
for (ya, yb, xa, xb) in [(296, 302, 200, 400), (367, 377, 200, 400), (443, 456, 200, 400), (280, 452, 198, 214), (280, 452, 388, 404)]:
    blk = RAWF[ya:yb, xa:xb].copy(); RAWF[ya:yb, xa:xb] = nd.uniform_filter(blk, size=(7, 7, 1))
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
rows = np.median(RAW[806:H0, 336:448].astype(float), 1)
rows = nd.uniform_filter1d(rows, 3, axis=0)
out[806:H0, 448:1488] = wood(H0 - 806, 1040, rows, .05)
for i in range(24):
    u = (i + 1) / 25; out[806:H0, 448 + i] = out[806:H0, 447] * (1 - u) + out[806:H0, 448 + i] * u
for i in range(16):                          # emenda suave com o chão original à direita
    u = (i + 1) / 17; out[806:, 1488 + i] = out[806:, 1487] * (1 - u) + RAW[806:, 1488 + i] * u
# --- pessoa: fundo e cadeira completados (TELEA) no recorte
full = np.zeros((H0, W0), bool); full[Y0:Y1, X0:X1] = nd.binary_dilation(M, iterations=2)
o8 = np.clip(out, 0, 255).astype(np.uint8)[..., ::-1].copy()
o8 = cv2.inpaint(o8, full.astype(np.uint8) * 255, 9, cv2.INPAINT_TELEA)
out = o8[..., ::-1].astype(float)
board = np.clip(out, 0, 255).astype(np.uint8)
Image.fromarray(board).save('assets/board8_adm.webp', quality=93, method=6)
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
atlas.save('assets/adm_rig.webp', lossless=True, quality=100, method=6)
J = {'roi': [X0, Y0, W, H], 'rects': rects, 'eyes': [EX0, EY0], 'tbl': TBL, 'emote': [928, 34], 'fan': [851, 250], 'rise': 60, 'breath': 205, 'pivot': [845, TBL]}
json.dump(J, open('assets/adm_rig.json', 'w'))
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
