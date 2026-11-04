from PIL import Image
import numpy as np,json
from scipy import ndimage as ndi
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/'
im=np.array(Image.open('raw/eng_room.png').convert('RGB'));A=im.astype(int);L=A.max(2)
# nome: caixa (x0,y0,x1,y1), semente (x,y) dentro do personagem
W={'w930':((880,245,1000,365),(925,300)),'w560':((515,330,610,430),(560,380)),'w485':((440,680,535,795),(485,740)),'w960':((910,700,1010,815),(955,760))}
B={'gantry':((320,195,395,275),(350,240)),'robotb':((282,355,345,465),(315,405)),'topdesk':((495,165,560,235),(520,195)),'bench':((1195,205,1290,330),(1240,260)),
 'cl':((575,485,660,575),(612,525)),'cr':((895,480,975,575),(930,520)),'weldw':((1230,395,1300,500),(1262,440)),'cart':((285,545,345,665),(320,600)),
 'bl':((245,760,305,850),(272,800)),'br':((1215,770,1275,855),(1243,805)),'boss':((722,365,825,490),(770,430))}
def seg(box,seed,tight=False):
    x0,y0,x1,y1=box;sub=L[y0:y1,x0:x1]
    dark=sub<48
    d=ndi.binary_closing(dark,iterations=1)|dark
    f=ndi.binary_fill_holes(d)
    lab,n=ndi.label(f);k=lab[seed[1]-y0,seed[0]-x0]
    if k==0:
        # semente caiu em contorno aberto: pega maior componente
        sz=ndi.sum(f,lab,range(1,n+1));k=int(np.argmax(sz))+1
    m=lab==k
    m=ndi.binary_dilation(m,iterations=1)&(ndi.binary_dilation(m,iterations=1))
    return m
out={};masks={}
sheet=Image.new('RGBA',(1536,1024),(0,0,0,0))
for name,(box,seed) in list(W.items())+list(B.items()):
    m=seg(box,seed);x0,y0,x1,y1=box
    rgba=np.zeros((y1-y0,x1-x0,4),np.uint8);rgba[...,:3]=im[y0:y1,x0:x1];rgba[...,3]=m*255
    t=Image.fromarray(rgba);bb=t.getbbox();t=t.crop(bb)
    t.save(f'assets/ea_{name}.png');out[name]=[x0+bb[0],y0+bb[1],t.width,t.height];masks[name]=(box,m)
    sheet.alpha_composite(t,(x0+bb[0],y0+bb[1]))
json.dump(out,open('assets/eng_actors.json','w'))
vis=Image.new('RGBA',(1536,1024),(255,0,255,255));vis.alpha_composite(sheet);vis.convert('RGB').save(S+'actors_vis.png')
print(out)
