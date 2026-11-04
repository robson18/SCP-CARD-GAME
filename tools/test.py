import asyncio,sys
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(800)
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('map')");await pg.wait_for_timeout(900)
        await pg.evaluate("goTo&&0") if False else None
        await pg.screenshot(path=S+'1_map.png')
        # entra no lab
        await pg.evaluate("go('lab')");await pg.wait_for_timeout(900)
        await pg.screenshot(path=S+'2_lab_enter.png')
        await pg.keyboard.down('w');await pg.wait_for_timeout(1800);await pg.keyboard.up('w')
        await pg.screenshot(path=S+'3_lab_walk.png')
        # anda até a NPC
        await pg.evaluate("1")
        for _ in range(3):
            await pg.keyboard.down('w');await pg.wait_for_timeout(700);await pg.keyboard.up('w')
        await pg.keyboard.down('d');await pg.wait_for_timeout(100);await pg.keyboard.up('d')
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=S+'4_lab_near.png')
        await pg.keyboard.press('e');await pg.wait_for_timeout(1400)
        print('scene',await pg.evaluate("scene"))
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=S+'5_dlg1.png')
        await pg.keyboard.press('Enter');await pg.wait_for_timeout(300);await pg.keyboard.press('Enter');await pg.wait_for_timeout(1800)
        await pg.screenshot(path=S+'6_dlg2.png')
        await pg.keyboard.press('Enter');await pg.wait_for_timeout(1200)
        await pg.screenshot(path=S+'7_mat.png')
        
        for _ in range(6):
            if await pg.evaluate("!document.querySelector('#dlgSvg').classList.contains('off')"):break
            await pg.keyboard.press('Enter');await pg.wait_for_timeout(500)
        print('mat visível',await pg.evaluate("!document.querySelector('#dlgSvg').classList.contains('off')"))
        await pg.click('#dlgSvg polygon');await pg.wait_for_timeout(2500)
        print('scene',await pg.evaluate("scene"))
        await pg.screenshot(path=S+'8_duel.png')
        print(errs)
        await b.close()
asyncio.run(main())
