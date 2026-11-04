import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('lab')");await pg.wait_for_timeout(1200)
        for k in ['w','w','w']:
            await pg.keyboard.down(k);await pg.wait_for_timeout(600);await pg.keyboard.up(k)
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=S+'g_lab.png',clip={'x':560,'y':260,'width':520,'height':420})
        await pg.evaluate("document.querySelectorAll('#npcLook .blink').forEach(b=>{b.style.animation='none';b.style.opacity=1})")
        r=await pg.evaluate("(()=>{const r=document.querySelector('#npcHead').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()")
        await pg.screenshot(path=S+'g_blink.png',clip={'x':r[0]-10,'y':r[1]-10,'width':r[2]+20,'height':r[3]+20})
        await pg.evaluate("go('map')");await pg.wait_for_timeout(1200)
        await pg.screenshot(path=S+'g_map.png')
        await pg.keyboard.down('w');await pg.wait_for_timeout(2500);await pg.keyboard.up('w')
        await pg.keyboard.down('a');await pg.wait_for_timeout(2000);await pg.keyboard.up('a');await pg.wait_for_timeout(300)
        await pg.screenshot(path=S+'g_map2.png')
        print(await pg.evaluate("[SC.map&&1]"),errs);await b.close()
asyncio.run(main())
