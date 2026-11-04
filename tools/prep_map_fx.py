from PIL import Image
import numpy as np, cv2
from scipy import ndimage as ndi
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/'
src=Image.open('assets/asset05.png').convert('RGB');im=np.array(src).astype(int)
H,W=im.shape[:2]
r,g,b=im[...,0],im[...,1],im[...,2]
def rect(m,x0,y0,x1,y1,val=False):m[y0:y1,x0:x1]=val
# ---------- árvores ----------
t=(g>r+10)&(g>=b-4)&(b>r+2)&(g<125)&(g>25)
t=ndi.binary_opening(t,iterations=1)
for R in([0,0,470,115],[1385,0,1672,175],[1010,860,1672,941],[1290,440,1560,545]):rect(t,*R)
t=ndi.binary_dilation(t,iterations=1)
for R in([0,0,470,115],[1385,0,1672,175],[1010,860,1672,941],[1290,440,1560,545]):rect(t,*R)
# remove manchas minúsculas
l,k=ndi.label(t);sz=ndi.sum(t,l,range(1,k+1));t=np.isin(l,[i+1 for i,s in enumerate(sz) if s>=6])
# ---------- água ----------
w=(b>r+22)&(b>g-2)&(b>55)
wm=np.zeros_like(w);rect(wm,1245,795,1480,860,True);rect(wm,1325,640,1470,830,True);rect(wm,640,820,1010,941,True)
w&=wm;w=ndi.binary_opening(w,iterations=1)
l,k=ndi.label(w);sz=ndi.sum(w,l,range(1,k+1));w=np.isin(l,[i+1 for i,s in enumerate(sz) if s>=30])
# cachoeira = água na faixa estreita
wf=w.copy();wm2=np.zeros_like(w);rect(wm2,1325,640,1470,830,True);wf&=wm2
print('trees',t.mean(),'water',w.mean(),'wf',wf.mean())
# ---------- base limpa (árvores trocadas pelo vizinho mais próximo) ----------
idx=ndi.distance_transform_edt(t,return_distances=False,return_indices=True)
base=im[idx[0],idx[1]].astype(np.uint8)
Image.fromarray(base).save('assets/map_base.webp',lossless=True,quality=100,method=6)
layer=np.zeros((H,W,4),np.uint8);layer[...,:3]=im*t[...,None];layer[...,3]=t*255
Image.fromarray(layer).save('assets/map_trees.png',optimize=True)
# água: máscara RGBA com a cor original
wl=np.zeros((H,W,4),np.uint8);wl[...,:3]=255;wl[...,:3]*=w[...,None].astype(np.uint8);wl[...,3]=w*255
Image.fromarray(wl).save('assets/map_water.png',optimize=True)
wfl=np.zeros((H,W,4),np.uint8);wfl[...,3]=wf*255
Image.fromarray(wfl).save('assets/map_wf.png',optimize=True)
vis=im.astype(np.uint8).copy();vis[t]=(255,0,255);vis[w]=(0,255,255);vis[wf]=(255,255,0)
Image.fromarray(vis).crop((1200,560,1672,941)).resize((944,762),Image.NEAREST).save(S+'wmask.png')
# ---------- minimapa limpo (sem HUD) ----------
mm=np.array(src).copy();mask=np.zeros((H,W),np.uint8)
for x0,y0,x1,y1 in([0,0,470,115],[1385,0,1672,175],[1005,855,1672,941]):mask[y0:y1,x0:x1]=255
small=cv2.resize(mm,(836,470),interpolation=cv2.INTER_AREA);ms=cv2.resize(mask,(836,470),interpolation=cv2.INTER_NEAREST)
inp=cv2.inpaint(small,ms,9,cv2.INPAINT_TELEA)
Image.fromarray(inp).resize((534,300),Image.LANCZOS).save('assets/minimap.webp',quality=90)
