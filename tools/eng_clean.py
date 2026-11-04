from PIL import Image
import numpy as np,json
from scipy import ndimage as ndi
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/'
im=np.array(Image.open('raw/eng_room.png').convert('RGB')).astype(float);out=im.copy()
info=json.load(open('assets/eng_actors.json'))
H,W=im.shape[:2]
allmask=np.zeros((H,W),bool)
for n in ['w930','w560','w485']:
    x,y,w,h=info[n];a=np.array(Image.open(f'assets/ea_{n}.png'))[...,3]>0
    allmask[y:y+h,x:x+w]|=a
# sombra embaixo dos pés: inclui uma elipse
for n in ['w930','w560','w485']:
    x,y,w,h=info[n];yy,xx=np.mgrid[0:H,0:W];allmask|=(((xx-(x+w/2))/(w*.55))**2+((yy-(y+h-4))/7)**2)<1
lab,k=ndi.label(ndi.binary_dilation(allmask,iterations=3))
for i in range(1,k+1):
    m=lab==i;md=ndi.binary_dilation(m,iterations=4);ring=ndi.binary_dilation(m,iterations=6)&~m
    ys,xs=np.where(m|ring);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    best=None
    yel=lambda a:((a[...,0]>150)&(a[...,1]>100)&(a[...,2]<90))
    for dx in []:
        for dy in [0]+list(range(-120,121,4)) if dx==0 else [0]:
            if dx==0 and dy==0:continue
            Y0,Y1,X0,X1=y0+dy,y1+dy,x0+dx,x1+dx
            if Y0<0 or X0<0 or Y1>H or X1>W:continue
            if (lab[Y0:Y1,X0:X1]>0).any() and (lab[Y0:Y1,X0:X1]!=0).sum()>0 and (allmask[Y0:Y1,X0:X1]).any():continue
            d=im[Y0:Y1,X0:X1]-im[y0:y1,x0:x1];r=ring[y0:y1,x0:x1]
            e=(d[r]**2).mean()+30000*yel(im[Y0:Y1,X0:X1])[md[y0:y1,x0:x1]].mean()+30000*(im[Y0:Y1,X0:X1].max(2)<45)[md[y0:y1,x0:x1]].mean()
            if best is None or e<best[0]:best=(e,dx,dy)
    best=(0,0,0)
    for dy in []:
        if dy==0:continue
        Y0,Y1,X0,X1=y0+dy,y1+dy,x0,x1
        if Y0<0 or Y1>H:continue
        if allmask[Y0:Y1,X0:X1].any():continue
        d=im[Y0:Y1,X0:X1]-im[y0:y1,x0:x1];r=ring[y0:y1,x0:x1];e=(d[r]**2).mean()+30000*yel(im[Y0:Y1,X0:X1])[md[y0:y1,x0:x1]].mean()+30000*(im[Y0:Y1,X0:X1].max(2)<45)[md[y0:y1,x0:x1]].mean()
        if e<best[0]:best=(e,0,dy)
    cy=(y0+y1)/2;cx=(x0+x1)/2
    dx,dy=(81,0) if cx>800 else (-64,0) if cy<500 else (0,-126);print(i,cx,cy,'shift',dx,dy)
    soft=ndi.gaussian_filter(ndi.binary_dilation(m,iterations=2).astype(float),1.2)
    src=im[y0+dy:y1+dy,x0+dx:x1+dx];a=soft[y0:y1,x0:x1][...,None]
    out[y0:y1,x0:x1]=out[y0:y1,x0:x1]*(1-a)+src*a
Image.fromarray(out.astype(np.uint8)).save('assets/eng_room_live.webp',quality=92)
o=Image.fromarray(out.astype(np.uint8))
row=Image.new('RGB',(130*4*3,150*3))
for j,b in enumerate([(880,240,1000,370),(510,320,620,440),(430,670,540,800),(905,690,1020,820)]):
    c=o.crop(b);row.paste(c.resize((c.width*3,c.height*3),Image.NEAREST),(j*390,0))
row.save(S+'cleaned.png')
