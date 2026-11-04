from PIL import Image
import numpy as np
from scipy import ndimage as ndi
SRC='/mnt/user-data/attachments/88112ec5-7ccd-5166-abee-922828468ee4/fa3fe852-Folha_de_Sprites_do_Agente_SCP.png'
im=Image.open(SRC).convert('RGB');a=np.array(im).astype(int);lum=a.max(2)
fg0=lum>9
big=ndi.binary_dilation(fg0,iterations=7)
lab,n=ndi.label(big)
objs=ndi.find_objects(lab)
comps=[]
for i,sl in enumerate(objs):
    h=sl[0].stop-sl[0].start;w=sl[1].stop-sl[1].start
    m=(lab[sl]==i+1)&fg0[sl]
    if m.sum()<400:continue
    if w>=170 or (h<40):continue   # etiquetas / texto
    comps.append((sl,i+1))
print('componentes',len(comps))
# agrupa em linhas
comps.sort(key=lambda c:(c[0][0].start+c[0][0].stop)/2)
rows=[];cur=[comps[0]]
for c in comps[1:]:
    if abs((c[0][0].start+c[0][0].stop)/2-(cur[-1][0][0].start+cur[-1][0][0].stop)/2)<60:cur.append(c)
    else:rows.append(cur);cur=[c]
rows.append(cur)
rows=[sorted(r,key=lambda c:c[0][1].start) for r in rows]
print([len(r) for r in rows])
def sprite(c):
    sl,idx=c
    pad=10
    y0=max(0,sl[0].start-pad);y1=min(a.shape[0],sl[0].stop+pad);x0=max(0,sl[1].start-pad);x1=min(a.shape[1],sl[1].stop+pad)
    sub=a[y0:y1,x0:x1];L=sub.max(2)
    own=(lab[y0:y1,x0:x1]==idx)           # só a região deste sprite
    fg=(L>9)&own
    fg=ndi.binary_closing(fg,iterations=2)|fg
    ys=np.where(fg.any(1))[0];top,bot=ys.min(),ys.max();cut=int(top+(bot-top)*.62)
    st=ndi.generate_binary_structure(2,1)
    up=np.zeros_like(fg);up[:cut]=fg[:cut]
    upc=ndi.binary_closing(np.pad(up,12),structure=st,iterations=8)[12:-12,12:-12]
    upc[cut:]=False
    fg=fg|upc
    fg=ndi.binary_fill_holes(fg)            # escuro interno fica
    # remove ruído solto
    l2,k=ndi.label(fg);sz=ndi.sum(fg,l2,range(1,k+1))
    keep=np.isin(l2,[j+1 for j,s in enumerate(sz) if s>=0.02*sz.max()])
    rgba=np.zeros(sub.shape[:2]+(4,),np.uint8);rgba[...,:3]=sub;rgba[...,3]=keep*255
    return Image.fromarray(rgba)
frames=[[sprite(c) for c in r] for r in rows]
# altura típica (andando)
hs=[f.getbbox()[3]-f.getbbox()[1] for f in frames[0]]
print('alturas',hs)
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/'
sheet=Image.new('RGBA',(896,1200),(0,0,0,0))
def spread(f):
    a=np.array(f)[...,3]>0;ys=np.where(a.any(1))[0];b=a[ys.max()-4:ys.max()+1];xs=np.where(b.any(0))[0];return xs.max()-xs.min()
def rot(fl):
    sp=[spread(f) for f in fl];k=int(np.argmax(sp));print('spreads',sp,'->',k);return fl[k:]+fl[:k]
def standing(f,legsrc,frac=.76):
    T=np.array(f.crop(f.getbbox()));Lg=np.array(legsrc.crop(legsrc.getbbox()))
    ht=T.shape[0];hl=Lg.shape[0];cut=int(ht*frac);lcut=int(hl*frac)
    torso=T[:cut].copy();legs=Lg[lcut:]
    l2,k=ndi.label(torso[...,3]>0);sz=ndi.sum(torso[...,3]>0,l2,range(1,k+1))
    for i,z in enumerate(sz):
        if z<60:torso[l2==i+1]=0
    # centro do tronco na linha de corte
    row=torso[-6:,:,3].any(0);xs=np.where(row)[0];cx=(xs.min()+xs.max())/2
    lr=legs[:6,:,3].any(0);lx=np.where(lr)[0];lcx=(lx.min()+lx.max())/2
    W=max(T.shape[1],Lg.shape[1])+40;H=cut+legs.shape[0]
    out=Image.new('RGBA',(W,H),(0,0,0,0))
    ox=20;out.alpha_composite(Image.fromarray(legs),(int(ox+cx-lcx),cut-7))
    out.alpha_composite(Image.fromarray(torso),(ox,0))
    return out
def pick_min(fl):
    sp=[spread(f) for f in fl];return fl[int(np.argmin(sp))]
idle_r=standing(pick_min(frames[0]),frames[4][0]);idle_l=standing(pick_min(frames[1]),frames[4][0]);idle_u=standing(pick_min(frames[3]),frames[4][0])
layout=[(0,frames[0]),(1,frames[1]),(2,frames[2]),(3,frames[3]),(4,frames[4][:4]),(5,frames[4][4:]),(6,frames[5][:6]),(7,frames[5][6:])]
layout_extra=[(4,4,idle_r),(4,5,idle_l),(4,6,idle_u)]
for r,fl in layout:
    for c,f in enumerate(fl):
        bb=f.getbbox();crop=f.crop(bb)
        x=c*112+56-crop.width//2;y=r*150+146-crop.height
        sheet.alpha_composite(crop,(max(c*112,x),y))
for r,c,f in layout_extra:
    bb=f.getbbox();crop=f.crop(bb);sheet.alpha_composite(crop,(c*112+56-crop.width//2,r*150+146-crop.height))
sheet.save('assets/asset03.png')
o=Image.new('RGBA',(336,150),(225,225,225,255))
for i,(r,c,f) in enumerate(layout_extra):o.alpha_composite(sheet.crop((c*112,r*150,c*112+112,r*150+150)),(i*112,0))
o.resize((1008,450),Image.NEAREST).save(S+'idle2.png')
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/'
bg=Image.new('RGBA',sheet.size,(70,100,70,255));bg.alpha_composite(sheet);bg.save(S+'sheet_new.png')
