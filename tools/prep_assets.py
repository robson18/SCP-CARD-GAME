from PIL import Image, ImageFilter
import numpy as np
from scipy import ndimage as ndi
import json,os
RAW='raw/';OUT='assets/'
info={}

# ---------- cartas: fundo preto -> transparente, recorte e redução ----------
def card(name,out):
    im=Image.open(RAW+name+'.png').convert('RGB');a=np.array(im).astype(int)
    dark=(a.sum(2)<48)
    lab,n=ndi.label(dark)
    border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    bg=np.isin(lab,list(border))
    bg=ndi.binary_dilation(bg,iterations=1)&dark          # engole o halo escuro da borda
    alpha=(~bg).astype(np.uint8)*255
    ys,xs=np.where(alpha>0)
    box=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
    rgba=np.dstack([a.astype(np.uint8),alpha])
    t=Image.fromarray(rgba,'RGBA').crop(box)
    W=560;H=round(t.size[1]*W/t.size[0])
    t=t.resize((W,H),Image.LANCZOS)
    t.save(OUT+out,'WEBP',quality=92,method=6)
    return box,t.size
for n,o in (('c127','card_127.webp'),('c007','card_007.webp'),('c106','card_106.webp')):
    box,sz=card(n,o);info[n]={'box':[int(v) for v in box],'out':sz};print(n,box,sz)

# ---------- ícones de espada e coração (da placa da carta 127) ----------
src=np.array(Image.open(RAW+'c127.png').convert('RGB')).astype(int)
def icon(x0,y0,x1,y1,out):
    c=src[y0:y1,x0:x1];lum=c.max(2)
    al=np.clip((lum-70)/60,0,1)
    rgba=np.dstack([c,(al*255).astype(int)]).astype(np.uint8)
    ys,xs=np.where(al>0.2)
    im=Image.fromarray(rgba,'RGBA').crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))
    im.save(OUT+out,'PNG');print(out,im.size)
icon(236,1292,318,1376,'ic_sword.png')
icon(680,1298,770,1374,'ic_heart.png')

# ---------- laboratório: apagar o personagem fixo ----------
lab=np.array(Image.open(RAW+'lab.png').convert('RGB')).astype(float)
x0,x1,y0,y1=680,767,556,700
off=101
patch=lab[y0:y1,x0+off:x1+off].copy()
H,W=patch.shape[:2]
mask=np.ones((H,W));f=5
for i in range(f):
    k=(i+1)/(f+1)
    mask[i,:]=np.minimum(mask[i,:],k);mask[H-1-i,:]=np.minimum(mask[H-1-i,:],k)
    mask[:,i]=np.minimum(mask[:,i],k);mask[:,W-1-i]=np.minimum(mask[:,W-1-i],k)
m=mask[...,None]
lab[y0:y1,x0:x1]=lab[y0:y1,x0:x1]*(1-m)+patch*m
Image.fromarray(lab.astype(np.uint8)).save(OUT+'lab.webp','WEBP',quality=90,method=6)
Image.fromarray(lab.astype(np.uint8)).crop((560,480,900,740)).resize((1020,780),Image.NEAREST).save('/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/lab_clean_zoom.png')

# ---------- demais imagens ----------
for n,o in (('dialog','dialog.webp'),('board','board.webp'),('expr','expr.webp')):
    Image.open(RAW+n+'.png').convert('RGB').save(OUT+o,'WEBP',quality=90,method=6)
for f in sorted(os.listdir(OUT)):
    if f.startswith(('card_','ic_','lab','dialog','board','expr')):print(f,os.path.getsize(OUT+f)//1024,'KB')
json.dump(info,open('assets/cards_info.json','w'))
