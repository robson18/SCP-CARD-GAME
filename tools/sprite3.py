# Recorte da folha nova do agente (raw/sheet3.png) -> assets/agent_sheet.png (+ versão cinza para os funcionários)
from PIL import Image
import numpy as np, json
from scipy import ndimage as ndi
SC='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/'
im=Image.open('raw/sheet3.png').convert('RGB');A=np.array(im).astype(int);LL=A.max(2)
P={'walkR':(166,836,35,121),'walkL':(855,1522,35,121),'walkD':(166,836,150,238),'walkU':(855,1522,150,238),
 'runR':(13,772,270,346),'runL':(800,1522,270,346),'runD':(13,780,375,457),'runU':(800,1522,375,457),
 'idle':(13,376,488,568),'alert':(401,749,488,568),'inter':(1089,1522,596,672),'dash':(1151,1522,808,889)}
def segpanel(x0,x1,y0,y1):
    a=A[y0:y1,x0:x1];L=LL[y0:y1,x0:x1]
    core=L>=20;dark=(L<=1);dark=ndi.binary_opening(dark,structure=np.ones((2,2)))
    near=ndi.binary_dilation(core,iterations=2)
    m=core|((dark|(L>=9))&near)   # o fundo tem uma névoa (L 6–16): só entra colado na cor do boneco
    # remove linhas de moldura: sequências horizontais/verticais longas e finas
    lin=(L>=9)&(L<=140)
    hr=ndi.binary_opening(lin,structure=np.ones((1,120)));vr=ndi.binary_opening(lin,structure=np.ones((40,1)))
    kill=ndi.binary_dilation(hr|vr,iterations=1)
    thin=~ndi.binary_opening(m&~kill,structure=np.ones((3,3)))
    m&=~(kill&thin)
    m=ndi.binary_closing(m,iterations=1)|m;m=ndi.binary_fill_holes(m)
    m=ndi.binary_opening(m,structure=np.ones((2,2)))|core   # tira pontas escuras de 1 px na borda
    # corta trechos de linha longos (bordas dos painéis) que ainda sobraram
    for y in range(m.shape[0]):
        r=m[y];x=0
        while x<len(r):
            if r[x]:
                e=x
                while e<len(r) and r[e]:e+=1
                if e-x>70 and (y==0 or not m[max(0,y-3):y].any(0)[x:e].mean()>.6 or not m[y+1:y+4].any(0)[x:e].mean()>.6):m[max(0,y-1):y+2,x:e]=False
                x=e
            else:x+=1
    m=ndi.binary_opening(m,structure=np.ones((2,2)))
    # protuberâncias escuras (ruído preto da arte em volta do cabelo): tira partes escuras finas
    solid=ndi.binary_opening(m,structure=np.ones((4,4)))
    dk=(L<=12)&m&~ndi.binary_dilation(solid,iterations=1)
    m&=~dk
    lab,n=ndi.label(m);sz=ndi.sum(m,lab,range(1,n+1))
    m=np.isin(lab,[i+1 for i,s in enumerate(sz) if s>=40])
    return a,m
NF={'walkR':12,'walkL':12,'walkD':12,'walkU':12,'runR':15,'runL':15,'runD':16,'runU':16,'idle':8,'alert':8,'inter':8,'dash':7}
def frames(k):
    x0,x1,y0,y1=P[k];a,m=segpanel(x0,x1,y0,y1)
    proj=m.sum(0).astype(float);col=proj>1;lab,n=ndi.label(col)
    spans=[(s[0].start,s[0].stop) for s in ndi.find_objects(lab) if s[0].stop-s[0].start>=6]
    want=NF[k]
    while len(spans)>want:  # junta fragmentos estreitos ao vizinho mais próximo, ou descarta ruído
        i=min(range(len(spans)),key=lambda j:proj[spans[j][0]:spans[j][1]].sum());s0,s1=spans[i]
        if proj[s0:s1].sum()<150:spans.pop(i);continue
        if i>0 and (i==len(spans)-1 or s0-spans[i-1][1]<spans[i+1][0]-s1):spans[i-1]=(spans[i-1][0],s1)
        else:spans[i+1]=(s0,spans[i+1][1])
        spans.pop(i)
    while len(spans)<want:
        i=max(range(len(spans)),key=lambda j:spans[j][1]-spans[j][0]);s0,s1=spans[i];w=s1-s0;c=proj[s0:s1]
        mid=s0+w//4+int(np.argmin(c[w//4:w-w//4]));spans[i:i+1]=[(s0,mid),(mid,s1)]
    out=[]
    for s0,s1 in spans:
        for p0,p1 in [(s0,s1)]:
            mm=m[:,p0:p1];ys=np.where(mm.any(1))[0];oy=ys[0];sub=a[ys[0]:ys[-1]+1,p0:p1];msk=mm[ys[0]:ys[-1]+1]
            lab2,k2=ndi.label(msk);sz=ndi.sum(msk,lab2,range(1,k2+1));msk=np.isin(lab2,[i+1 for i,s in enumerate(sz) if s>=.04*sz.max()])
            # na metade de cima (cabeça/ombros) não existe preto chapado longe de cor: é ruído da arte
            Ls=sub.max(2);far=~ndi.binary_dilation(Ls>=10,iterations=2)
            top=np.zeros_like(msk);top[:int(msk.shape[0]*.5)]=True
            msk=msk&~(far&top&(Ls<=8))
            lab2,k2=ndi.label(msk);sz=ndi.sum(msk,lab2,range(1,k2+1));msk=np.isin(lab2,[i+1 for i,s in enumerate(sz) if s>=.04*sz.max()])
            ys=np.where(msk.any(1))[0];xs=np.where(msk.any(0))[0];oy+=ys[0];sub=sub[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1];msk=msk[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1]
            rgba=np.dstack([sub,msk*255]).astype(np.uint8);out.append(rgba);TOP.setdefault(k,[]).append(oy)
    return out
TOP={}
F={k:frames(k) for k in P}
print({k:len(v) for k,v in F.items()})
print({k:int(np.median([f.shape[0] for f in v])) for k,v in F.items()})
# folha de conferência sobre fundo claro
def contact(keys,name):
    rows=[F[k] for k in keys];W=max(sum(f.shape[1]+6 for f in r) for r in rows);H=sum(max(f.shape[0] for f in r)+8 for r in rows)
    bg=Image.new('RGBA',(W,H),(170,150,120,255));y=0
    for r in rows:
        x=0;h=max(f.shape[0] for f in r)
        for f in r:bg.alpha_composite(Image.fromarray(f),(x,y+h-f.shape[0]));x+=f.shape[1]+6
        y+=h+8
    bg=bg.resize((bg.width*3,bg.height*3),Image.NEAREST);bg.convert('RGB').save(SC+name)
contact(['walkR','walkL','walkD','walkU'],'c_walk7.png');contact(['runR','runL','runD','runU'],'c_run7.png');contact(['idle','alert','inter','dash'],'c_misc7.png')
import pickle;pickle.dump(F,open(SC+'s3F.pkl','wb'))

# ---------- monta a folha do jogo: células 112×150, base dos pés em y=146 ----------
CW,CH,BASE=112,150,146
ROWS=[('walkR',None),('walkL',None),('walkD',None),('walkU',None),('runR',None),('runL',None),('runD',None),('runU',None),('idle',None),('inter',None),('dash',None),('dash','flip')]
SCL=134/np.median([f.shape[0] for f in F['walkR']+F['walkL']+F['walkD']+F['walkU']])
print('escala',SCL)
sheet=Image.new('RGBA',(CW*16,CH*len(ROWS)),(0,0,0,0))
ANCH=['torso']
def anchorx(f):
    if ANCH[0]=='head':return headx(f)
    # centro do tronco (faixa de 30% a 62% da altura): a parte mais estável do corpo durante o passo
    al=f[...,3]>0;h=f.shape[0];band=al[int(h*.30):int(h*.62)];xs=np.where(band)[1]
    return xs.mean() if len(xs) else f.shape[1]/2
def headx(f):
    al=f[...,3]>0;h=f.shape[0];top=al[:max(4,int(h*.28))];xs=np.where(top)[1];return xs.mean() if len(xs) else f.shape[1]/2
def headw(f):
    al=f[...,3]>0;h=f.shape[0];top=al[:max(4,int(h*.2))];xs=np.where(top.any(0))[0];return xs.max()-xs.min()+1
HW0=np.median([headw(f) for k in ('walkD','walkU') for f in F[k]])
RS={}
for k in F:
    ref=('walkD','walkU') if k in('runD','runU','idle','inter','alert') else ('walkR','walkL') if k in('runR','runL','dash') else None
    if ref:
        a=np.median([headw(f) for f in F[k]]);b=np.median([headw(f) for r in ref for f in F[r]]);RS[k]=float(np.clip(b/a,1,1.25))
    else:RS[k]=1.0
# poses em pé (parado/interagir) seguem a altura da caminhada de frente, para o boneco não "encolher" ao parar
hD=np.median([f.shape[0] for f in F['walkD']])
for k in ('idle','alert','inter'):RS[k]=float(.975*hD/np.median([f.shape[0] for f in F[k]]))  # quase a altura da caminhada de frente
print('escala por linha',{k:round(v,3) for k,v in RS.items()})
CUR=[1.0];OFF=[0];RUNOFF={}
def clean(a):
    # contorno uniforme: tira a franja escura irregular da arte e desenha um contorno limpo de 1 px
    m=a[...,3]>0;Lm=a[...,:3].max(2)
    for _ in range(2):
        edge=m&~ndi.binary_erosion(m);m=m&~(edge&(Lm<16))
    m=ndi.binary_opening(m,structure=np.ones((2,2)))|ndi.binary_erosion(m,iterations=2)
    m=ndi.binary_fill_holes(m)
    lab,n=ndi.label(m)
    if n>1:
        sz=ndi.sum(m,lab,range(1,n+1));m=np.isin(lab,[i+1 for i,z in enumerate(sz) if z>=max(20,.03*sz.max())])
    ring=ndi.binary_dilation(m)&~m
    out=np.zeros_like(a);out[m]=a[m];out[m,3]=255;out[ring]=(14,11,13,255)
    return out
def place(f,col,row,ground_gap,flip=False):
    sc=SCL*CUR[0]
    im=Image.fromarray(f)
    if flip:im=im.transpose(Image.FLIP_LEFT_RIGHT)
    im=im.resize((max(1,round(im.width*sc)),max(1,round(im.height*sc))),Image.LANCZOS)
    a=np.array(im);a[...,3]=np.where(a[...,3]>110,255,0);a=clean(a);im=Image.fromarray(a)
    hx=anchorx(a);x=round(col*CW+CW/2+OFF[0]-hx);y=round(row*CH+BASE-im.height-ground_gap*sc)
    cell=Image.new('RGBA',(CW,CH),(0,0,0,0));cell.paste(im,(x-col*CW,y-row*CH),im);sheet.alpha_composite(cell,(col*CW,row*CH))
info={}
for r,(k,fl) in enumerate(ROWS):
    fr=F[k];bot=[TOP[k][i]+f.shape[0] for i,f in enumerate(fr)];ground=max(bot);CUR[0]=RS[k];ANCH[0]='head' if k=='dash' else 'torso'
    # deslocamento da cabeça para o corpo inteiro caber na célula (corrida inclinada)
    lo,hi=0,0
    for f in fr:
        g=f[:,::-1] if fl=='flip' else f;sc=SCL*RS[k];hx=anchorx(g)*sc;w=g.shape[1]*sc;lo=max(lo,hx-56+1);hi=max(hi,w-hx-55+1)
    OFF[0]=int(np.ceil(lo)) if lo>0 else (-int(np.ceil(hi)) if hi>0 else 0)
    if lo>0 and hi>0:print('  não cabe',k,lo,hi)
    if k=='dash':  # a cabeça da arrancada fica onde está a cabeça da corrida, para emendar sem pulo
        rr=5 if fl else 4;Sa=np.array(sheet)[rr*CH:(rr+1)*CH,:,3]>0;hs=[]
        for c in range(15):
            cl=Sa[:,c*CW:(c+1)*CW];ys,xs=np.where(cl)
            if len(ys):h=ys.max()-ys.min();hs.append(xs[ys<ys.min()+h*.25].mean())
        OFF[0]=int(round(np.mean(hs)-56))
    RUNOFF[k]=OFF[0]
    for c,f in enumerate(fr):place(f,c,r,0,fl=='flip')   # todos os quadros com os pés na mesma linha do chão
    info[k+('L' if fl else '')]=len(fr)
# poses paradas para direita/esquerda/costas: quadro da caminhada com as pernas mais juntas
def legsw(f):al=f[...,3]>0;b=al[int(f.shape[0]*.85):];xs=np.where(b.any(0))[0];return xs.max()-xs.min()
CUR[0]=1.0;OFF[0]=0;ANCH[0]='torso'
for c,k,i in [(8,'walkR',7),(9,'walkL',7),(10,'walkU',0)]:place(F[k][i],c,8,0);print('parado',k,i)
# respiração de frente: um quadro limpo (idle 0) com o tronco descendo 0–2 px, sem os ruídos dos 8 quadros originais
CUR[0]=RS['idle'];ANCH[0]='torso'
tmp=sheet.copy();place(F['idle'][0],0,8,0);base=np.array(sheet.crop((0,8*CH,CW,9*CH)))
ys=np.where(base[...,3].any(1))[0];top,bot=ys.min(),ys.max();cut=top+int((bot-top)*.58)
for c,off in enumerate([0,0,1,1,2,2,1,1]):
    cell=base.copy()
    if off:
        up=base[:cut].copy();cell[:cut]=0;cell[off:cut+off]=np.where(up[...,3:4]>0,up,cell[off:cut+off])
    sheet.paste(Image.fromarray(cell),(c*CW,8*CH))
sheet.save('assets/agent_sheet.png',optimize=True)
from PIL import ImageEnhance
rgb=ImageEnhance.Color(sheet.convert('RGB')).enhance(.35);rgb=ImageEnhance.Brightness(rgb).enhance(.9);g=rgb.convert('RGBA');g.putalpha(sheet.getchannel('A'));g.save('assets/agent_sheet_gray.png',optimize=True)
print(info,sheet.size)
bg=Image.new('RGBA',sheet.size,(170,150,120,255));bg.alpha_composite(sheet)
from PIL import ImageDraw
d=ImageDraw.Draw(bg)
for r in range(len(ROWS)):d.line([(0,r*CH+BASE),(sheet.width,r*CH+BASE)],fill=(255,0,0))
bg.resize((sheet.width//2,sheet.height//2)).convert('RGB').save(SC+'sheet_final.png')
