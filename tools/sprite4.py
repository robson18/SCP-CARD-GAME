# Recorta a folha nova do agente (4 direções × [parado + 3 passos]) e monta a folha do jogo (células 112×150).
# Fundo xadrez removido por preenchimento a partir das bordas; frestas entre as pernas também; borda clara (halo) limpa.
import numpy as np,json,sys
from PIL import Image
from scipy import ndimage as nd
SRC='raw/agent4.png';CW,CH=112,150;BASE=145;TARGET_H=136
a=np.array(Image.open(SRC).convert('RGB')).astype(int)
L=a.max(2);mn=a.min(2);sat=L-mn
light=(mn>200)&(sat<22);light[:115]=True
lab,n=nd.label(light);border=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
bg=np.isin(lab,list(border))
fg=~bg
fl,fn=nd.label(fg);sizes=nd.sum(fg,fl,range(1,fn+1));boxes=nd.find_objects(fl)
objs=[i+1 for i,s in enumerate(sizes) if s>3000]
# ordena em linhas (y) e colunas (x)
objs.sort(key=lambda i:(round(boxes[i-1][0].start/200),boxes[i-1][1].start))
assert len(objs)==16
frames=[]
for i in objs:
    sl=boxes[i-1];y0,y1,x0,x1=sl[0].start,sl[0].stop,sl[1].start,sl[1].stop
    m=(fl[y0:y1,x0:x1]==i)
    # buracos claros fechados: na metade de baixo (frestas entre as pernas) viram fundo; em cima (letras SCP, olhos) ficam
    hole=nd.binary_fill_holes(m)&~m
    sub=a[y0:y1,x0:x1];h=y1-y0
    hl,hn=nd.label(hole|((light[y0:y1,x0:x1])&m))
    for j,s2 in enumerate(nd.find_objects(hl)):
        r=(hl[s2]==j+1);cy=(s2[0].start+s2[0].stop)/2/h
        pix=sub[s2][r]
        if cy>.62 and pix.min(1).mean()>228 and (pix.max(1)-pix.min(1)).mean()<20:m[s2][r]=False
    m=nd.binary_fill_holes(m)|m if False else m
    # halo: pixels de borda claros e sem cor (mistura com o xadrez) saem
    for _ in range(3):
        edge=m&~nd.binary_erosion(m)
        Ls=sub.max(2);Ss=Ls-sub.min(2)
        kill=edge&(sub.min(2)>120)&(Ss<30)
        if not kill.any():break
        m&=~kill
    frames.append((sub.copy(),m.copy()))
# escala única (mantém o sobe-e-desce do passo); a altura do quadro parado de frente vira TARGET_H
hs=[f[1].any(1).nonzero()[0] for f in frames]
stand_h=hs[0][-1]-hs[0][0]+1;S=TARGET_H/stand_h
def shrink(sub,m):
    h,w=m.shape;nw,nh=max(1,round(w*S)),max(1,round(h*S))
    rgba=np.dstack([sub*m[...,None],m*255]).astype(np.float32)
    im=Image.fromarray(np.dstack([sub,m*255]).astype(np.uint8),'RGBA')
    # média com alfa pré-multiplicado
    pm=np.dstack([sub*m[...,None],m]).astype(np.float32)
    big=Image.fromarray((pm[...,:3]).clip(0,255).astype(np.uint8));al=Image.fromarray((m*255).astype(np.uint8))
    rs=lambda I:np.array(I.resize((nw,nh),Image.LANCZOS)).astype(np.float32)
    col=np.stack([rs(Image.fromarray((pm[...,c]).astype(np.uint8))) for c in range(3)],-1);A=rs(al)/255
    out=np.zeros((nh,nw,4),np.uint8);on=A>.5
    out[...,:3]=np.where(on[...,None],(col/np.maximum(A[...,None],1e-3)).clip(0,255),0).astype(np.uint8);out[...,3]=on*255
    # contorno escuro de 1 px onde a borda ficou clara demais
    o=out[...,3]>0;ed=o&~nd.binary_erosion(o)
    lum=out[...,:3].max(2)
    dark=ed&(lum>90);out[dark,:3]=(out[dark,:3]*.45).astype(np.uint8)
    # fios claros e soltos perto da borda (resto do xadrez): escurecem
    near=o&~nd.binary_erosion(o,iterations=3);mnc=out[...,:3].min(2);sc=out[...,:3].max(2)-mnc
    stray=near&(mnc>120)&(sc<40);out[stray,:3]=(out[stray,:3]*.35).astype(np.uint8)
    # topo do cabelo (15% de cima): fios cinza-claros soltos viram cabelo escuro
    ys=o.any(1).nonzero()[0];t0=ys[0];t1=t0+int((ys[-1]-t0)*.15)
    top=np.zeros_like(o);top[t0:t1+1]=True
    st2=top&o&(mnc>95)&(sc<45);out[st2,:3]=(out[st2,:3]*.4).astype(np.uint8)
    return out
small=[shrink(*f) for f in frames]
# âncora: pés no chão (base) e centro do tronco (linhas 30–60% da altura) fixo
def anchor(o):
    al=o[...,3]>0;ys=al.any(1).nonzero()[0];top,bot=ys[0],ys[-1];h=bot-top
    band=al[top+int(h*.30):top+int(h*.60)];xs=band.nonzero()[1];return bot,xs.mean()
cells={}
for k,o in enumerate(small):
    bot,cx=anchor(o);cell=np.zeros((CH,CW,4),np.uint8)
    dy=BASE-bot;dx=round(CW/2-cx)
    h,w=o.shape[:2]
    for y in range(h):
        yy=y+dy
        if 0<=yy<CH:
            x0=dx;xs0=max(0,-x0);xs1=min(w,CW-x0)
            if xs1>xs0:
                seg=o[y,xs0:xs1];dst=cell[yy,x0+xs0:x0+xs1];mm=seg[...,3]>0;dst[mm]=seg[mm]
    cells[k]=cell
# k = linha*4 + coluna; linhas da folha nova: 0 frente, 1 costas, 2 esquerda, 3 direita; coluna 0 = parado
DIR={'down':0,'up':1,'left':2,'right':3}
def C(d,c):return cells[DIR[d]*4+c]
# ciclo de passo: parado, passo1, passo2, passo3 (sequência de 4 quadros)
CYC=json.loads(sys.argv[1]) if len(sys.argv)>1 else [1,0,3,0]
sheet=np.zeros((1800,1792,4),np.uint8)
def put(r,c,img):sheet[r*CH:(r+1)*CH,c*CW:(c+1)*CW]=img
order={'right':0,'left':1,'down':2,'up':3}
for d,r in order.items():
    for c in range(12):put(r,c,C(d,CYC[(c*len(CYC))//12]))       # andar: 12 quadros
    for c in range(16):put(4+r,c,C(d,CYC[(c*len(CYC))//16]))     # correr: mesmo ciclo
for c in range(8):put(8,c,C('down',0))                           # parado de frente (sem respiração falsa)
put(8,8,C('right',0));put(8,9,C('left',0));put(8,10,C('up',0))
for c in range(8):put(9,c,C('up',0))                             # interagir: de costas, parado
for c in range(7):put(10,c,C('right',CYC[(c*len(CYC))//7]));put(11,c,C('left',CYC[(c*len(CYC))//7]))
Image.fromarray(sheet,'RGBA').save('assets/agent_sheet.webp','WEBP',lossless=True)
g=sheet.copy();lum=(g[...,:3].astype(float)@[.3,.59,.11]);g[...,:3]=np.clip(lum*.85+20,0,255)[...,None].astype(np.uint8);Image.fromarray(g,'RGBA').save('assets/agent_sheet_gray.webp','WEBP',lossless=True)
# prévia
pv=Image.new('RGBA',(CW*4*2,CH*4*2),(60,70,80,255))
for k in range(16):
    t=Image.fromarray(cells[k]).resize((CW*2,CH*2),Image.NEAREST);pv.alpha_composite(t,((k%4)*CW*2,(k//4)*CH*2))
pv.save(sys.argv[2] if len(sys.argv)>2 else 'raw/agent4_preview.png')
print('ok scale',round(S,3))
