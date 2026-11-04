import asyncio,json
from playwright.async_api import async_playwright
from PIL import Image
import numpy as np
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(800)
        m=await pg.evaluate("(()=>{const d=SC.map._dbg(),o=[];for(let y=0;y<941;y+=3){let r='';for(let x=0;x<1672;x+=3)r+=d.okPos(x,y)?'1':'0';o.push(r)}return o})()")
        l=await pg.evaluate("(()=>{const d=SC.lab._dbg(),o=[];for(let y=0;y<1086;y+=3){let r='';for(let x=0;x<1448;x+=3)r+=d.free(x,y)?'1':'0';o.push(r)}return o})()")
        e=await pg.evaluate("(()=>{const d=SC.eng._dbg(),o=[];for(let y=0;y<1024;y+=3){let r='';for(let x=0;x<1536;x+=3)r+=d.free(x,y)?'1':'0';o.push(r)}return o})()")
        await b.close()
    for name,grid,img in[('eng',e,'assets/eng_room.webp')]:
        g=np.array([[c=='1' for c in r] for r in grid]);im=Image.open(img).convert('RGB');a=np.array(im).astype(float)
        big=np.kron(g,np.ones((3,3),bool))[:a.shape[0],:a.shape[1]]
        a[big]=a[big]*.45+np.array([0,255,90])*.55
        Image.fromarray(a.astype(np.uint8)).save(S+f'reach_{name}.png')
asyncio.run(main())
