import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/s001/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.evaluate("localStorage.setItem('scp-card-save',JSON.stringify({tutDone:true,crt:false,scp001:{unlocked:true,usedOp:false,test:true}}))");await pg.reload();await pg.wait_for_timeout(700)
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('duel')")
        for _ in range(80):
            if await pg.evaluate("(()=>{const d=SC.duel._dbg();return d.S&&d.S.sides.p.hand.some(c=>c.def==='001')&&!d.D.busy})()"):break
            await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('#handL .dcard.gold').click()");await pg.wait_for_timeout(200);await pg.evaluate("document.querySelector('#y001').click()")
        t=0
        for ms in [800,2600,3900,5000,6600,8000,8900,9500,10100,11300,13200]:
            await pg.wait_for_timeout(ms-t);t=ms;await pg.screenshot(path=S+f'v{ms}.png')
        await pg.wait_for_timeout(4500);print('scene',await pg.evaluate('scene'),errs);await b.close()
asyncio.run(main())
