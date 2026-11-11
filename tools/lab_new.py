# Sala da Pesquisa nova (raw/lab_room_new.webp, 1448×1086) + pesquisadora e planta como camadas para animar por código.
#  - tira o agente pintado na frente da mesa (o jogo desenha o agente de verdade)
#  - tira a pesquisadora (cabeça, corpo e mãos) e as folhas da planta da arte, completando a cadeira, o chão e a parede
#  - amplia em 2× (Real-ESRGAN) e recorta as camadas dela (cabeça, corpo) e das folhas, em 2×, num atlas RGBA
# Saída: assets/lab_base.webp (2896×2172), assets/lab_res.webp, assets/lab_res.json
# Uso: ESR_MODELS=<pasta dos modelos> python3 tools/lab_new.py
import numpy as np, json, sys, os
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import cv2
sys.path.insert(0, 'tools')
from upscale import upscale

N = np.array(Image.open('raw/lab_room_new.webp').convert('RGB')).astype(np.uint8)
if not os.path.exists('raw/lab_base_old.webp'): Image.open('assets/lab_base.webp').save('raw/lab_base_old.webp', quality=95)
O = np.array(Image.open('raw/lab_base_old.webp').convert('RGB').resize((1448, 1086), Image.LANCZOS)).astype(np.uint8)
H, W = N.shape[:2]

# ---------- agente pintado: o fundo antigo (sem ele) cobre o lugar ----------
box = np.zeros((H, W), bool); box[550:703, 668:778] = True
ag = nd.binary_dilation((np.abs(N.astype(int) - O.astype(int)).max(2) > 30) & box, iterations=5) & box
N[ag] = O[ag]

# ---------- máscara da pesquisadora (polígono à mão, ajustado ao desenho) ----------
def poly_mask(pts):
    im = Image.new('L', (W, H), 0); ImageDraw.Draw(im).polygon(pts, fill=1); return np.array(im).astype(bool)
PM = poly_mask([(716, 397), (730, 397), (742, 401), (750, 409), (755, 419), (757, 431), (756, 443), (759, 452), (759, 463), (756, 470), (754, 481), (755, 493), (753, 501),
                (738, 502), (706, 502), (696, 501), (695, 492), (697, 480), (698, 470), (694, 462), (692, 452), (693, 443), (694, 435), (698, 423), (704, 411), (710, 403)])
M = nd.binary_dilation(PM, iterations=2)

# ---------- base sem ela: chão acima da cadeira (inpaint), cadeira marrom, tampo da mesa ----------
base = N.copy()
chair = np.median(np.concatenate([N[456:490, 688:696].reshape(-1, 3), N[456:490, 755:762].reshape(-1, 3)]), 0)
top = M.copy(); top[448:] = False
b8 = cv2.inpaint(base[..., ::-1].copy(), top.astype(np.uint8) * 255, 4, cv2.INPAINT_TELEA)[..., ::-1]
base[top] = b8[top]
mid = M.copy(); mid[:448] = False; mid[496:] = False
base[mid] = chair.astype(np.uint8)
base[446:449, 696:756] = (22, 14, 16)                       # aro preto do alto do encosto
for y in range(496, 504): base[y, M[y]] = N[y, 766]          # borda do tampo
Image.fromarray(base).save('raw/lab_base_clean1x.png')

# ---------- folhas da planta ----------
PX0, PY0, PX1, PY1 = 54, 200, 136, 305
sub = N[PY0:PY1, PX0:PX1].astype(int)
leaf = (sub[..., 1] > sub[..., 2] + 16) & (sub[..., 1] >= sub[..., 0] - 14) & (sub[..., 1] > 45)
leaf = nd.binary_closing(leaf, iterations=3)
dark = sub.max(2) < 85
leaf = nd.binary_dilation((nd.binary_dilation(leaf, iterations=5) & dark) | leaf, iterations=2)
lab2, n2 = nd.label(leaf); leaf = np.isin(lab2, [i + 1 for i, z in enumerate(nd.sum(leaf, lab2, range(1, n2 + 1))) if z > 150])
LM = np.zeros((H, W), bool); LM[PY0:PY1, PX0:PX1] = leaf
b8 = cv2.inpaint(base[..., ::-1].copy(), LM.astype(np.uint8) * 255, 5, cv2.INPAINT_TELEA)[..., ::-1]
base[LM] = b8[LM]

# ---------- 2× (Real-ESRGAN) ----------
Image.fromarray(N).save('raw/lab_full1x.png')
upscale('raw/lab_full1x.png', 'raw/lab_full2x.png', 2)
U = np.array(Image.open('raw/lab_full2x.png').convert('RGB'))
base2 = np.array(Image.fromarray(base).resize((W * 2, H * 2), Image.LANCZOS))
chg = nd.binary_dilation(M | LM, iterations=2)
soft = nd.gaussian_filter(np.array(Image.fromarray(chg.astype(np.uint8) * 255).resize((W * 2, H * 2), Image.NEAREST)).astype(float) / 255, 1.2)[..., None]
out = np.clip(U * (1 - soft) + base2 * soft, 0, 255).astype(np.uint8)
Image.fromarray(out).save('assets/lab_base.webp', quality=92, method=6)

# ---------- camadas em 2× ----------
def up(m, s=1.0):
    a = np.array(Image.fromarray(m.astype(np.uint8) * 255).resize((W * 2, H * 2), Image.BILINEAR)).astype(float)
    return np.clip(nd.gaussian_filter(a, s) * 1.15, 0, 255).astype(np.uint8)
skin = (N[..., 0].astype(int) > 185) & (N[..., 1] > 105) & (N[..., 1] < 195) & (N[..., 2] > 70) & (N[..., 2] < 165) & (N[..., 0].astype(int) - N[..., 1] > 32)
hands = nd.binary_dilation(skin & M & (np.arange(H)[:, None] >= 491), iterations=2) & (np.arange(H)[:, None] >= 490)
# tira da borda da máscara o que é só fundo (chão cinza ou encosto), para o recorte não levar pedaços do cenário
tile = np.median(N[404:440, 764:790].reshape(-1, 3), 0); band = M & ~nd.binary_erosion(PM, iterations=3)
dt = np.linalg.norm(N.astype(float) - tile, axis=2) < 50; dc = np.linalg.norm(N.astype(float) - chair, axis=2) < 30
M = M & ~((dt & (np.arange(H)[:, None] < 448)) | (band & (dt | dc))); lab_, n_ = nd.label(M); M = nd.binary_fill_holes(lab_ == (np.argmax(nd.sum(M, lab_, range(1, n_ + 1))) + 1))
HEADM = M & (np.arange(H)[:, None] < 474)
BODYM = M & (np.arange(H)[:, None] >= 466) & ~hands
def layer(mask, x0, y0, x1, y1):
    a = up(mask)[y0 * 2:y1 * 2, x0 * 2:x1 * 2]; rgb = U[y0 * 2:y1 * 2, x0 * 2:x1 * 2]
    return np.dstack([rgb, a])
hd = layer(HEADM, 686, 394, 766, 476); bd = layer(BODYM, 686, 464, 766, 504); lf = layer(LM, PX0, PY0, PX1, PY1)
tiles = [('head', hd, 686, 394), ('body', bd, 686, 464), ('leaf', lf, PX0, PY0)]
AW = max(t[1].shape[1] for t in tiles); AH = sum(t[1].shape[0] for t in tiles)
atlas = Image.new('RGBA', (AW, AH), (0, 0, 0, 0)); y = 0; R = {}
for n, t, ox, oy in tiles:
    atlas.paste(Image.fromarray(t), (0, y)); R[n] = {'x': 0, 'y': y, 'w': t.shape[1], 'h': t.shape[0], 'ox': ox, 'oy': oy}; y += t.shape[0]
atlas.save('assets/lab_res.webp', lossless=True, quality=100, method=6)
sk = np.median(N[436:444, 721:733].reshape(-1, 3), 0).astype(int).tolist()
json.dump({'k': 2, 'rects': R, 'skin': sk, 'lens': [[710, 450, 725, 458], [729, 449, 741, 458]], 'neck': [724, 470], 'hand': [[704, 497], [742, 497]], 'win': [680, 392, 770, 508]}, open('assets/lab_res.json', 'w'))
print('ok', R, sk)
