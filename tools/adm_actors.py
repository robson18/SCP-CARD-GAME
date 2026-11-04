# Administração: recorta as pessoas da arte (para animar por cima) e apaga as 3 que estão andando
from PIL import Image
import numpy as np,json
from scipy import ndimage as ndi
SC='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/'
im=np.array(Image.open('raw/adm_room.png').convert('RGB'));A=im.astype(int);L=A.max(2);H,W=L.shape
# nome: caixa, semente, animação
# áreas desenhadas à mão: elipses (cx,cy,rx,ry) cobrindo cabeça e ombros de cada pessoa
ACT={'reb':([(765,328,17,25),(765,378,38,26)],'bBreath'),
 'gls':([(253,205,12,14),(255,228,27,13)],'bType'),'glw':([(420,222,16,56)],'bBreath'),
 'dl1':([(217,402,15,17),(218,432,29,15)],'bType b2'),'dl2':([(340,407,19,21),(345,433,29,15)],'bType b3'),
 'rcw':([(1275,298,20,68)],'bBreath b2'),'rt':([(1222,398,15,17),(1222,428,31,15)],'bType'),'rb':([(1231,590,15,17),(1232,620,31,15)],'bType b2'),
 'sofa':([(1182,742,22,46)],'bBreath'),
 'gm':([(468,272,20,22),(468,345,32,56)],'bBreath b2'),'tw':([(482,488,18,22),(482,548,28,52)],'bBreath'),'mw':([(1068,437,18,22),(1068,500,32,54)],'bBreath b2')}
WALKERS={'gm':(432,252,505,398),'tw':(450,462,515,600),'mw':(1030,410,1108,555)}
def seg(box,seed):
    x0,y0,x1,y1=box;sub=L[y0:y1,x0:x1];d=sub<52
    d=ndi.binary_closing(d,iterations=1)|d;f=ndi.binary_fill_holes(d)
    lab,n=ndi.label(f);k=lab[seed[1]-y0,seed[0]-x0]
    if k==0:sz=ndi.sum(f,lab,range(1,n+1));k=int(np.argmax(sz))+1
    m=lab==k;m=ndi.binary_fill_holes(ndi.binary_closing(m,iterations=2))
    m=ndi.binary_opening(m,structure=np.ones((3,3)))           # tira pontas finas (pés de monitor, braço de cadeira)
    lab,n=ndi.label(m)
    if n>1:sz=ndi.sum(m,lab,range(1,n+1));m=lab==(int(np.argmax(sz))+1)
    out=m.copy()                                                # preenche cada linha entre as bordas (cabelo claro, rosto)
    for y in range(m.shape[0]):
        xs=np.where(m[y])[0]
        if len(xs):out[y,xs.min():xs.max()+1]=True
    return out
info={};vis=Image.new('RGBA',(W,H),(255,0,255,255))
yy,xx=np.mgrid[0:H,0:W]
for n,(ells,anim) in ACT.items():
    m=np.zeros((H,W),bool)
    for cx,cy,rx,ry in ells:m|=((xx-cx)/rx)**2+((yy-cy)/ry)**2<=1
    ys,xs=np.where(m);x0,y0,x1,y1=xs.min(),ys.min(),xs.max()+1,ys.max()+1
    rgba=np.dstack([im[y0:y1,x0:x1],m[y0:y1,x0:x1]*255]).astype(np.uint8);t=Image.fromarray(rgba)
    t.save(f'assets/aa_{n}.png');info[n]=[int(x0),int(y0),t.width,t.height,anim];vis.alpha_composite(t,(int(x0),int(y0)))
vis.convert('RGB').crop((150,150,1350,820)).save(SC+'adm_actors.png')
# apaga os que andam: cópia deslocada do piso com menor diferença na borda, depois mistura suave
out=A.astype(float).copy();allm=np.zeros((H,W),bool)
GR=np.hypot(*np.gradient(ndi.gaussian_filter(L.astype(float),1.0)))
for n,box in WALKERS.items():
    x0,y0,x1,y1=box;sub=L[y0:y1,x0:x1];d=(sub<60)|((A[y0:y1,x0:x1,0]>170)&(A[y0:y1,x0:x1,2]>140))  # terno escuro + cabelo grisalho/rosto claro
    d=ndi.binary_closing(d,iterations=2);f=ndi.binary_fill_holes(d);lab,k=ndi.label(f);sz=ndi.sum(f,lab,range(1,k+1));m=lab==(int(np.argmax(sz))+1)
    m=ndi.binary_fill_holes(ndi.binary_dilation(m,iterations=3))
    yy,xx=np.mgrid[0:y1-y0,0:x1-x0];ys=np.where(m.any(1))[0];m|=(((xx-(x1-x0)/2)/((x1-x0)*.55))**2+((yy-ys.max())/8)**2)<1  # sombra dos pés
    M=np.zeros((H,W),bool);M[y0:y1,x0:x1]=m;allm|=M
def fill(X0,Y0,X1,Y1,m,tag,rowonly=False):
    ring=ndi.binary_dilation(m,iterations=5)&~m;mm=ndi.binary_dilation(m,iterations=2)
    if not m.any():return
    fe=GR[Y0:Y1,X0:X1][ring].mean();rc=A[Y0:Y1,X0:X1][ring].reshape(-1,3).astype(float);fmed=np.median(rc,0)
    best=None
    for dy in ([0] if rowonly else range(-220,221,2)):
        for dx in (range(-150,-109,2) if rowonly else range(-300,301,2)):
            if abs(dx)<30 and abs(dy)<30:continue
            a0,b0=Y0+dy,X0+dx
            if a0<0 or b0<0 or a0+(Y1-Y0)>H or b0+(X1-X0)>W:continue
            if allm[a0:a0+(Y1-Y0),b0:b0+(X1-X0)][mm].any():continue
            src=A[a0:a0+(Y1-Y0),b0:b0+(X1-X0)]
            if rowonly:
                e=((src[ring]-A[Y0:Y1,X0:X1][ring])**2).mean()
                if best is None or e<best[0]:best=(e,dx,dy)
                continue
            org=(src[...,0]>215)&(src[...,1]>110)&(src[...,1]<190)&(src[...,2]<70)
            if org[mm].mean()>.004:continue
            se=GR[a0:a0+(Y1-Y0),b0:b0+(X1-X0)][mm]
            if se.mean()>max(9.5,fe*1.3):continue
            far=np.sqrt(((src[mm].astype(float)-fmed)**2).sum(1))
            if (far>70).mean()>.03:continue
            e=((src[ring]-A[Y0:Y1,X0:X1][ring])**2).mean()
            if best is None or e<best[0]:best=(e,dx,dy)
    if best is None:print(tag,'sem fonte');return
    e,dx,dy=best;src=A[Y0+dy:Y1+dy,X0+dx:X1+dx].astype(float)
    w=ndi.gaussian_filter(ndi.binary_dilation(m,iterations=2).astype(float),1.6)[...,None]
    out[Y0:Y1,X0:X1]=out[Y0:Y1,X0:X1]*(1-w)+src*w;print(tag,dx,dy,round(e))
for n,box in WALKERS.items():
    x0,y0,x1,y1=box;pad=8;X0,X1=x0-pad,x1+pad
    for b0 in range(y0-pad,y1+pad,30):
        b1=min(y1+pad+6,b0+36);m=allm[b0:b1,X0:X1].copy();m[:max(0,6 if b0>y0-pad else 0)]&=False
        mm=allm[b0:b1,X0:X1]&False;mm[:]=allm[b0:b1,X0:X1];mm[:6 if b0>y0-pad else 0]=False
        fill(X0,b0,X1,b1,mm,f'{n}@{b0}',rowonly=(n=='gm' and b0<=274))
Image.fromarray(np.clip(out,0,255).astype(np.uint8)).save('assets/adm_room_live.webp','WEBP',quality=90,method=6)
Image.fromarray(np.clip(out,0,255).astype(np.uint8)).crop((380,220,1160,640)).save(SC+'adm_clean.png')
json.dump(info,open('assets/adm_actors.json','w'));print(info)
