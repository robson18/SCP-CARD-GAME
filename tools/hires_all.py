# Passa as artes do jogo pelo Real-ESRGAN: fundos e cartas em 2× (mais nítidos em telas grandes e celulares), retratos limpos no mesmo tamanho.
import sys,os,shutil,json;sys.path.insert(0,'tools')
from upscale import upscale
from PIL import Image
BG2=['adm_dialog.webp','adm_room_clean.webp','asset04.png','board5_eng.webp','board5_lab.webp','dialog.webp','eng_dialog.webp','eng_room_clean.webp',
 'intro_agent.webp','intro_wide.webp','inv_base.webp','lab_base.webp','log_room.webp','map_base.webp','shop.webp']
CARDS=[f for f in sorted(os.listdir('assets')) if f.startswith('card_') and f.endswith('.webp')]
SAME=['expr.webp','adm_expr.webp','eng_expr.webp','agent_expr.webp','sil_expr.webp']
sizes={}
for f in BG2+CARDS+SAME:
    src='raw/assets_1x/'+f
    if not os.path.exists(src):shutil.copy('assets/'+f,src)
    im=Image.open(src);sizes[f]=im.size
    dst='assets/'+(f if f.endswith('.webp') else f.rsplit('.',1)[0]+'.webp')
    if f in SAME:upscale(src,dst,2,quality=90,final=im.size)
    else:upscale(src,dst,2,quality=86 if f in BG2 else 88)
json.dump(sizes,open('assets/hires_sizes.json','w'))
print('fim')
