# Folha do agente v2: ciclo de passo com as duas pernas (pernas espelhadas na vista de frente/costas), balanço do corpo,
# respiração parado nas 4 direções, inclinação na corrida e piscar de olhos (3 folhas: aberto, meio, fechado).
import numpy as np,sys
from PIL import Image
sys.argv=[sys.argv[0]]
exec(open('tools/sprite4.py').read().split("# k = linha*4 + coluna")[0])   # gera cells[0..15] limpos e alinhados
CW,CH=112,150
DIR={'down':0,'up':1,'left':2,'right':3}
base={k:cells[k] for k in range(16)}
# ---------- olhos: caixa no quadro parado de cada direção; nos outros quadros acha por comparação ----------
EYE={'down':[(41,50,52,58),(60,50,70,58)],'left':[(36,46,46,55),(30,51,34,54)],'right':[(67,45,77,55)]}  # x0,y0,x1,y1 (x1/y1 exclusivo)
PATCH={'down':(36,44,74,60),'left':(30,40,52,58),'right':(62,40,82,58)}
def offset(ref,img,box):
    x0,y0,x1,y1=box;R=ref[y0:y1,x0:x1].astype(int);best=(1e18,0,0)
    for dy in range(-6,7):
        for dx in range(-5,6):
            T=img[y0+dy:y1+dy,x0+dx:x1+dx].astype(int)
            if T.shape!=R.shape:continue
            m=(R[...,3]>0)|(T[...,3]>0);d=((R[...,:3]-T[...,:3])**2).sum(2)[m].sum()+((R[...,3]!=T[...,3]).sum()*4000)
            if d<best[0]:best=(d,dx,dy)
    return best[1],best[2]
def skin_of(c):
    r,g,b=c[...,0].astype(int),c[...,1].astype(int),c[...,2].astype(int);return (c[...,3]>0)&(r>165)&(g>105)&(r-b>45)
def lid(cell,boxes,stage):
    o=cell.copy();sk=skin_of(o)
    for (x0,y0,x1,y1) in boxes:
        pc=o[y1:y1+3,x0:x1,:3][sk[y1:y1+3,x0:x1]]
        if len(pc)<3:pc=o[...,:3][sk]
        sc=np.median(pc,0);shade=(sc*.82).astype(np.uint8);sc=sc.astype(np.uint8);LASH=np.array([38,26,24],np.uint8)
        h=y1-y0;w=x1-x0
        # restos do olho (cinza/branco) logo em volta da caixa também viram pele
        for y in range(y0-1,y1+1):
            for x in range(x0-2,x1+2):
                if (x0<=x<x1 and y0<=y<y1) or not o[y,x,3]:continue
                cc=o[y,x,:3].astype(int)
                if cc[2]>=cc[0]-6 and cc.max()-cc.min()<60 and cc.max()>70 and stage==2:o[y,x,:3]=sc
        if w<=4:   # brilho do olho de trás (vista de lado): só some quando fecha
            if stage==2:
                for y in range(y0,y1):
                    for x in range(x0,x1):
                        cc=o[y,x,:3].astype(int)
                        if o[y,x,3] and cc[2]>=cc[0]-6 and cc.max()>70:o[y,x,:3]=sc
            continue
        if stage==2:   # fechado: pele + linha curva da pálpebra no terço de baixo
            for y in range(y0,y1):
                for x in range(x0,x1):
                    if o[y,x,3]:o[y,x,:3]=sc
            ly=y0+int(h*.6)
            for x in range(x0,x1):
                t=(x-x0)/max(1,w-1);yy=ly-(1 if (t<.15 or t>.85) else 0)
                o[yy,x,:3]=LASH
                if .2<t<.8:o[yy-1,x,:3]=shade
        else:          # meio: pálpebra cobre a metade de cima
            half=y0+max(2,h//2)
            for y in range(y0+1,half):
                for x in range(x0,x1):
                    if o[y,x,3]:o[y,x,:3]=shade if y<half-1 else sc
            for x in range(x0,x1):o[half,x,:3]=LASH
    return o
sets={0:dict(base),1:{},2:{}}
for d in ['down','left','right']:
    k0=DIR[d]*4;ref=base[k0]
    for c in range(4):
        k=k0+c;dx,dy=(0,0) if c==0 else offset(ref,base[k],PATCH[d])
        bx=[(x0+dx,y0+dy,x1+dx,y1+dy) for (x0,y0,x1,y1) in EYE[d]]
        sets[1][k]=lid(base[k],bx,1);sets[2][k]=lid(base[k],bx,2)
for c in range(4):sets[1][4+c]=base[4+c];sets[2][4+c]=base[4+c]
# ---------- transformações ----------
def shift(img,dx=0,dy=0):
    o=np.zeros_like(img);h,w=img.shape[:2]
    ys=slice(max(0,dy),min(h,h+dy));yd=slice(max(0,-dy),min(h,h-dy));xs=slice(max(0,dx),min(w,w+dx));xd=slice(max(0,-dx),min(w,w-dx))
    o[ys,xs]=img[yd,xd];return o
def mirror_legs(img,y0=112):
    o=img.copy();leg=img[y0:,::-1].copy();o[y0:]=0;o[y0:]=leg;return o   # eixo do corpo está no centro da célula
def upper(img,dy,waist=100):   # mexe só da cintura para cima (respiração)
    o=img.copy();top=img[:waist].copy();o[:waist]=0;o[:waist]=shift(top,0,dy)[:waist]
    # costura: a linha da cintura recebe o que estava acima
    if dy>0:
        m=top[waist-dy:waist][...,3]>0;seg=o[waist:waist+dy];seg[m]=top[waist-dy:waist][m]
    return o
def lean(img,amt,face):
    # corrida de lado: inclina o corpo para a frente (cabeça mais à frente que os pés)
    o=np.zeros_like(img);s=1 if face=='right' else -1
    for y in range(CH):
        k=int(round(amt*max(0,(132-y))/122))*s
        o[y]=shift(img[y:y+1],k,0)[0]
    return o
BOB={0:0,1:0,2:-1,3:1}       # vista de frente/costas: sobe no meio do passo, desce no apoio
BOBS={0:-1,1:0,2:1,3:0}      # de lado: passagem em cima, passada larga embaixo
def walk_seq(S,d,run=False):
    k0=DIR[d]*4;out=[]
    if d in('down','up'):
        keys=[(0,0),(1,0),(2,0),(3,0),(0,1),(1,1),(2,1),(3,1)]   # (pose, espelhado)
        bob=BOB
    else:
        keys=[(0,0),(1,0),(2,0),(3,0),(0,0),(1,0),(2,0),(3,0)];bob=BOBS
    for i in range(16):
        p,mir=keys[i//2];img=S[k0+p]
        if mir:img=mirror_legs(img)
        dy=bob[p]*(2 if run else 1)
        if run and i%2==1:dy=int(np.sign(dy)) if dy else 0   # meio-termo entre poses: balanço mais suave
        if run and d in('left','right'):img=lean(img,3,d)
        out.append(shift(img,0,dy))
    return out
def idle_seq(S,d):
    k=DIR[d]*4;out=[]
    # 16 quadros: inspira (sobe 1 px), segura, solta
    prof=[0,0,0,0,-1,-1,-1,-1,-1,-1,0,0,0,0,0,0]
    for i in range(16):out.append(upper(S[k],prof[i]) if prof[i] else S[k].copy())
    return out
ROWS=15
def build(S):
    sheet=np.zeros((ROWS*CH,16*CW,4),np.uint8)
    def put(r,c,img):sheet[r*CH:(r+1)*CH,c*CW:(c+1)*CW]=img
    for d,r in {'right':0,'left':1,'down':2,'up':3}.items():
        for c,img in enumerate(walk_seq(S,d)):put(r,c,img)
        for c,img in enumerate(walk_seq(S,d,True)):put(4+r,c,img)
    for c,img in enumerate(idle_seq(S,'down')):put(8,c,img)
    for c,img in enumerate(idle_seq(S,'up')[:8]):put(9,c,img)          # interagir: de costas
    rs=walk_seq(S,'right',True);ls=walk_seq(S,'left',True)
    for c in range(7):put(10,c,lean(rs[(c*2)%16],2,'right'));put(11,c,lean(ls[(c*2)%16],2,'left'))
    for r,d in [(12,'right'),(13,'left'),(14,'up')]:
        for c,img in enumerate(idle_seq(S,d)):put(r,c,img)
    return sheet
names={0:'agent_sheet',1:'agent_sheet_b1',2:'agent_sheet_b2'}
for s,n in names.items():
    sh=build(sets[s]);Image.fromarray(sh,'RGBA').save(f'assets/{n}.webp','WEBP',lossless=True)
    if s==0:
        g=sh.copy();lum=(g[...,:3].astype(float)@[.3,.59,.11]);g[...,:3]=np.clip(lum*.85+20,0,255)[...,None].astype(np.uint8);Image.fromarray(g,'RGBA').save('assets/agent_sheet_gray.webp','WEBP',lossless=True)
np.save('/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/sets.npy',np.stack([np.stack([sets[s][k] for k in range(16)]) for s in range(3)]))
print('ok')
