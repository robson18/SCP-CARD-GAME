import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('duel')");await pg.wait_for_timeout(3500)
        await pg.screenshot(path=S+'d0.png')
        ev=pg.evaluate
        for turn in range(8):
            for _ in range(120):
                st=await ev("(()=>{const r=document.querySelector('#dResult').classList.contains('on');const d=document.querySelector('#btnEnd').classList.contains('dis');return [r,d]})()")
                if st[0] or not st[1]:break
                await pg.wait_for_timeout(300)
            if st[0]:break
            await pg.wait_for_timeout(250)
            for _ in range(5):
                ok=await ev("(()=>{const c=document.querySelector('#handL .dcard:not(.nope)');if(!c)return false;c.click();return true})()")
                if not ok:break
                await pg.wait_for_timeout(120)
                if not await ev("(()=>{const s=document.querySelector('.slotHit.ok');if(!s)return false;s.click();return true})()"):break
                await pg.wait_for_timeout(200)
                await ev("(()=>{const t=document.querySelector('#fldE .dcard.tg');if(t)t.click()})()")
                await pg.wait_for_timeout(150)
                if await ev("!!document.querySelector('#cy')"):
                    await pg.screenshot(path=S+'d_breach_confirm.png');await ev("document.querySelector('#cy').click()")
                await pg.wait_for_timeout(1800)
            if turn==3:await pg.screenshot(path=S+'d1.png')
            await ev("document.querySelector('#btnEmerg').click()");await pg.wait_for_timeout(500)
            await ev("document.querySelector('#btnEnd').click()")
            await pg.wait_for_timeout(1500)
            if turn==3:await pg.screenshot(path=S+'d2.png')
        await pg.screenshot(path=S+'d9.png')
        print('errs',errs);await b.close()
asyncio.run(main())
