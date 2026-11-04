import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('lab')");await pg.wait_for_timeout(1000)
        await pg.keyboard.down('w');await pg.wait_for_timeout(1500);await pg.keyboard.up('w');await pg.wait_for_timeout(700)
        await pg.screenshot(path=S+'lab1.png');await pg.wait_for_timeout(800);await pg.screenshot(path=S+'lab2.png')
        r=await pg.evaluate("(()=>{const r=document.querySelector('#bubHit').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
        await pg.mouse.click(r[0],r[1]);await pg.wait_for_timeout(1500)
        print('scene',await pg.evaluate('scene'),errs);await b.close()
asyncio.run(main())
