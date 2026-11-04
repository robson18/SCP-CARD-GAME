from PIL import Image,ImageDraw,ImageFilter
import numpy as np,cv2,math
im=np.array(Image.open('raw/asset05_orig.png').convert('RGB'))
cx,cy=805,500
x0,y0,x1,y1=755,465,858,540
reg=im[y0:y1,x0:x1].astype(int);lum=reg.max(2);sat=reg.max(2)-reg.min(2)
m=((lum>118)&(sat<70)).astype(np.uint8)*255
m=cv2.dilate(m,np.ones((3,3),np.uint8),iterations=2)
full=np.zeros(im.shape[:2],np.uint8);full[y0:y1,x0:x1]=m
clean=cv2.inpaint(im,full,6,cv2.INPAINT_TELEA)
# textura de asfalto por cima do inpaint (ruído leve)
rng=np.random.default_rng(3);noise=rng.normal(0,4,clean.shape).astype(int)
cl=clean.astype(int);sel=full>0;cl[sel]=np.clip(cl[sel]+noise[sel],0,255);clean=cl.astype(np.uint8)
# --- símbolo SCP desenhado em alta resolução ---
R=400;L=Image.new('L',(R,R),0);d=ImageDraw.Draw(L);c=R/2
def ring(r1,r2):d.ellipse([c-r1,c-r1,c+r1,c+r1],fill=255);d.ellipse([c-r2,c-r2,c+r2,c+r2],fill=0)
ring(176,138)                         # anel externo
for k in range(3):                    # 3 cortes + 3 pinos
    a=math.radians(-90+k*120)
    pts=[];w=math.radians(9)
    for s in(-1,1):
        pts.append((c+200*math.cos(a+s*w),c+200*math.sin(a+s*w)))
    poly=[(c,c),pts[0],pts[1]];d.polygon(poly,fill=0)
    # pino externo
    px,py=c+186*math.cos(a),c+186*math.sin(a);bw,bh=14,26
    rect=[(-bw,-bh),(bw,-bh),(bw,bh),(-bw,bh)]
    rot=[(px+x*math.cos(a)-y*math.sin(a)*0 + (x*math.sin(a)*0), py) for x,y in rect]
    # pino: retângulo radial
    ux,uy=math.cos(a),math.sin(a);vx,vy=-uy,ux
    q=[(c+(176-6)*ux+vx*15, c+(176-6)*uy+vy*15),(c+(206)*ux+vx*15,c+206*uy+vy*15),(c+206*ux-vx*15,c+206*uy-vy*15),(c+(170)*ux-vx*15,c+170*uy-vy*15)]
    d.polygon(q,fill=255)
ring(112,92)                          # círculo interno
for k in range(3):                    # 3 setas para o centro
    a=math.radians(-90+k*120);ux,uy=math.cos(a),math.sin(a);vx,vy=-uy,ux
    tip=(c+30*ux,c+30*uy);b1=(c+70*ux+vx*30,c+70*uy+vy*30);b2=(c+70*ux-vx*30,c+70*uy-vy*30)
    d.polygon([tip,b1,b2],fill=255)
    s1=(c+66*ux+vx*11,c+66*uy+vy*11);s2=(c+100*ux+vx*11,c+100*uy+vy*11);s3=(c+100*ux-vx*11,c+100*uy-vy*11);s4=(c+66*ux-vx*11,c+66*uy-vy*11)
    d.polygon([s1,s2,s3,s4],fill=255)
W,H=84,60                              # perspectiva do mapa (achatado)
small=L.resize((W,H),Image.LANCZOS)
a=np.array(small).astype(float)/255
a=np.where(a>.5,1,np.where(a>.25,.55,0))*.82   # bordas pixeladas
wear=rng.uniform(.75,1.0,a.shape);a*=wear
paint=np.array([206,192,166],float)
ox,oy=cx-W//2,cy-H//2
patch=clean[oy:oy+H,ox:ox+W].astype(float)
patch=patch*(1-a[...,None])+paint*a[...,None]
clean[oy:oy+H,ox:ox+W]=patch.astype(np.uint8)
# --- remove o minimapa desenhado no canto superior direito ---
x0,y0,x1,y1=1352,0,1672,206;IX0,IY1=1382,178
from scipy import ndimage as ndi
O=np.array(Image.open('raw/asset05_orig.png').convert('RGB')).astype(int)
r_,g_,b_=O[...,0],O[...,1],O[...,2]
tm=(g_>r_+10)&(g_>=b_-4)&(b_>r_+2)&(g_<125)&(g_>25);tm=ndi.binary_opening(tm,iterations=1);tm=ndi.binary_dilation(tm,iterations=1)
tm[0:200,1370:]=False;tm[440:560,1290:1560]=False
lb,n=ndi.label(tm);stamps=[]
for i,sl in enumerate(ndi.find_objects(lb)):
    h=sl[0].stop-sl[0].start;w=sl[1].stop-sl[1].start
    if 34<=h<=60 and 18<=w<=42 and h>w*1.15:
        m=lb[sl]==i+1
        if m.mean()<.45:continue
        rgba=np.dstack([O[sl].astype(np.uint8),(m*255).astype(np.uint8)]);stamps.append(rgba)
print('arvores',len(stamps))
rng2=np.random.default_rng(11)
mask=np.zeros(clean.shape[:2],np.uint8);mask[0:IY1,IX0:1672]=255
base=cv2.inpaint(clean,mask,12,cv2.INPAINT_TELEA)
reg=base[y0:y1,x0:x1].astype(int)
reg=(reg*.85).astype(int)
reg+=rng2.normal(0,5,reg.shape).astype(int);reg=np.clip(reg,0,255).astype(np.uint8)
fillimg=Image.fromarray(reg).convert('RGBA')
pts=[(int(rng2.uniform(-10,x1-x0-10)),int(rng2.uniform(10,y1-y0+20))) for _ in range(46)]
pts.sort(key=lambda p:p[1])
for (px,py) in pts:
    st=stamps[rng2.integers(len(stamps))].copy();st[...,:3]=(st[...,:3]*.82).astype(np.uint8);im_=Image.fromarray(st)
    if rng2.random()<.5:im_=im_.transpose(Image.FLIP_LEFT_RIGHT)
    fillimg.alpha_composite(im_,(max(0,min(x1-x0-im_.width,px)),max(0,py-im_.height)))
fill=np.array(fillimg.convert('RGB'))
yy,xx=np.mgrid[y0:y1,x0:x1]
dx=np.clip((xx-(x0))/(IX0-x0),0,1);dy=np.clip((y1-yy)/(y1-IY1),0,1)
m=np.minimum(dx,dy).astype(np.float32)
reg0=clean[y0:y1,x0:x1].astype(float)
clean[y0:y1,x0:x1]=(reg0*(1-m[...,None])+fill.astype(float)*m[...,None]).astype(np.uint8)
Image.fromarray(clean).save('assets/asset05.png')
Image.fromarray(clean).crop((1250,0,1672,300)).save('/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/tr2.png')
Image.fromarray(clean).crop((730,440,880,560)).resize((600,480),Image.NEAREST).save('/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/emb2.png')
