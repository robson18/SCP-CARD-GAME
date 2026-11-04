from PIL import Image
import numpy as np
from scipy import ndimage as ndi
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/'
im=Image.open('raw/sheet2.png').convert('RGB');a=np.array(im).astype(int);L=a.max(2)
dark=L<44
import cv2
cand=ndi.binary_dilation(dark,iterations=10).astype(np.uint8)*255
img8=a.astype(np.uint8)
sm=cv2.resize(img8,(768,512),interpolation=cv2.INTER_AREA);ms=cv2.resize(cand,(768,512),interpolation=cv2.INTER_NEAREST)
Bs=cv2.inpaint(sm,ms,7,cv2.INPAINT_TELEA);Bs=cv2.GaussianBlur(Bs,(0,0),3)
B=cv2.resize(Bs,(1536,1024),interpolation=cv2.INTER_LINEAR).astype(int)
diff=np.sqrt(((a-B)**2).sum(2))
lab,n=ndi.label(ndi.binary_dilation(dark,iterations=3))
blobs=[]
for i,sl in enumerate(ndi.find_objects(lab)):
    h=sl[0].stop-sl[0].start;w=sl[1].stop-sl[1].start
    if h<60 or h>160 or w>115 or w<25:continue
    blobs.append((sl,i+1))
print(len(blobs))
blobs.sort(key=lambda b:((b[0][0].start+b[0][0].stop)//2,b[0][1].start))
for b in blobs:print((b[0][0].start,b[0][0].stop,b[0][1].start,b[0][1].stop))
def seg(b):
    sl,idx=b;pad=14
    y0=max(0,sl[0].start-pad-10);y1=min(a.shape[0],sl[0].stop+pad);x0=max(0,sl[1].start-pad);x1=min(a.shape[1],sl[1].stop+pad)
    sub=a[y0:y1,x0:x1];own=lab[y0:y1,x0:x1]==idx
    d=((sub.max(2)<44)|(diff[y0:y1,x0:x1]>24))&own
    d=ndi.binary_opening(d,iterations=1)|(sub.max(2)<40)&own
    d=ndi.binary_closing(d,iterations=2)|d
    fg=ndi.binary_fill_holes(d)
    red=(sub[...,0]>150)&(sub[...,1]<90)&(sub[...,2]<90)   # "!" do alerta
    fg|=red
    l2,k=ndi.label(fg);sz=ndi.sum(fg,l2,range(1,k+1))
    keep=np.isin(l2,[j+1 for j,s in enumerate(sz) if s>=max(25,.01*sz.max())])
    rgba=np.zeros(sub.shape[:2]+(4,),np.uint8);rgba[...,:3]=sub;rgba[...,3]=keep*255
    f=Image.fromarray(rgba);return f.crop(f.getbbox())
def row(y0,y1,x0,x1):
    r=[b for b in blobs if y0<=(b[0][0].start+b[0][0].stop)/2<=y1 and x0<=b[0][1].start<=x1]
    r.sort(key=lambda b:b[0][1].start);return [seg(b) for b in r]
R=row(60,80,150,900);Lf=row(190,215,150,900);Dn=row(320,335,150,900);Up=row(445,460,150,900)
Idle=row(60,80,1000,1500);Alert=row(195,215,1000,1500);Inter=row(325,335,1000,1500);Run=row(685,700,150,860)
print([len(x) for x in(R,Lf,Dn,Up,Idle,Alert,Inter,Run)])
H=np.median([f.height for f in R]);sc=134/H;print('scale',sc)
def scl(f):return f.resize((round(f.width*sc),round(f.height*sc)),Image.LANCZOS)
def standing(f,legsrc,frac=.76):
    T=np.array(f);Lg=np.array(legsrc);ht=T.shape[0];hl=Lg.shape[0];cut=int(ht*frac);lcut=int(hl*frac)
    torso=T[:cut].copy();legs=Lg[lcut:]
    l2,k=ndi.label(torso[...,3]>0);sz=ndi.sum(torso[...,3]>0,l2,range(1,k+1))
    for i,z in enumerate(sz):
        if z<60:torso[l2==i+1]=0
    # remove restos da perna de trás que ficam no corte do tronco
    bodyx=np.where(torso[int(cut*.55):int(cut*.75),:,3].any(0))[0]
    if len(bodyx):
        lo,hi=bodyx.min(),bodyx.max();band=torso[cut-22:]
        band[:,:max(0,lo-1),3]=0;band[:,hi+2:,3]=0
    l2,k=ndi.label(torso[...,3]>0);sz=ndi.sum(torso[...,3]>0,l2,range(1,k+1))
    for i,z in enumerate(sz):
        if z<0.05*sz.max():torso[l2==i+1]=0
    row_=torso[-6:,:,3].any(0);xs=np.where(row_)[0];cx=(xs.min()+xs.max())/2
    lr=legs[:6,:,3].any(0);lx=np.where(lr)[0];lcx=(lx.min()+lx.max())/2
    W=max(T.shape[1],Lg.shape[1])+40;out=Image.new('RGBA',(W,cut+legs.shape[0]),(0,0,0,0))
    out.alpha_composite(Image.fromarray(legs),(int(20+cx-lcx),cut-7));out.alpha_composite(Image.fromarray(torso),(20,0))
    return out.crop(out.getbbox())
def spread(f):
    A=np.array(f)[...,3]>0;b=A[-5:];xs=np.where(b.any(0))[0];return xs.max()-xs.min()
pick=lambda fl:fl[int(np.argmin([spread(f) for f in fl]))]
sheet=Image.new('RGBA',(896,1200),(0,0,0,0))
def headinfo(f):
    A=np.array(f).astype(int);al=A[...,3]>0;red=(A[...,0]>150)&(A[...,1]<90)&(A[...,2]<90);al&=~red
    ys=np.where(al.any(1))[0];top=ys.min();h=ys.max()-top
    hb=al[top:top+int(h*.30)];xs=np.where(hb.any(0))[0]
    return (xs.min()+xs.max())/2,xs.max()-xs.min(),top
HW0=np.median([headinfo(f)[1] for f in R+Lf])
def group(r,fl,ref=None,c0=0,byh=None):
    # escala pelo tamanho da cabeça (todas as animações do mesmo tamanho) e ancora pela cabeça (sem tremer de lado)
    hw=np.median([headinfo(f)[1] for f in (ref or fl)]);k=sc*HW0/hw
    if byh:k=byh/np.median([f.height for f in fl])
    fs=[f.resize((round(f.width*k),round(f.height*k)),Image.LANCZOS) for f in fl]
    infos=[headinfo(f) for f in fs]
    off=np.median([hc-f.width/2 for f,(hc,_,_) in zip(fs,infos)])
    for c,(f,(hc,_,_)) in enumerate(zip(fs,infos),start=c0):
        x=int(round(c*112+56+off-hc));x=max(c*112+5,min(c*112+107-f.width,x))
        sheet.alpha_composite(f,(x,r*150+146-f.height))
R[3]=Lf[3].transpose(Image.FLIP_LEFT_RIGHT)  # quadro original com a mão cinza
group(0,R);group(1,Lf);group(2,Dn);group(3,Up)
_ir=standing(pick(R),Idle[0])
group(4,Idle+[_ir,_ir.transpose(Image.FLIP_LEFT_RIGHT)],ref=Idle)
group(4,[standing(pick(Up),Idle[0])],ref=Up,c0=6)  # costas
group(5,Inter);group(6,Run,byh=0.86*sc*np.median([f.height for f in R]));group(7,Alert)
sheet.save('assets/asset03.png')
bg=Image.new('RGBA',sheet.size,(120,170,120,255));bg.alpha_composite(sheet);bg.save(S+'sheet_v2.png')
