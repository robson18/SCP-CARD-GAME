import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']);pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('map')");await pg.wait_for_timeout(2500)
        await pg.screenshot(path=S+'c1.png');await pg.wait_for_timeout(5000);await pg.screenshot(path=S+'c2.png')
        print(errs);await b.close()
asyncio.run(main())
