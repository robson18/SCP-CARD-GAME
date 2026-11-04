import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(700)
        r=await pg.evaluate("""(()=>{const d=SC.eng._dbg(),saved=ENGW.splice(0);const bad=[];
         for(const w of saved){for(let k=0;k<w.pts.length;k++){const a=w.pts[k],b=w.pts[(k+1)%w.pts.length];for(let t=0;t<=1;t+=.05){const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;if(!d.free(x,y))bad.push([Math.round(x),Math.round(y)])}}}
         ENGW.push(...saved);return bad})()""")
        print('pontos de rota dentro de móveis:',r[:20],len(r));await b.close()
asyncio.run(main())
