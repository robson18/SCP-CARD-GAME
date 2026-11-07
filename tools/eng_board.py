# Mesa nova da Engenharia: parte da mesa da Pesquisa (raw/board6_lab_empty.png) e troca o que é de laboratório
# por coisas da Engenharia: a parede vem da cena de conversa do engenheiro (placa SETOR DE ENGENHARIA, robô na janela),
# os objetos (manual, capacete, caixa de ferramentas, carretel, chave de fenda, planta azul, engrenagens) vêm da mesa
# antiga (assets/board5_eng.webp). O engenheiro em si é desenhado por cima pelo boneco animado (tools/eng_rig.py).
# Saída: assets/board7_eng.webp
import numpy as np, sys
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import cv2

PES = np.array(Image.open('raw/board6_lab_empty.png').convert('RGB')).astype(float)
DLG = Image.open('assets/eng_dialog.webp').convert('RGB')                       # 3344 x 1882
B5 = np.array(Image.open('assets/board5_eng.webp').convert('RGB').resize((1672, 941), Image.LANCZOS)).astype(int)
H, W = PES.shape[:2]
out = PES.copy()

def poly(pts, w=W, h=H, off=(0, 0)):
    im = Image.new('L', (w, h), 0); ImageDraw.Draw(im).polygon([(x - off[0], y - off[1]) for x, y in pts], fill=1)
    return np.array(im).astype(bool)

# ---------- parede: cena do engenheiro, escala 0.355, com o rosto dele alinhado ao centro da mesa ----------
WK, WOX = 0.355, 240
wall = np.array(DLG.resize((round(3344 * WK), round(1882 * WK)), Image.LANCZOS)).astype(float)
wh, ww = wall.shape[:2]
# buraco onde ele estava (máscara do boneco, da escala 0.2848 para a da parede)
sys.path.insert(0, 'tools'); from eng_rig_mask import person_mask   # mesma máscara usada pelo boneco
K = 0.2848
pm, (mx0, my0) = person_mask()
big = np.zeros((round(1882 * K), round(3344 * K)), bool); big[my0:my0 + pm.shape[0], mx0:mx0 + pm.shape[1]] = pm
hole = np.array(Image.fromarray(big.astype(np.uint8) * 255).resize((ww, wh), Image.NEAREST)) > 0
hole = nd.binary_dilation(hole, iterations=4)
# completa o buraco puxando a parede de cima para baixo (painéis verticais) e a ponta da placa espelhada
for x in range(ww):
    col = np.where(hole[:, x])[0]
    if not len(col): continue
    y0 = col.min(); src = max(0, y0 - 6)
    wall[col, x] = wall[src, x] * 0.92
WALL_Y1 = 236                                                         # topo do gaveteiro da mesa da Pesquisa
WX0, WX1 = 335, 1205
for y in range(0, WALL_Y1):
    for x0, x1 in [(WX0, WX1)]:
        sx0, sx1 = x0 - WOX, x1 - WOX
        out[y, x0:x1] = wall[y, sx0:sx1]
out[0:WALL_Y1, 1196:1212] = PES[0:WALL_Y1, 1222:1238]
# emenda suave na borda de baixo (o gaveteiro faz sombra na parede)
for i in range(6): out[WALL_Y1 - 1 - i, WX0:WX1] *= 0.80 + i * 0.033

# ---------- gaveteiro e mesa com cara de oficina: menos vermelho, mais aço ----------
def steel(region, amt):
    a = out[region]; g = a.mean(1, keepdims=True); tgt = g * np.array([0.92, 0.96, 1.06])
    out[region] = a * (1 - amt) + tgt * amt
cab = poly([(335, 236), (1150, 236), (1150, 381), (335, 381)])
steel(cab, .55)
MAT = poly([(372, 372), (1306, 372), (1440, 800), (190, 812)])
KEEP = poly([(0, 0), (340, 0), (340, 125), (0, 125)]) | poly([(0, 808), (345, 808), (345, 941), (0, 941)]) | \
       poly([(56, 280), (210, 280), (210, 418), (56, 418)]) | poly([(1200, 0), (1671, 0), (1671, 300), (1440, 300), (1460, 440), (1330, 440), (1280, 280), (1200, 250)])
yy, xx = np.mgrid[0:H, 0:W]
table = (yy >= 372) & ~MAT & ~KEEP
lit = np.clip(1 - np.hypot(xx - 1320, (yy - 380) * 1.3) / 420, 0, 1)   # luz da luminária
a = out[table]; g = a.mean(1, keepdims=True); tgt = g * np.array([0.95, 0.97, 1.04]); amt = (.5 - .3 * lit[table])[:, None]
out[table] = a * (1 - amt) + tgt * amt

# ---------- tira os objetos de laboratório ----------
LAB = [poly([(1446, 296), (1600, 296), (1600, 430), (1446, 430)]),                    # tubos de ensaio
       poly([(1374, 436), (1524, 436), (1524, 530), (1374, 530)]),                    # placa de Petri
       poly([(1516, 326), (1671, 326), (1671, 600), (1516, 600)]),                    # microscópio
       poly([(1398, 566), (1671, 566), (1671, 775), (1398, 775)]),                    # prancheta
       poly([(0, 420), (210, 420), (286, 460), (286, 516), (250, 520), (250, 752), (0, 752)])]                # pasta SCP e papéis
gone = np.any(LAB, 0)
o8 = np.clip(out, 0, 255).astype(np.uint8)[..., ::-1].copy()
o8 = cv2.inpaint(o8, gone.astype(np.uint8) * 255, 7, cv2.INPAINT_TELEA)
out = o8[..., ::-1].astype(float)

# ---------- objetos da mesa antiga ----------
def cut(name, pts, pad=8):
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    x0, y0, x1, y1 = max(0, min(xs) - pad), max(0, min(ys) - pad), min(W, max(xs) + pad), min(H, max(ys) + pad)
    r = B5[y0:y1, x0:x1]; L = r.max(2)
    pm = poly(pts, x1 - x0, y1 - y0, (x0, y0))
    core = nd.binary_erosion(pm, iterations=4); zone = nd.binary_dilation(pm, iterations=5)
    black = L < 40; free = zone & ~black
    lab, _ = nd.label(free); ids = np.unique(lab[core & free]); ids = ids[ids > 0]
    m = np.isin(lab, ids) | core
    for _ in range(2): m |= nd.binary_dilation(m) & black & zone
    m = nd.binary_fill_holes(nd.binary_opening(m, iterations=1))
    return np.dstack([r, m * 255]).astype(np.uint8)

def auto(box):
    x0, y0, x1, y1 = box; r = B5[y0:y1, x0:x1]; L = r.max(2); s = L - r.min(2)
    bgl = (L < 105) & (s < 60) & (L >= 36)
    seed = np.zeros(L.shape, bool); seed[0, :] = seed[-1, :] = seed[:, 0] = seed[:, -1] = True
    lab, _ = nd.label(bgl); ids = np.unique(lab[seed & bgl]); ids = ids[ids > 0]; bg = np.isin(lab, ids)
    obj = nd.binary_opening(~bg & ~(L < 36), iterations=1)
    lab2, n2 = nd.label(obj); sz = nd.sum(obj, lab2, range(1, n2 + 1)); obj = nd.binary_fill_holes(lab2 == (np.argmax(sz) + 1))
    for _ in range(2): obj |= nd.binary_dilation(obj) & (L < 36)
    return np.dstack([r, nd.binary_fill_holes(obj) * 255]).astype(np.uint8)

P = {
 'toolbox': cut('toolbox', [(1435, 120), (1497, 110), (1563, 140), (1568, 187), (1562, 285), (1547, 287), (1445, 223), (1435, 197)]),
 'spool': cut('spool', [(1598, 203), (1620, 197), (1653, 197), (1669, 207), (1667, 230), (1663, 277), (1667, 290), (1653, 302), (1607, 300), (1588, 282), (1600, 263), (1602, 230)]),
 'screw': cut('screw', [(1445, 278), (1477, 278), (1507, 287), (1543, 298), (1550, 308), (1545, 320), (1533, 320), (1477, 300), (1447, 290)]),
 'blue': cut('blue', [(1467, 353), (1533, 345), (1560, 328), (1577, 328), (1607, 338), (1660, 333), (1671, 337), (1671, 450), (1520, 473), (1497, 477), (1488, 467)]),
 'hat': auto((20, 164, 198, 298)), 'gearL': auto((22, 592, 118, 672)), 'gear': auto((1564, 460, 1648, 528)), 'book': auto((4, 698, 228, 906)),
}
def shadow(a, k=6, op=.45):
    m = a[..., 3] > 0; sh = nd.binary_dilation(m, iterations=2)
    return nd.shift(sh.astype(float), (k, k * .6), order=0) * op
def paste(name, x, y, s=1.0, rot=0):
    im = Image.fromarray(P[name])
    if s != 1: im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    if rot: im = im.rotate(rot, Image.BICUBIC, expand=True)
    a = np.array(im).astype(float); al = a[..., 3:] / 255
    sh = shadow(a)[..., None]
    if x < 0: a, al, sh = a[:, -x:], al[:, -x:], sh[:, -x:]; x = 0
    if y < 0: a, al, sh = a[-y:], al[-y:], sh[-y:]; y = 0
    h, w = a.shape[:2]; reg = out[y:y + h, x:x + w]; hh, ww2 = reg.shape[:2]
    reg[:] = reg * (1 - sh[:hh, :ww2])
    reg[:] = reg * (1 - al[:hh, :ww2]) + a[:hh, :ww2, :3] * al[:hh, :ww2]

paste('book', -10, 474, 1.32, -4)
paste('hat', 6, 392, 1.05, 6)
paste('gearL', 228, 462, 0.9)
paste('toolbox', 1470, 296, 1.42)
paste('spool', 1384, 388, 1.25)
paste('screw', 1372, 532, 1.2, 14)
paste('blue', 1384, 556, 1.42, -6)
paste('gear', 1306, 418, .75)

# ---------- cadeira dele (da cena reduzida, mesma escala do boneco), sem ele: o boneco é desenhado por cima ----------
from eng_rig_mask import small, X0 as MX0, Y0 as MY0
SM = small(); OX, OY = 361, -69
CH = [(308, 246), (310, 205), (325, 190), (380, 184), (470, 182), (560, 183), (615, 188), (632, 200), (634, 246)]
ch = np.zeros(SM.shape[:2], bool); im = Image.new('L', (SM.shape[1], SM.shape[0]), 0); ImageDraw.Draw(im).polygon(CH, fill=1); ch = np.array(im).astype(bool)
per = np.zeros(SM.shape[:2], bool); per[MY0:MY0 + pm.shape[0], MX0:MX0 + pm.shape[1]] = pm
ok = ch & ~nd.binary_dilation(per, iterations=2)
_, (iy, ix) = nd.distance_transform_edt(~ok, return_indices=True); fill = SM[iy, ix]
ys, xs = np.where(ch)
for y, x in zip(ys, xs):
    by, bx = y + OY, x + OX
    if 0 <= by < WALL_Y1 + 10 and 0 <= bx < W: out[by, bx] = fill[y, x]
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save('assets/board7_eng.webp', quality=92, method=6)
if '--png' in sys.argv: Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(sys.argv[-1])
print('ok')
