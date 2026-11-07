# Pesquisadora da mesa da Pesquisa: recorta a arte original (raw/board6_lab.png) em camadas nítidas
# (corpo, cabeça, mãos com o leque de cartas), gera os olhos (piscar, olhar para baixo, fechados de alegria,
# desconfiada), o verso da carta que voa até a mesa e o fundo sem ela (cadeira) para o tabuleiro.
# Saída: assets/pes_rig.webp (atlas sem perdas), assets/pes_rig.json e assets/board6_lab.webp (região da cadeira).
import numpy as np, json, sys
from PIL import Image, ImageDraw
from scipy import ndimage as nd

RAW = np.array(Image.open('raw/board6_lab.png').convert('RGB')).astype(int)
X0, Y0, X1, Y1 = 520, 0, 1160, 392          # recorte da pesquisadora + cadeira (coordenadas do tabuleiro)
TBL = 381                                   # linha da borda da mesa: abaixo dela nada é dela
r = RAW[Y0:Y1, X0:X1]; H, W = r.shape[:2]
R, G, B = r[..., 0], r[..., 1], r[..., 2]; L = r.max(2); S = L - r.min(2)
yy, xx = np.mgrid[0:H, 0:W]; BX, BY = xx + X0, yy + Y0
DBG = '--dbg' in sys.argv

def poly(pts):
    im = Image.new('L', (W, H), 0); ImageDraw.Draw(im).polygon([(x - X0, y - Y0) for x, y in pts], fill=1)
    return np.array(im).astype(bool)

def biggest(m, k=1):
    lab, n = nd.label(m)
    if n == 0: return m
    sz = nd.sum(m, lab, range(1, n + 1)); keep = np.argsort(sz)[::-1][:k] + 1
    return np.isin(lab, keep)

# ---------- pessoa ----------
# limite generoso (exclui a placa SITE-19, a janela e a mesa)
LIM = poly([(742, 0), (912, 0), (934, 30), (958, 80), (968, 140), (958, 200), (1000, 215), (1060, 250), (1092, 300), (1102, 381),
            (575, 381), (585, 300), (618, 250), (680, 215), (722, 200), (708, 140), (714, 80), (728, 30)])
bright = (L > 120) | ((R > 130) & (R - B > 60))
hair = (R > 80) & (R - B > 55) & (R > G + 35)                 # mechas escuras do cabelo (vermelho), não o couro marrom
rim = (B > 120) & (B > R + 15) & (BY < 140)                   # contorno azul claro das mechas, só na parte do cabelo
fg = (bright | hair | rim) & LIM & (BY < TBL)
fg = nd.binary_closing(fg, iterations=2); fg = nd.binary_fill_holes(fg); fg = biggest(fg)
# o contorno preto em volta faz parte dela
dark = L < 75
M = fg.copy()
for _ in range(3): M |= nd.binary_dilation(M) & dark & LIM & (BY < TBL)
M = nd.binary_fill_holes(nd.binary_opening(M, iterations=1)); M = biggest(M)
# emblema da manga direita (escuro, fica de fora da cor clara)
M |= ((BX - 996) ** 2 + (BY - 281) ** 2 < 24 ** 2) & LIM
M = nd.binary_fill_holes(M)

# ---------- partes ----------
# mãos + leque de cartas
HN = poly([(714, 250), (722, 243), (765, 226), (814, 214), (862, 216), (908, 228), (962, 252), (966, 262), (944, 318),
           (958, 340), (960, 381), (722, 381), (722, 340), (742, 322)]) & M
# cabeça: cabelo e rosto acima das cartas, com as pontas do cabelo nos ombros
reddish = (R > 90) & (R - B > 50) & (R > G + 30)
HD = M & ~HN & ((BY < 205) | (reddish & (BY < 240) & (BX > 700) & (BX < 975)) | ((BX > 770) & (BX < 905) & (BY < 228)))
HD = biggest(nd.binary_opening(HD, iterations=1)) | (M & ~HN & (BY < 190))
HD = nd.binary_fill_holes(HD) & ~HN
BODY = M & ~HN & ~HD

def nearest_fill(src_ok):
    """preenche fora de src_ok com o pixel válido mais próximo (mantém o traço nítido)"""
    _, (iy, ix) = nd.distance_transform_edt(~src_ok, return_indices=True)
    return r[iy, ix]

def layer(mask, ext_into, ext):
    rgb = nearest_fill(mask)
    a = mask | (ext_into & nd.binary_dilation(mask, iterations=ext))
    return np.dstack([rgb, a * 255]).astype(np.uint8)

body = layer(BODY, HD | HN, 12)
head = layer(HD, HN | BODY, 10)
hands = np.dstack([r, HN * 255]).astype(np.uint8)

# ---------- fundo sem ela (cadeira e janela) ----------
import cv2
bg = r.astype(np.uint8).copy()[..., ::-1]
hole = nd.binary_dilation(M, iterations=2).astype(np.uint8) * 255
base = cv2.inpaint(bg, hole, 9, cv2.INPAINT_TELEA)[..., ::-1]

# ---------- olhos ----------
# abertura de cada olho: branco + íris (+ pupila no meio), coluna a coluna
EYES = [(786, 830), (846, 892)]; EY0, EY1 = 146, 178
def cls_open(y, x):
    p = RAW[y, x]; l = p.max(); s = l - p.min()
    return (p[1] > p[0] + 15) or (l > 200 and s < 70)
eyeinfo = []
# abertura desenhada à mão (a íris escura encosta nos cílios, então a detecção automática falha)
for xa, xb in [(792, 822), (856, 888)]:
    u = np.linspace(-1, 1, xb - xa + 1)
    T = np.round(155.5 + 3.2 * u ** 2).astype(int); Bt = np.round(170.4 - 1.6 * u ** 4).astype(int)
    eyeinfo.append((xa, xb, T, Bt))
# cor da pálpebra: pele logo abaixo do olho
sk = RAW[173:178, 800:880].reshape(-1, 3); skm = (sk.max(1) > 170) & (sk[:, 1] > 100)
SKIN = np.median(sk[skm], 0); LID = SKIN * 0.86; LASH = np.array([28, 14, 16])

def eye_patch(kind):
    """devolve o recorte (EY0..EY1, x 780..900) da cabeça com os olhos no estado pedido"""
    P = RAW[EY0:EY1, 780:900].copy().astype(float); A = np.zeros(P.shape[:2])
    def put(x, y, c, a=1):
        P[y - EY0, x - 780] = c; A[y - EY0, x - 780] = max(A[y - EY0, x - 780], a)
    for k, (xa, xb, T, Bt) in enumerate(eyeinfo):
        n = xb - xa; outer = 0 if k == 0 else n
        f = {'half': .5, 'closed': 1.0, 'narrow': .42, 'down': .36, 'happy': 1.0}[kind]
        for i, x in enumerate(range(xa, xb + 1)):
            t, b = T[i], Bt[i]; h = b - t; u = i / max(1, n); w = np.sin(np.pi * u)
            if kind in ('closed', 'happy'): cut = b - 1 + (0 if kind == 'closed' else 0)
            else: cut = t + int(round(h * f))
            # pálpebra: pele com sombra perto da linha
            for y in range(t, cut):
                g = (y - (t - 1)) / max(1, cut - t + 1)
                put(x, y, LID * (1.0 - .10 * g))
            if kind == 'happy':
                line = int(round(b - 2 - (h - 3) * .55 * w))
                for y in range(line - 1, b + 1): put(x, y, LID * .97)
                for y in (line - 1, line): put(x, y, LASH)
                continue
            if kind == 'closed':
                line = int(round(b - 1 - 1.4 * (1 - w)))   # arco para baixo no meio
                for y in range(cut, b + 1): put(x, y, LID * .97)
                for y in (line - 1, line): put(x, y, LASH)
                if abs(i - outer) < 3: put(x, line - 2, LASH)   # ponta dos cílios no canto de fora
                continue
            for y in (cut - 1, cut): put(x, y, LASH)
            if kind == 'down':
                for y in range(b, cut, -1):
                    src = y - 2
                    if src > cut: put(x, y, RAW[src, x])
            if kind == 'narrow': put(x, b, LID * .95); put(x, b - 1, LID * .9)
    rgba = np.dstack([np.clip(P, 0, 255), A * 255]).astype(np.uint8)
    return rgba

EYEK = ['half', 'closed', 'down', 'happy', 'narrow']
eyes = [eye_patch(k) for k in EYEK]

# ---------- verso da carta (da carta da mão na arte original), no formato das cartas do jogo ----------
cb = RAW[767:941, 758:918].astype(np.uint8)   # 160 x 174, falta o pé
cw = cb.shape[1]; chh = int(round(cw * 1.318))
top = cb[:150]; foot = cb[:22][::-1]; mid = np.concatenate([cb[128:150]] * 4, 0)[:chh - 150 - 22]
back = np.concatenate([top, mid, foot], 0)[:chh]
# cantos arredondados transparentes
ba = np.full(back.shape[:2], 255, np.uint8); rad = 9
for (cy, cx) in [(rad, rad), (rad, cw - 1 - rad), (chh - 1 - rad, rad), (chh - 1 - rad, cw - 1 - rad)]:
    for y in range(chh):
        for x in range(cw):
            if ((y < rad and cy == rad) or (y > chh - 1 - rad and cy != rad)) and ((x < rad and cx == rad) or (x > cw - 1 - rad and cx != rad)):
                if (y - cy) ** 2 + (x - cx) ** 2 > rad * rad: ba[y, x] = 0
back = np.dstack([back, ba])

# ---------- atlas ----------
tiles = [('base', np.dstack([base, np.full(base.shape[:2], 255)]).astype(np.uint8)), ('body', body), ('head', head), ('hands', hands)] + [('eye_' + k, e) for k, e in zip(EYEK, eyes)] + [('back', back)]
AW = W * 2; x = y = rowh = 0; rects = {}
pos = []
for n, t in tiles:
    h, w = t.shape[:2]
    if x + w > AW: x = 0; y += rowh; rowh = 0
    pos.append((n, x, y)); rects[n] = [x, y, w, h]; x += w; rowh = max(rowh, h)
AH = y + rowh
atlas = Image.new('RGBA', (AW, AH), (0, 0, 0, 0))
for (n, px, py), (_, t) in zip(pos, tiles): atlas.paste(Image.fromarray(t), (px, py))
atlas.save('assets/pes_rig.webp', lossless=True, quality=100, method=6)
def bbox(m):
    ys, xs = np.where(m); return [int(xs.min() + X0), int(ys.min() + Y0), int(xs.max() + X0), int(ys.max() + Y0)]
J = {'roi': [X0, Y0, W, H], 'rects': rects, 'eyes': [780, EY0], 'tbl': TBL,
     'head': bbox(HD), 'fan': [838, 232], 'emote': [948, 36]}
json.dump(J, open('assets/pes_rig.json', 'w'))
# tabuleiro: volta a cadeira e a janela (sem ela) na região do recorte
bd = Image.open('raw/board6_lab_empty.png').convert('RGB'); bd.paste(Image.fromarray(base), (X0, Y0))
bd.save('assets/board6_lab.webp', quality=92, method=6)
print('atlas', AW, AH, 'json', J)
if DBG:
    import os; D = os.environ.get('DBG', '.')
    v = r.copy(); col = np.zeros_like(v)
    col[BODY] = (0, 0, 255); col[HD] = (255, 0, 0); col[HN] = (0, 255, 0)
    v = (v * .55 + col * .45).astype(np.uint8); v[~M] = (v[~M] * .3).astype(np.uint8)
    Image.fromarray(v).resize((W * 2, H * 2), Image.NEAREST).save(D + '/masks.png')
    Image.fromarray(base).resize((W * 2, H * 2), Image.NEAREST).save(D + '/base.png')
    big = Image.new('RGBA', (120 * 6 * 3, (EY1 - EY0) * 6 * 2), (40, 40, 40, 255))
    for i, e in enumerate(eyes):
        im = Image.fromarray(RAW[EY0:EY1, 780:900].astype(np.uint8)).convert('RGBA'); im.alpha_composite(Image.fromarray(e))
        big.paste(im.resize((720, (EY1 - EY0) * 6), Image.NEAREST), ((i % 3) * 720, (i // 3) * (EY1 - EY0) * 6))
    big.save(D + '/eyes.png')
    Image.fromarray(back).resize((cw * 2, chh * 2), Image.NEAREST).save(D + '/back.png')
