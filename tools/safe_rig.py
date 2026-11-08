# Mesa do Setor Safe (arte raw/board9_safe.png e a versão 2× raw/board9_safe_2x.png) e o cientista animado.
# Mesmo processo do tools/adm_rig.py, mas a saída é em ALTA RESOLUÇÃO (2×): as contas (máscaras, limpeza da mesa) são feitas
# na arte normal e os pixels vêm da arte 2× (Real-ESRGAN), então o boneco e a mesa ficam nítidos em telas grandes.
# Saída: assets/board9_safe.webp (2×), assets/safe_rig.webp (2×), assets/safe_rig.json (k=2), assets/deck_e9.webp, assets/deck_p9.webp
import numpy as np, json, sys
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import cv2

RAW = np.array(Image.open('raw/board9_safe.png').convert('RGB')).astype(int)
RAW2 = np.array(Image.open('raw/board9_safe_2x.png').convert('RGB'))[:1882, :3342].astype(int); K = 2
H0, W0 = RAW.shape[:2]
X0, Y0, X1, Y1 = 600, 30, 1090, 386          # recorte do cientista + cadeira
TBL = 381                                   # borda da mesa
r = RAW[Y0:Y1, X0:X1]; H, W = r.shape[:2]
L = r.max(2)
DBG = '--dbg' in sys.argv

def poly(pts, w=W, h=H, ox=X0, oy=Y0):
    im = Image.new('L', (w, h), 0); ImageDraw.Draw(im).polygon([(x - ox, y - oy) for x, y in pts], fill=1)
    return np.array(im).astype(bool)

# ---------- pessoa: contorno à mão, ajustado ao traço preto do desenho ----------
OUT = [(812, 44), (850, 40), (885, 48), (905, 70), (912, 100), (908, 130), (902, 160), (893, 185), (888, 200), (925, 215), (980, 232), (1012, 250),
       (1030, 285), (1040, 340), (1048, 386), (650, 386), (656, 335), (668, 285), (690, 250), (735, 232), (778, 212), (782, 196), (772, 178),
       (764, 150), (760, 115), (765, 80), (785, 55)]
pm = poly(OUT)
core = nd.binary_erosion(pm, iterations=7); zone = nd.binary_dilation(pm, iterations=9)
black = L < 48; free = zone & ~black
lab, _ = nd.label(free); ids = np.unique(lab[core & free]); ids = ids[ids > 0]
M = np.isin(lab, ids) | core
for _ in range(3): M |= nd.binary_dilation(M) & black & zone
M = nd.binary_fill_holes(nd.binary_opening(M, iterations=1))
M[TBL - Y0:] = False                         # nada abaixo da borda da mesa é dele

# ---------- partes ----------
HN = M & poly([(755, 248), (790, 232), (840, 228), (890, 234), (935, 248), (938, 300), (928, 312), (922, 352), (900, 368), (860, 362), (840, 368),
               (800, 362), (772, 366), (764, 315), (752, 300)])
HD = M & ~HN & poly([(755, 30), (920, 30), (914, 170), (896, 196), (872, 212), (838, 220), (800, 212), (782, 198), (766, 172)])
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
EX0, EY0, EX1, EY1 = 796, 138, 874, 158
W6 = lambda u: np.sin(np.pi * u) ** .6
WW = lambda u: np.sin(np.pi * u) ** .7      # olho amendoado: pálpebras se encontram nos cantos
EYES = [dict(xa=803.5, xb=821, T=lambda u: 149.0 + 1.2 * u - 3.0 * WW(u), B=lambda u: 150.2 + 1.0 * u + 1.4 * WW(u), skin=(806, 820, 153, 156)),
        dict(xa=849.5, xb=868, T=lambda u: 150.2 - 1.2 * u - 3.0 * WW(u), B=lambda u: 151.2 - 1.0 * u + 1.4 * WW(u), skin=(850, 864, 153, 156))]
LASH = np.array([26, 14, 12])
def eye_patch(kind):
    # desenha em 2×: cada coluna de 0,5 px da arte normal
    P = RAW2[EY0 * K:EY1 * K, EX0 * K:EX1 * K].copy().astype(float); AL = np.zeros(P.shape[:2])
    def put(X, Y, c):
        if 0 <= X - EX0 * K < P.shape[1] and 0 <= Y - EY0 * K < P.shape[0]: P[Y - EY0 * K, X - EX0 * K] = c; AL[Y - EY0 * K, X - EX0 * K] = 1
    for e in EYES:
        sx0, sx1, sy0, sy1 = e['skin']; sk = RAW2[sy0 * K:sy1 * K, sx0 * K:sx1 * K].reshape(-1, 3); sk = sk[sk.max(1) > 120]
        lid = np.median(sk, 0) * .86; xa, xb = int(round(e['xa'] * K)), int(round(e['xb'] * K)); n = xb - xa
        for i, X in enumerate(range(xa, xb + 1)):
            u = i / max(1, n); w = np.sin(np.pi * u); t = int(round(e['T'](u) * K)); b = int(round(e['B'](u) * K)); h = b - t
            if kind in ('closed', 'happy'):
                for Y in range(t, b + 1): put(X, Y, lid * (1 - .07 * (Y - t) / max(1, h)))
                line = int(round(b - 1 - (3.4 * w if kind == 'happy' else -.6 * w)))
                for d in range(-1, 2): put(X, line + d, LASH)
                continue
            f = {'half': .55, 'narrow': .45, 'down': .4}[kind]; cut = t + int(round(h * f))
            for Y in range(t, cut): put(X, Y, lid * (1 - .08 * (Y - t) / max(1, cut - t)))
            put(X, cut, LASH); put(X, cut + 1, LASH * 1.3)
            if kind == 'down':
                for Y in range(b, cut + 2, -1):
                    if Y - 3 > cut + 1: put(X, Y, RAW2[Y - 3, X])
            if kind == 'narrow': put(X, b, lid * .95); put(X, b - 1, lid * .95)
    return np.dstack([np.clip(P, 0, 255), AL * 255]).astype(np.uint8)
EYEK = ['half', 'closed', 'down', 'happy', 'narrow']
eyes = [eye_patch(k) for k in EYEK]

# ---------- mesa limpa ----------
B = RAW.astype(np.uint8)[..., ::-1].copy()        # BGR para o OpenCV
# baralhos: recortes da arte (com o fundo em volta, como deck_e/deck_p da Pesquisa)
DE = (238, 318, 406, 480)                        # baralho do oponente nesta arte
Image.fromarray(RAW2[DE[1] * K:DE[3] * K, DE[0] * K:DE[2] * K].astype(np.uint8)).save('assets/deck_e9.webp', quality=94)
Image.fromarray(RAW2[756 * K:938 * K, 1281 * K:1480 * K].astype(np.uint8)).save('assets/deck_p9.webp', quality=94)
yy, xx = np.mgrid[0:H0, 0:W0]
def bpoly(pts): return poly(pts, W0, H0, 0, 0)
# molduras dos espaços (vermelhas e azuis), só dentro das duas fileiras
R_, G_, B_ = RAW[..., 0], RAW[..., 1], RAW[..., 2]
rows = bpoly([(405, 404), (1272, 404), (1286, 536), (396, 536)]) | bpoly([(318, 604), (1360, 604), (1376, 764), (300, 764)])
frame = rows & (((R_ > 110) & (R_ - G_ > 55) & (R_ - B_ > 40)) | ((B_ > 110) & (B_ - R_ > 35)) | ((RAW.max(2) > 150) & (RAW.max(2) - RAW.min(2) < 60)))
frame = nd.binary_dilation(frame, iterations=2) & rows
hole = frame.copy()
hole |= bpoly([(1540, 794), (1654, 794), (1654, 924), (1540, 924)])             # hexágono (fica atrás dos botões)
RAWF = RAW.astype(float)
rng = np.random.default_rng(3)
def wood(h, w, rows, amp=.06):
    n = rng.normal(0, 1, (h, w // 40 + 3)); n = np.array(Image.fromarray(n.astype(np.float32), 'F').resize((w, h), Image.BICUBIC))
    return rows[:, None, :] * (1 + amp * n[..., None])
hole |= bpoly([(DE[0], DE[1]), (DE[2], DE[1]), (DE[2], DE[3]), (DE[0], DE[3])])
B = np.clip(RAWF, 0, 255).astype(np.uint8)[..., ::-1].copy()
B = cv2.inpaint(B, hole.astype(np.uint8) * 255, 3, cv2.INPAINT_TELEA)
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
board1 = np.clip(out, 0, 255).astype(np.uint8)
# 2×: onde a mesa não mudou, pixels da arte 2×; onde foi limpa, a limpeza ampliada
chg = np.abs(board1.astype(int) - RAW).max(2) > 2; chg = nd.binary_dilation(chg, iterations=1)
up = np.array(Image.fromarray(board1).resize((W0 * K, H0 * K), Image.LANCZOS)).astype(float)
c2 = np.array(Image.fromarray(chg.astype(np.uint8) * 255).resize((W0 * K, H0 * K), Image.BILINEAR)).astype(float)[..., None] / 255
board = np.clip(RAW2 * (1 - c2) + up * c2, 0, 255).astype(np.uint8)
Image.fromarray(board).save('assets/board9_safe.webp', quality=92, method=6)
base = board[Y0 * K:Y1 * K, X0 * K:X1 * K]
# camadas em 2× (máscaras da arte normal ampliadas, pixels da arte 2×)
r2 = RAW2[Y0 * K:Y1 * K, X0 * K:X1 * K]
def up2(m): return np.array(Image.fromarray(m.astype(np.uint8) * 255).resize((W * K, H * K), Image.NEAREST)) > 0
def layer2(mask, into, ext):
    m = up2(mask); _, (iy, ix) = nd.distance_transform_edt(~m, return_indices=True); rgb = r2[iy, ix]
    a_ = m | (up2(into) & nd.binary_dilation(m, iterations=ext * K)); return np.dstack([rgb, a_ * 255]).astype(np.uint8)
body = layer2(BODY, HD | HN, 12); head = layer2(HD, HN | BODY, 10); hands = np.dstack([r2, up2(HN) * 255]).astype(np.uint8)
# ---------- atlas (o verso da carta vem do atlas da pesquisadora) ----------
pj = json.load(open('assets/pes_rig.json')); pa = Image.open('assets/pes_rig.webp')
bx, by, bw, bh = pj['rects']['back']; pk = pj.get('k', 1); back = np.array(pa.crop((bx, by, bx + bw, by + bh)).resize((bw // pk * K, bh // pk * K), Image.LANCZOS))
tiles = [('base', np.dstack([base, np.full(base.shape[:2], 255)]).astype(np.uint8)), ('body', body), ('head', head), ('hands', hands)] + \
        [('eye_' + k, e) for k, e in zip(EYEK, eyes)] + [('back', back)]
AW = W * K * 2; x = y = rowh = 0; rects = {}; pos = []
for n, t in tiles:
    h, w = t.shape[:2]
    if x + w > AW: x = 0; y += rowh; rowh = 0
    pos.append((n, x, y)); rects[n] = [x, y, w, h]; x += w; rowh = max(rowh, h)
atlas = Image.new('RGBA', (AW, y + rowh), (0, 0, 0, 0))
for (n, px, py), (_, t) in zip(pos, tiles): atlas.paste(Image.fromarray(t), (px, py))
atlas.save('assets/safe_rig.webp', quality=96, method=6)
J = {'roi': [X0, Y0, W, H], 'k': K, 'rects': rects, 'eyes': [EX0, EY0], 'tbl': TBL, 'emote': [930, 50], 'fan': [845, 270], 'rise': 60, 'breath': 210, 'pivot': [845, TBL]}
json.dump(J, open('assets/safe_rig.json', 'w'))
print('atlas', atlas.size)
if DBG:
    D = sys.argv[-1]
    v = r.copy(); col = np.zeros_like(v); col[BODY] = (0, 0, 255); col[HD] = (255, 0, 0); col[HN] = (0, 255, 0)
    v = (v * .55 + col * .45).astype(np.uint8); v[~M] = (v[~M] * .3).astype(np.uint8)
    Image.fromarray(v).resize((W * 2, H * 2), Image.NEAREST).save(D + '/masks.png')
    Image.fromarray(board1).save(D + '/board.png')
    big = Image.new('RGBA', ((EX1 - EX0) * 6 * 3, (EY1 - EY0) * 6 * 2), (40, 40, 40, 255))
    for i, e in enumerate([None] + eyes):
        im = Image.fromarray(RAW2[EY0 * K:EY1 * K, EX0 * K:EX1 * K].astype(np.uint8)).convert('RGBA')
        if e is not None: im.alpha_composite(Image.fromarray(e))
        big.paste(im.resize(((EX1 - EX0) * 6, (EY1 - EY0) * 6), Image.NEAREST), ((i % 3) * (EX1 - EX0) * 6, (i // 3) * (EY1 - EY0) * 6))
    big.save(D + '/eyes.png')
