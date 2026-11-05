# Preenchimento por exemplos (Criminisi simplificado): apaga uma área da arte copiando blocos parecidos da vizinhança.
import numpy as np
from numpy.lib.stride_tricks import sliding_window_view as swv
def inpaint(img,mask,P=9,search=70,exclude=None):
    img=img.astype(np.float32).copy();known=~mask.copy();H,W=mask.shape;r=P//2
    excl=exclude if exclude is not None else np.zeros_like(mask)
    ys,xs=np.where(mask);y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max()
    sy0,sy1=max(r,y0-search),min(H-r-1,y1+search);sx0,sx1=max(r,x0-search),min(W-r-1,x1+search)
    reg=img[sy0-r:sy1+r+1,sx0-r:sx1+r+1];rk=known[sy0-r:sy1+r+1,sx0-r:sx1+r+1]&~excl[sy0-r:sy1+r+1,sx0-r:sx1+r+1]
    win=swv(reg,(P,P),axis=(0,1))            # (ny,nx,3,P,P)
    okwin=swv(rk.astype(np.uint8),(P,P)).min(axis=(2,3))>0   # blocos de origem totalmente conhecidos
    it=0
    while (~known).any():
        it+=1
        # borda da área que falta
        from scipy.ndimage import binary_dilation
        front=(~known)&binary_dilation(known)
        fy,fx=np.where(front)
        # prioridade: mais pixels conhecidos ao redor
        best=None;bc=-1
        for y,x in zip(fy[::3],fx[::3]):
            c=known[max(0,y-r):y+r+1,max(0,x-r):x+r+1].sum()
            if c>bc:bc=c;best=(y,x)
        y,x=best;y=min(max(y,r),H-r-1);x=min(max(x,r),W-r-1)
        T=img[y-r:y+r+1,x-r:x+r+1];K=known[y-r:y+r+1,x-r:x+r+1]
        Tt=np.transpose(T,(2,0,1))
        d=((win-Tt[None,None])**2*K[None,None,None]).sum(axis=(2,3,4))
        d[~okwin]=np.inf
        iy,ix=np.unravel_index(np.argmin(d),d.shape)
        S=reg[iy:iy+P,ix:ix+P]
        fill=~K
        T[fill]=S[fill];K[fill]=True
        img[y-r:y+r+1,x-r:x+r+1]=T;known[y-r:y+r+1,x-r:x+r+1]=K
    return img.clip(0,255).astype(np.uint8)
