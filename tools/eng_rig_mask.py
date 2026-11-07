# Máscara do engenheiro na cena de conversa (assets/eng_dialog.webp reduzida a 0.2848): contorno traçado à mão
# e ajustado ao traço preto do desenho. Usada pelo boneco (eng_rig.py) e pela mesa (eng_board.py).
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
K = 0.2848
X0, Y0, X1, Y1 = 230, 69, 720, 450
OUTLINE = [(412, 95), (430, 78), (460, 68), (500, 72), (530, 86), (541, 112), (539, 150), (534, 185), (526, 200), (570, 218), (605, 234), (640, 258),
           (676, 300), (694, 350), (697, 400), (694, 450), (258, 450), (255, 350), (264, 300), (298, 250), (335, 224), (380, 206), (402, 194), (414, 182),
           (415, 160), (418, 135), (420, 112), (418, 98)]
def small():
    im = Image.open('assets/eng_dialog.webp').convert('RGB')
    return np.array(im.resize((round(im.width * K), round(im.height * K)), Image.LANCZOS)).astype(int)
def person_mask(a=None):
    a = small() if a is None else a
    r = a[Y0:Y1, X0:X1]; H, W = r.shape[:2]; L = r.max(2)
    im = Image.new('L', (W, H), 0); ImageDraw.Draw(im).polygon([(x - X0, y - Y0) for x, y in OUTLINE], fill=1); pm = np.array(im).astype(bool)
    core = nd.binary_erosion(pm, iterations=7); zone = nd.binary_dilation(pm, iterations=9)
    black = L < 48; free = zone & ~black
    lab, _ = nd.label(free); ids = np.unique(lab[core & free]); ids = ids[ids > 0]
    m = np.isin(lab, ids) | core
    for _ in range(3): m |= nd.binary_dilation(m) & black & zone
    return nd.binary_fill_holes(nd.binary_opening(m, iterations=1)), (X0, Y0)
