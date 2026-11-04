import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#boot').style.display='none';document.body.classList.add('nocrt');go('lab')");await pg.wait_for_timeout(1000)
        for i in range(3):
            await pg.evaluate("(()=>{const d=SC.lab._dbg();d.L.x=300;d.L.y=440})()")
            await pg.screenshot(path=S+f'labtop{i}.png',clip={'x':0,'y':0,'width':1672,'height':941});await pg.wait_for_timeout(700)
        await b.close()
asyncio.run(main())
