from PIL import Image
import numpy as np
from scipy import ndimage as ndi
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/'
a=np.array(Image.open('assets/asset05.png').convert('RGB')).astype(int)
r,g,b=a[...,0],a[...,1],a[...,2];L=a.max(2);sat=L-a.min(2)
gray=(sat<26)&(L>58)&(L<175)&~((g>r+6)&(g>b))
yellow=(r>150)&(g>110)&(b<110)&(r-b>60)
m=gray|yellow
m=ndi.binary_opening(m,iterations=1)
m=ndi.binary_closing(m,iterations=3)
lab,n=ndi.label(m);keep=lab[500,805]
m=lab==keep
m=ndi.binary_fill_holes(m)
np.save(S+'road.npy',m)
vis=a.astype(float);vis[m]=vis[m]*.4+np.array([0,255,90])*.6
Image.fromarray(vis.astype(np.uint8)).save(S+'road.png');print(m.mean())
