# Recorta a folha de animações da pesquisadora (duelo), tira o fundo e a cadeira, alinha e escala para a mesa nova.
import numpy as np,json
from PIL import Image
from scipy import ndimage as nd
SP='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/'
a=np.array(Image.open('raw/pes_duel_sheet.png').convert('RGB')).astype(int)
L=a.max(2);sat=L-a.min(2)
# faixas (y0,y1,x0,x1,nome,n quadros esperados)
ROWS=[(36,232,12,1528,'idle',8),(280,451,12,632,'blink',4),(280,451,652,1528,'look',5),(502,684,12,1528,'play',9),(820,980,12,1028,'react',7),(820,980,1046,1528,'extra',3)]
def split(y0,y1,x0,x1,n):
    fg=(L[y0:y1,x0:x1]>34);fg[:,:3]=False;fg[:,-3:]=False
    col=fg.sum(0);on=col>6
    segs=[];i=0
    while i<len(on):
        if on[i]:
            j=i
            while j<len(on) and on[j]:j+=1
            segs.append([i,j]);i=j
        else:i+=1
    # junta pedaços muito próximos e fica com os n maiores
    m=[]
    for s in segs:
        if m and s[0]-m[-1][1]<6:m[-1][1]=s[1]
        else:m.append(s)
    m=[s for s in m if s[1]-s[0]>40]
    return [(x0+s[0],x0+s[1]) for s in m]
frames=[];names=[]
for (y0,y1,x0,x1,nm,n) in ROWS:
    cols=split(y0,y1,x0,x1,n) if nm!='extra' else [(1063,1206),(1208,1353),(1364,1521)];print(nm,len(cols),cols)
    for k,(c0,c1) in enumerate(cols):
        sub=a[y0:y1,c0-2:c1+2];Ls=sub.max(2);Ss=Ls-sub.min(2)
        fg=Ls>34
        # fica com a pessoa E a cadeira (só o fundo escuro da folha sai)
        fg=(Ls>21)|(Ss>14)
        lab,_=nd.label(~fg);edge=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
        keep=~np.isin(lab,list(edge));keep=nd.binary_fill_holes(nd.binary_closing(keep,iterations=2))
        keep=nd.binary_opening(keep,iterations=1)
        lab2,n2=nd.label(keep);sz=nd.sum(keep,lab2,range(1,n2+1));keep=np.isin(lab2,[i+1 for i,s in enumerate(sz) if s>800])
        # descasca a sombra escura da folha (halo) ligada ao lado de fora
        haze=keep&(Ls<40)&(Ss<20)
        for _ in range(10):
            out=~keep;edge=haze&nd.binary_dilation(out)
            if not edge.any():break
            keep&=~edge;haze&=~edge
        keep=nd.binary_opening(keep,iterations=1)
        lab5,n5=nd.label(keep);sz5=nd.sum(keep,lab5,range(1,n5+1));keep=np.isin(lab5,[i+1 for i,s in enumerate(sz5) if s>800])
        ring=nd.binary_dilation(keep)&~keep
        sub=sub.copy();sub[ring]=(14,10,12)
        ring=nd.binary_dilation(keep)&~keep
        m=keep|ring
        thin=nd.binary_opening(m,structure=np.ones((5,1)));m=m&(thin|nd.binary_dilation(thin,iterations=1))
        lab4,n4=nd.label(m);sz4=nd.sum(m,lab4,range(1,n4+1));m=np.isin(lab4,[i+1 for i,s in enumerate(sz4) if s>800])
        rgba=np.dstack([sub,m*255]).astype(np.uint8)
        frames.append(rgba);names.append(f'{nm}{k}')
np.save(SP+'pesf.npy',np.array(frames,dtype=object),allow_pickle=True)
json.dump(names,open(SP+'pesn.json','w'))
# prévia
W=sum(f.shape[1]+4 for f in frames[:12]);
pv=Image.new('RGBA',(1600,900),(60,140,70,255));x=y=0;rh=0
for f in frames:
    im=Image.fromarray(f)
    if x+im.width>1600:x=0;y+=rh+4;rh=0
    pv.alpha_composite(im,(x,y));x+=im.width+4;rh=max(rh,im.height)
pv.save(SP+'pesprev.png')
