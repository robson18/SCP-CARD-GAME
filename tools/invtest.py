import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.evaluate("localStorage.setItem('scp-card-save',JSON.stringify({tutDone:true}))");await pg.reload();await pg.wait_for_timeout(700)
        ev=pg.evaluate;await ev("document.querySelector('#boot').style.display='none'")
        for _ in range(10):
            if await ev("scene")=='log':break
            await ev("go('log')");await pg.wait_for_timeout(700)
        # 3 pacotes: checar animação em cada
        await ev("Shop.open()");await pg.wait_for_timeout(400)
        for i in range(3):
            await pg.keyboard.press('e');await pg.wait_for_timeout(600)
            vis=await ev("(()=>{const p=document.querySelector('#packOv .pbag');return {cls:p.className,op:getComputedStyle(p).opacity}})()")
            await pg.keyboard.press('e');await pg.wait_for_timeout(500)
            mid=await ev("(()=>{const p=document.querySelector('#packOv .pbag');return {cls:p.className,op:getComputedStyle(p).opacity,bp:document.querySelector('#packOv .fr').style.backgroundPosition}})()")
            if i==2:await pg.screenshot(path=S+'pk3mid.png')
            print('pacote',i+1,vis,mid)
            await pg.wait_for_timeout(2500)
            for j in range(6):await pg.keyboard.press('e');await pg.wait_for_timeout(300)
            await pg.wait_for_timeout(300)
        await pg.keyboard.press('Escape');await pg.wait_for_timeout(300)
        await pg.keyboard.press('i');await pg.wait_for_timeout(500);await pg.screenshot(path=S+'i_deck.png')
        await ev("document.querySelector('#invOv .islot').click()");await pg.wait_for_timeout(200);await pg.keyboard.press('f');await pg.wait_for_timeout(200)
        print('deck after F add (full)',await ev("COLL().deck.length"))
        await ev("document.querySelector('#invOv .irow').click()");await pg.keyboard.press('f');await pg.wait_for_timeout(200)
        print('deck after F remove',await ev("COLL().deck.length"))
        await ev("document.querySelector('#invOv .iedit').click()");await pg.wait_for_timeout(200)
        await ev("document.querySelectorAll('#invOv .islot')[4].click()");await pg.wait_for_timeout(200)
        print('deck after edit click',await ev("COLL().deck.length"))
        await pg.mouse.move(1100,500);await pg.mouse.wheel(0,300);await pg.wait_for_timeout(200);print('scroll',await ev("Inv._dbg().scroll"))
        await pg.screenshot(path=S+'i_deck2.png')
        await pg.click('#invOv .isearch');await pg.keyboard.type('fogo');await pg.wait_for_timeout(200);print('search fogo n',await ev("document.querySelectorAll('#invOv .islot').length"),'tab',await ev("Inv._dbg().tab"))
        await ev("document.querySelector('#invOv .isearch').value='';document.querySelector('#invOv .isearch').dispatchEvent(new Event('input'))");await pg.keyboard.press('Escape')
        await pg.mouse.click(1000,400,button='right');await pg.wait_for_timeout(300);await pg.screenshot(path=S+'i_prev.png');await pg.keyboard.press('Escape')
        for t in ['col','inv','mis']:
            await pg.keyboard.press('e');await pg.wait_for_timeout(400);await pg.screenshot(path=S+'i_'+t+'.png')
        await pg.keyboard.press('e');print('wrap tab',await ev("Inv._dbg().tab"))
        await pg.keyboard.press('i');await pg.wait_for_timeout(300);print('closed',await ev("OV.cur"))
        print('errs',errs);await b.close()
asyncio.run(main())
