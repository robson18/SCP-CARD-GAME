# Mesa teste da Pesquisa (estilo Hearthstone): raw/board10_pes.png (1448×1086, 4:3).
# Tira as cartas pintadas na mesa e na mão, os números de PV e as barras de PC (o jogo desenha tudo por cima),
# amplia em 2× (Real-ESRGAN) e encaixa no palco 16:9 do jogo, completando as laterais com a própria arte escurecida.
# Saída: assets/board10_pes.webp (3344×1882)
import numpy as np, sys, os
from PIL import Image, ImageFilter
from scipy import ndimage as nd
import cv2
sys.path.insert(0, 'tools')
RAW = np.array(Image.open('raw/board10_pes.png').convert('RGB')).astype(float)
H, W = RAW.shape[:2]
out = RAW.copy()

def ncfill(region, valid, sigma):
    """preenche 'region' com a média ponderada (convolução normalizada) dos pixels 'valid' em volta"""
    m = valid.astype(float); fill = np.zeros_like(out); done = np.zeros((H, W), bool)
    for sg in (sigma, sigma * 2.5, sigma * 6, sigma * 15):   # escala maior onde não há pixel válido por perto
        num = np.dstack([nd.gaussian_filter(out[..., c] * m, sg) for c in range(3)]); den = nd.gaussian_filter(m, sg)
        ok = (den > .02) & ~done; fill[ok] = (num[ok] / den[ok][:, None]); done |= ok
    out[region] = fill[region]
# couro da mesa: cor parecida com a do couro vazio
pat = RAW[280:440, 990:1200]; med = np.median(pat.reshape(-1, 3), 0)
leather = np.linalg.norm(RAW - med, axis=2) < 38
cards = np.zeros((H, W), bool); cards[241:462, 516:940] = True; cards[484:706, 290:1170] = True
ncfill(cards, leather & ~cards, 22)
# textura do couro (detalhe fino de um pedaço vazio), repetida por cima
rng = np.random.default_rng(5); g = rng.normal(0, 1, (H, W)); g = (g - nd.gaussian_filter(g, 1.2)) * 3.2 + nd.gaussian_filter(rng.normal(0, 1, (H, W)), 6) * 9
ys, xs = np.where(cards); out[ys, xs] += g[ys, xs, None]   # grão do couro (sem repetir marcas)
# cartas da mão: tom escuro da borda da mesa (sem o brilho verde)
hand = np.zeros((H, W), bool); hand[870:H, 378:1074] = True
glow = (RAW[..., 1] > RAW[..., 0] + 25)
ncfill(hand, ~hand & ~glow & (np.arange(H)[:, None] > 820), 30)
# barras de PC: o jogo desenha uma barra opaca por cima; aqui só suaviza
bars = np.zeros((H, W), bool); bars[160:200, 912:1150] = True; bars[788:832, 916:1188] = True
ncfill(bars, ~bars, 6)
clean = np.clip(out, 0, 255).astype(np.uint8)
Image.fromarray(clean).save('raw/board10_clean.png')

# 2× com Real-ESRGAN (se os modelos estiverem disponíveis; senão, ampliação comum)
try:
    from upscale import upscale
    upscale('raw/board10_clean.png', 'raw/board10_clean_2x.png', 2)
    big = Image.open('raw/board10_clean_2x.png').convert('RGB')
except Exception as e:
    print('sem Real-ESRGAN:', e); big = Image.fromarray(clean).resize((W * 2, H * 2), Image.LANCZOS)

# palco 16:9 (3344×1882 = 2× de 1672×941): arte na altura toda, centralizada; laterais = bordas espelhadas, escurecidas e desfocadas
SW, SH = 3344, 1882
k = SH / big.height; aw = round(big.width * k)
art = big.resize((aw, SH), Image.LANCZOS)
x0 = (SW - aw) // 2
stage = Image.new('RGB', (SW, SH))
side = x0 + 40
L = art.crop((0, 0, side, SH)).transpose(Image.FLIP_LEFT_RIGHT); R = art.crop((aw - side, 0, aw, SH)).transpose(Image.FLIP_LEFT_RIGHT)
for im, px in [(L, x0 - side), (R, x0 + aw)]:
    im = im.filter(ImageFilter.GaussianBlur(10)); a = np.array(im).astype(float) * .45
    stage.paste(Image.fromarray(a.astype(np.uint8)), (px, 0))
stage.paste(art, (x0, 0))
# emenda suave entre a arte e as laterais
s = np.array(stage).astype(float)
for i in range(24):
    u = i / 24
    for xa, xb in [(x0 + i, x0 - 1 - i), (x0 + aw - 1 - i, x0 + aw + i)]:
        if 0 <= xb < SW: s[:, xa] = s[:, xa] * (.55 + .45 * u) + s[:, xa] * 0
Image.fromarray(np.clip(s, 0, 255).astype(np.uint8)).save('assets/board10_pes.webp', quality=90, method=6)
print('arte em x', x0 / 2, 'largura', aw / 2, 'escala', k / 2)
