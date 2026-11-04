import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941},device_scale_factor=3)
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('map')");await pg.wait_for_timeout(900)
        await pg.screenshot(path=S+'m0.png',clip={'x':1390,'y':10,'width':260,'height':160})
        await pg.keyboard.down('w');await pg.wait_for_timeout(1500);await pg.keyboard.up('w')
        await pg.keyboard.down('d');await pg.wait_for_timeout(1500);await pg.keyboard.up('d')
        await pg.screenshot(path=S+'m1.png',clip={'x':1390,'y':10,'width':260,'height':160})
        await pg.screenshot(path=S+'m_full.png')
        await b.close()
asyncio.run(main())
