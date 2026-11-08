# Setor Safe: prepara a sala (raw/safe_room*.png), a conversa (raw/safe_dialog*.png) e as expressões (raw/safe_expr*.png).
# Usa as versões 2× (Real-ESRGAN, tools/upscale.py) para tudo ficar nítido.
#  - sala: tira o agente pintado na frente da mesa (o jogo desenha o agente de verdade) -> assets/safe_room.webp (3344×1882)
#  - pessoas e SCPs para animar por cima da sala e da mesa de duelo: recortes com borda suave -> assets/sa_*.png, assets/sb_*.png
#  - conversa: recorta 16:9 -> assets/safe_dialog.webp; expressões em quadros 220×330 (8×2), em 2× -> assets/safe_expr.webp
import numpy as np, json
from PIL import Image, ImageFilter
K = 2
R2 = np.array(Image.open('raw/safe_room_2x.png').convert('RGB')).astype(float)

# ---------- agente pintado na frente da mesa (x 793–840, y 485–603 na arte normal) ----------
def S(v): return int(round(v * K))
X0, X1 = S(788), S(854)
# tampo da mesa (faixa horizontal): repete o tampo da esquerda
R2[S(482):S(500), X0:X1] = R2[S(482):S(500), X0 - S(60):X1 - S(60)]
# vão entre as gavetas (painel escuro liso): cor de cada linha tirada dos lados do vão
for y in range(S(500), S(561)):
    side = np.concatenate([R2[y, S(756):S(788)], R2[y, S(846):S(874)]])
    R2[y, X0:X1] = np.median(side, 0)
# chão (ladrilhos e faixa tracejada): procura o deslocamento que melhor continua o chão dos dois lados
ya, yb = S(561), S(620); best = None
for sh in list(range(-S(160), -S(70))) + list(range(S(70), S(160))):
    e = np.abs(R2[ya:yb, X0 - 6 + sh:X0 + sh] - R2[ya:yb, X0 - 6:X0]).mean() + np.abs(R2[ya:yb, X1 + sh:X1 + 6 + sh] - R2[ya:yb, X1:X1 + 6]).mean()
    if best is None or e < best[0]: best = (e, sh)
R2[ya:yb, X0:X1] = R2[ya:yb, X0 + best[1]:X1 + best[1]]
for y in range(S(482), S(561)):                     # tampo e vão: emenda suave nas bordas
    for i in range(4): u = (i + 1) / 5; R2[y, X0 + i] = R2[y, X0 - 1] * (1 - u) + R2[y, X0 + i] * u
room = np.clip(R2, 0, 255).astype(np.uint8)
Image.fromarray(room).save('assets/safe_room.webp', quality=90, method=6)

# ---------- recortes animados (elipses com borda suave) ----------
def cut(img, cx, cy, rx, ry, name, feather=4):
    x0, y0, x1, y1 = S(cx - rx), S(cy - ry), S(cx + rx), S(cy + ry)
    sub = img[y0:y1, x0:x1].astype(np.uint8); h, w = sub.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]; d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    a = np.clip((1 - d) * (w / 2) / (feather * K), 0, 1)
    Image.fromarray(np.dstack([sub, (a * 255).astype(np.uint8)])).save('assets/' + name + '.png', optimize=True)
    return {'l': cx - rx, 't': cy - ry, 'w': 2 * rx, 'h': 2 * ry}
A = {}
ACT = {  # nome: (cx, cy, rx, ry, animação)
 'sa_doc': (826, 418, 46, 52, 'read'), 'sa_stl': (556, 383, 30, 64, 'breath'), 'sa_str': (1150, 440, 34, 72, 'breath b2'),
 'sa_pcl': (536, 520, 38, 48, 'type'), 'sa_pcr': (1160, 636, 40, 50, 'type b2'),
 'sa_g1': (1307, 238, 30, 60, 'breath'), 'sa_g2': (1517, 238, 30, 60, 'breath b2'), 'sa_g3': (676, 858, 32, 60, 'breath b2'), 'sa_g4': (910, 858, 32, 60, 'breath'),
 'sa_999': (1045, 212, 108, 62, 'blob'), 'sa_131a': (634, 228, 26, 34, 'hop'), 'sa_131b': (705, 228, 26, 34, 'hop b2'),
 'sa_cat': (1432, 495, 48, 42, 'cat'), 'sa_030': (232, 498, 32, 48, 'breath b2')}
for n, (cx, cy, rx, ry, an) in ACT.items():
    A[n] = cut(room, cx, cy, rx, ry, n); A[n]['a'] = an
# mesa de duelo: 999 e os dois 131 nas janelas
B2 = np.array(Image.open('raw/board9_safe_2x.png').convert('RGB'))[:1882, :3342].astype(float)
for n, (cx, cy, rx, ry, an) in {'sb_999': (1112, 205, 104, 56, 'blob'), 'sb_131a': (550, 222, 30, 38, 'hop'), 'sb_131b': (616, 222, 30, 38, 'hop b2')}.items():
    A[n] = cut(B2, cx, cy, rx, ry, n); A[n]['a'] = an
json.dump(A, open('assets/safe_actors.json', 'w'))

# ---------- conversa (3:2 -> 16:9) e expressões ----------
D2 = Image.open('raw/safe_dialog_2x.png').convert('RGB')        # 3072×2048
y0 = 60 * K; D2.crop((0, y0, 3072, y0 + 1728)).resize((3344, 1882), Image.LANCZOS).save('assets/safe_dialog.webp', quality=90, method=6)
X2 = Image.open('raw/safe_expr_2x.png').convert('RGB')           # 3072×2048, 8×2 quadros de 384×1024
cw, ch = 440, 660                                                # quadro final em 2× (220×330 na tela)
sheet = Image.new('RGB', (cw * 8, ch * 2), (10, 7, 16))
for r in range(2):
    for c in range(8):
        cell = X2.crop((c * 384, r * 1024, (c + 1) * 384, (r + 1) * 1024))
        k = cw / 384; cell = cell.resize((cw, int(1024 * k)), Image.LANCZOS)
        sheet.paste(cell.crop((0, 18, cw, 18 + ch)), (c * cw, r * ch))
sheet.save('assets/safe_expr.webp', quality=90, method=6)
print('ok', len(A), 'recortes')
