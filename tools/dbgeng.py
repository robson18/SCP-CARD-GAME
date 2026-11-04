import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('eng')");await pg.wait_for_timeout(900)
        await pg.keyboard.down('w')
        for i in range(8):
            await pg.wait_for_timeout(200);print(await pg.evaluate("(()=>{const d=SC.eng._dbg();return [Math.round(d.L.x),Math.round(d.L.y),ENGW.map(w=>[Math.round(w.x),Math.round(w.y)])]})()"))
        await b.close()
asyncio.run(main())
