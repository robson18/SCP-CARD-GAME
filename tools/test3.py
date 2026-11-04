import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('map')");await pg.wait_for_timeout(900)
        await pg.evaluate("document.querySelector('.mk[data-node=d_pes]').click()")
        for _ in range(40):
            await pg.wait_for_timeout(500)
            if await pg.evaluate("scene")=='lab':break
        print('after click:',await pg.evaluate("scene"))
        await pg.wait_for_timeout(600)
        await pg.keyboard.press('Escape');await pg.wait_for_timeout(1200)
        print('after esc:',await pg.evaluate("scene"))
        await pg.screenshot(path=S+'12_back_map.png')
        print(errs);await b.close()
asyncio.run(main())
