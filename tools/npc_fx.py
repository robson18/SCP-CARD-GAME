from PIL import Image
import numpy as np,cv2
from scipy import ndimage as ndi
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/'
im=np.array(Image.open('assets/lab.webp').convert('RGB'));a=im.astype(int)
def layer(x0,y0,x1,y1,keepfn,name,grow=1):
    sub=a[y0:y1,x0:x1];m=keepfn(sub)
    m=ndi.binary_closing(m,iterations=2)|m;m=ndi.binary_fill_holes(m)
    l,k=ndi.label(m);sz=ndi.sum(m,l,range(1,k+1));m=np.isin(l,[i+1 for i,s in enumerate(sz) if s>=0.05*max(sz)])
    m=ndi.binary_dilation(m,iterations=grow)
    rgba=np.dstack([sub.astype(np.uint8),(m*255).astype(np.uint8)])
    Image.fromarray(rgba).save('assets/'+name+'.png');return m
r,g,b=None,None,None
def head_keep(s):
    R,G,B=s[...,0],s[...,1],s[...,2];L=s.max(2);sat=L-s.min(2)
    wall=(sat<34)&(L>55)&(L<150)
    h,w=s.shape[:2];yy,xx=np.mgrid[0:h,0:w]
    chair=(R<150)&(R>G+15)&(R>=B)&(L<150)&(yy>=50)&((xx<12)|(xx>58))
    bubble=(xx>=44)&(yy<20)
    return ~wall&~chair&~bubble
mH=layer(690,396,760,474,head_keep,'npc_head',1)
# base sem a cabeça (para ela poder se mexer)
full=np.zeros(im.shape[:2],np.uint8);full[396:474,690:760]=(ndi.binary_dilation(mH,iterations=2)*255).astype(np.uint8)
base=cv2.inpaint(im,full,5,cv2.INPAINT_TELEA)
Image.fromarray(base).save('assets/lab_base.webp',quality=92)
Image.fromarray(np.array(Image.open('assets/npc_head.png'))).resize((280,312),Image.NEAREST).save(S+'npc_head_z.png')
Image.fromarray(base[380:520,660:800]).resize((560,560),Image.NEAREST).save(S+'npc_base_z.png')
