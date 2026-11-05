# Olhos fechados: acha os olhos em cada quadro (pixels frios/cinza dentro do rosto) e pinta pálpebra fechada
import numpy as np
from scipy import ndimage as nd
def eyes(cell):
    c=cell[...,:3].astype(int);al=cell[...,3]>0;r,g,b=c[...,0],c[...,1],c[...,2]
    skin=al&(r>165)&(g>105)&(r-b>45)
    ys=al.any(1).nonzero()[0];top,bot=ys[0],ys[-1];H=bot-top
    sk=skin.copy();sk[top+int(H*.5):]=False
    if sk.sum()<30:return []
    sy,sx=sk.nonzero();fy0,fy1,fx0,fx1=sy.min(),sy.max(),sx.min(),sx.max()
    cool=al&~skin&(b>=r-6)&((c.max(2)-c.min(2))<60)
    reg=np.zeros_like(al);reg[fy0:fy1+1,fx0:fx1+1]=True
    # só a faixa do meio do rosto
    reg[:fy0+int((fy1-fy0)*.25)]=False;reg[fy0+int((fy1-fy0)*.75):]=False
    cand=cool&reg
    lab,n=nd.label(cand,structure=np.ones((3,3)))
    out=[]
    for i,sl in enumerate(nd.find_objects(lab)):
        m=lab[sl]==i+1
        if m.sum()<6:continue
        y0,y1,x0,x1=sl[0].start,sl[0].stop,sl[1].start,sl[1].stop
        if (y1-y0)<3:continue
        out.append((y0,y1,x0,x1))
    return out
def close(cell,boxes):
    o=cell.copy();c=o[...,:3].astype(int);al=o[...,3]>0;r,g,b=c[...,0],c[...,1],c[...,2]
    skin=al&(r>165)&(g>105)&(r-b>45)
    for (y0,y1,x0,x1) in boxes:
        Y0,Y1,X0,X1=y0-1,y1+1,x0-1,x1+1
        # cor de pele: mediana da pele logo abaixo/ao lado
        ring=skin[max(0,Y0-3):Y1+4,max(0,X0-3):X1+4];pc=o[max(0,Y0-3):Y1+4,max(0,X0-3):X1+4,:3][ring]
        if len(pc)<4:continue
        sc=np.median(pc,0).astype(np.uint8);shade=(sc*.86).astype(np.uint8)
        for y in range(Y0,Y1):
            for x in range(X0,X1):
                if o[y,x,3]==0:continue
                cc=o[y,x,:3].astype(int)
                hairish=(cc[0]-cc[2]>8) and cc.max()<120   # cabelo/sobrancelha escuros: mantém
                if hairish and y<y0+1:continue
                o[y,x,:3]=sc
        # pálpebra: linha escura curva no terço de baixo do olho, sombra acima
        ly=y0+int((y1-y0)*.62);w=X1-X0
        for x in range(X0,X1):
            t=(x-X0)/max(1,w-1);yy=ly-(1 if (t<.12 or t>.88) else 0)
            if o[yy,x,3]:o[yy,x,:3]=(42,28,26)
            if o[yy-1,x,3] and .15<t<.85:o[yy-1,x,:3]=shade
    return o
