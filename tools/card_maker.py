# Monta uma carta no layout das cartas do jogo (moldura cinza / verde / vermelha), trocando só a criatura e os textos.
# A moldura vem das cartas de referência em raw/cardmaker/ref_<cor>.webp (1094×1438): o texto antigo é apagado
# (inpaint) e o novo é escrito por cima; a arte da criatura entra na janela; o ícone da habilidade é uma imagem qualquer.
# Uso: python3 tools/card_maker.py cartas.json        (lista de cartas; veja o exemplo em raw/cardmaker/exemplo.json)
import json, sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
FR = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
INK, RED = (28, 20, 18), (120, 22, 18)
CREAM = (238, 214, 180)
ART = (118, 203, 1016, 871)          # janela da arte (x0,y0,x1,y1)
ICON = (98, 993, 252, 1156)          # dentro do quadro escuro do ícone

def erase(a, box, dark_text=True, grow=3):
    """apaga o texto dentro de box por inpaint (texto escuro sobre papel, ou claro sobre fundo escuro)"""
    x0, y0, x1, y1 = box; sub = a[y0:y1, x0:x1]
    lum = sub.mean(2)
    m = (lum < 110) if dark_text else (lum > 120)
    m = cv2.dilate(m.astype(np.uint8) * 255, np.ones((3, 3), np.uint8), iterations=grow)
    fix = cv2.inpaint(np.ascontiguousarray(sub[..., ::-1]), m, 6, cv2.INPAINT_TELEA)[..., ::-1]
    if dark_text:   # o papel tem grão: devolve um ruído leve
        fix = np.clip(fix.astype(int) + np.random.randint(-7, 8, fix.shape[:2])[..., None], 0, 255)
    sub[m > 0] = fix[m > 0]

def wrap(d, text, font, width):
    lines, cur = [], ''
    for w in text.split():
        t = (cur + ' ' + w).strip()
        if d.textlength(t.replace('*', ''), font=font) <= width: cur = t
        else: lines.append(cur); cur = w
    return lines + [cur]

def rich(d, x, y, line, font, on=False):
    """palavras entre *asteriscos* saem em vermelho (o destaque continua na linha seguinte); devolve se terminou aceso"""
    for i, part in enumerate(line.split('*')):
        if i: on = not on
        d.text((x, y), part, font=font, fill=RED if on else INK); x += d.textlength(part, font=font)
    return on

def card(c):
    im = Image.open('raw/cardmaker/ref_%s.webp' % c.get('cor', 'gray')).convert('RGB')
    a = np.array(im)
    erase(a, (305, 52, 790, 182))                 # nome e apelido
    erase(a, (300, 918, 1024, 1206))              # habilidade
    erase(a, (300, 1250, 440, 1356), False, 2)    # ataque
    erase(a, (800, 1250, 940, 1356), False, 2)    # vida
    im = Image.fromarray(a)
    # arte: cobre a janela inteira (corta o excesso), cantos chanfrados como a moldura
    art = Image.open(c['arte']).convert('RGB'); W, H = ART[2] - ART[0], ART[3] - ART[1]
    k = max(W / art.width, H / art.height); art = art.resize((round(art.width * k), round(art.height * k)), Image.LANCZOS)
    ox, oy = (art.width - W) // 2, int((art.height - H) * c.get('arte_y', .5)); art = art.crop((ox, oy, ox + W, oy + H))
    m = Image.new('L', (W, H), 0); ch = 22
    ImageDraw.Draw(m).polygon([(ch, 0), (W - ch, 0), (W, ch), (W, H - ch), (W - ch, H), (ch, H), (0, H - ch), (0, ch)], fill=255)
    im.paste(art, ART[:2], m.filter(ImageFilter.GaussianBlur(1.2)))
    vin = Image.new('L', (W, H), 0); ImageDraw.Draw(vin).rectangle((0, 0, W, H), outline=255, width=14)   # sombra da moldura
    im.paste((10, 8, 12), ART[:2], Image.composite(vin.filter(ImageFilter.GaussianBlur(10)), Image.new('L', (W, H), 0), m).point(lambda v: v * .7))
    # ícone
    ic = Image.open(c['icone']).convert('RGBA').resize((ICON[2] - ICON[0], ICON[3] - ICON[1]), Image.NEAREST)
    im.paste(ic, ICON[:2], ic)
    d = ImageDraw.Draw(im)
    # nome e apelido
    f = ImageFont.truetype(FB, 78); d.text((547, 92), c['nome'], font=f, fill=INK, anchor='mm')
    f = ImageFont.truetype(FR, 34); d.text((547, 156), '“%s”' % c['apelido'], font=f, fill=INK, anchor='mm')
    # habilidade: título + texto quebrado em linhas; diminui a fonte até caber
    for sz in range(34, 21, -1):
        ft, fx = ImageFont.truetype(FB, sz + 4), ImageFont.truetype(FR, sz)
        ls = wrap(d, c['texto'], fx, 690); lh = int(sz * 1.2)
        if 975 + len(ls) * lh <= 1195: break
    d.text((320, 946), c['habilidade'], font=ft, fill=INK, anchor='lm')
    on = False
    for i, l in enumerate(ls): on = rich(d, 320, 975 + i * lh, l, fx, on)
    # números
    f = ImageFont.truetype(FB, 92)
    for x, v in ((365, c['atk']), (862, c['hp'])):
        d.text((x + 3, 1306 + 4), str(v), font=f, fill=(10, 8, 8), anchor='mm'); d.text((x, 1306), str(v), font=f, fill=CREAM, anchor='mm')
    im.save(c['saida'], quality=92); print('ok', c['saida'])

if __name__ == '__main__':
    for c in json.load(open(sys.argv[1])): card(c)
