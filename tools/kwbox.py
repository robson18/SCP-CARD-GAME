# acha a área do texto de habilidade (à direita da divisória escura do ícone) em cada arte de carta
import json,glob,os
from PIL import Image
out={}
dark=lambda p:sum(p)<200
beige=lambda p:p[0]>170 and p[1]>110 and p[0]-p[2]>30
for f in sorted(glob.glob('assets/card_*.webp')):
    k=os.path.basename(f)[5:-5];im=Image.open(f).convert('RGB');W,H=im.size;px=im.load()
    best=(0,0,0)
    for x in range(140,176):
        y=int(H*.62)
        while y<H*.97:
            if dark(px[x,y]):
                y0=y
                while y<H and dark(px[x,y]):y+=1
                if y-y0>best[2]-best[1]:best=(x,y0,y)
            y+=1
    xd,y0,y1=best;mid=(y0+y1)//2
    # topo/fundo da caixa bege: estende enquanto a coluna logo à direita for bege
    xs=xd+12
    t=y0
    while t>0 and (beige(px[xs,t-1]) or beige(px[xs+20,t-1])):t-=1
    b=y1
    while b<H-1 and (beige(px[xs,b+1]) or beige(px[xs+20,b+1])):b+=1
    xr=int(W*.97)
    while xr>W*.6 and not beige(px[xr,mid]):xr-=1
    x0=xd+5
    # agora a caixa cobre também o ícone: começa na borda esquerda da caixa bege
    yy=t+6;xl=12
    while xl<xd and not beige(px[xl,yy]):xl+=1
    x0=xl+2
    cs=[px[x,y] for x in range(x0+4,xr-4,3) for y in range(t+3,b-3,3) if beige(px[x,y])];cs.sort(key=sum);c=cs[len(cs)*2//3]
    t=max(0,t-5)
    xi=xd+5  # só texto, mantendo o ícone (habilidades exclusivas)
    out[k]=['#%02x%02x%02x'%c,round(x0/W*100,2),round(t/H*100,2),round((xr-x0)/W*100,2),round((b-t)/H*100,2),round(xi/W*100,2),round((xr-xi)/W*100,2)]
    print(k,(xd,y0,y1),(x0,t,xr,b))
json.dump(out,open('assets/kwbox.json','w'))
