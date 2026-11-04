import asyncio,random
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('duel')");await pg.wait_for_timeout(2200)
        click=lambda sel:pg.evaluate("s=>{const e=document.querySelector(s);if(e){e.click();return true}return false}",sel)
        shot=0
        for turn in range(14):
            # espera vez do jogador
            for _ in range(80):
                st=await pg.evaluate("[document.querySelector('#dResult').classList.contains('on'),document.querySelector('#btnEnd').classList.contains('dis')]")
                if st[0] or not st[1]:break
                await pg.wait_for_timeout(300)
            if st[0]:break
            await pg.wait_for_timeout(300)
            # joga cartas
            for _ in range(3):
                if await pg.evaluate("document.querySelectorAll('#handL .dcard:not(.nope)').length")==0:break
                await pg.evaluate("document.querySelector('#handL .dcard').click()");await pg.wait_for_timeout(150)
                if not await pg.evaluate("(()=>{const s=document.querySelector('.slotHit.ok');if(s){s.click();return true}return false})()"):break
                await pg.wait_for_timeout(250)
                # 106 corr
                if await pg.evaluate("document.querySelectorAll('#fldE .dcard.tg, #fldP .dcard.tg').length")>0:
                    await pg.evaluate("document.querySelector('.dcard.tg').click()");await pg.wait_for_timeout(700)
            # ataques
            for _ in range(4):
                if not await pg.evaluate("(()=>{const c=document.querySelector('#fldP .dcard.can');if(c){c.click();return true}return false})()"):break
                await pg.wait_for_timeout(200)
                ok=await pg.evaluate("(()=>{const t=document.querySelector('#fldE .dcard.tg');if(t){t.click();return 1}const f=document.querySelector('#pvE.tg');if(f){f.click();return 2}return 0})()")
                await pg.wait_for_timeout(1100)
            if turn==2:await pg.screenshot(path=S+'9_mid.png')
            if turn==4:
                await click('#btnEmerg');await pg.wait_for_timeout(250);await pg.screenshot(path=S+'10_em.png')
                await pg.evaluate("(()=>{const t=document.querySelector('#fldE .dcard.tg');if(t)t.click()})()");await pg.wait_for_timeout(900)
            await click('#btnEnd');await pg.wait_for_timeout(500)
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=S+'11_end.png')
        print('errs',errs)
        await b.close()
asyncio.run(main())
