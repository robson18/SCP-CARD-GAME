import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('map')");await pg.wait_for_timeout(1200)
        for key in ['a','d']:
            await pg.keyboard.down(key)
            for i in range(8):
                await pg.wait_for_timeout(60)
                print(key,await pg.evaluate("(()=>{const d=SC.map._dbg(),el=document.querySelector('#pl'),cs=getComputedStyle(el);return [d.P.x.toFixed(1),d.P.y.toFixed(1),d.P.face,d.P.moving,d.P.free,d.P.anim,el.style.backgroundPosition,el.style.transform,cs.display,cs.opacity]})()"))
            await pg.keyboard.up(key);await pg.wait_for_timeout(300)
        await b.close()
asyncio.run(main())
