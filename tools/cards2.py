from PIL import Image
import numpy as np
from scipy import ndimage as ndi
RAW='raw/';OUT='assets/'
def card(name,out):
    im=Image.open(RAW+name+'.png').convert('RGB');a=np.array(im).astype(int)
    dark=(a.sum(2)<48);lab,n=ndi.label(dark)
    border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    bg=np.isin(lab,list(border));bg=ndi.binary_dilation(bg,iterations=1)&dark
    alpha=(~bg).astype(np.uint8)*255;ys,xs=np.where(alpha>0)
    box=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
    t=Image.fromarray(np.dstack([a.astype(np.uint8),alpha]),'RGBA').crop(box).resize((560,737),Image.LANCZOS)
    t.save(OUT+out,'WEBP',quality=90,method=6);print(name,box,t.size)
    # cor média da moldura (borda esquerda, meio da altura)
    q=np.array(t.convert('RGB'))[300:400,6:16].reshape(-1,3);print('  frame',q.mean(0).astype(int))
for n in ['158','088','138','119','075','072','082','054','060','008']:card('c'+n,'card_%s.webp'%n)
