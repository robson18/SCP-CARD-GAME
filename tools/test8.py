import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('map')");await pg.wait_for_timeout(1200)
        await pg.keyboard.down('d');await pg.wait_for_timeout(700);await pg.keyboard.up('d');await pg.wait_for_timeout(400)
        await pg.screenshot(path=S+'f_map_idle.png',clip={'x':700,'y':400,'width':260,'height':200})
        await pg.evaluate("go('duel')");await pg.wait_for_timeout(3500)
        # monta um cenário com as cartas novas
        await pg.evaluate("""(()=>{const {S,D,render}=SC.duel._dbg();const E=CombatEngine;S.sides.p.pc=8;S.sides.p.pcMax=8;
         S.sides.p.hand.length=0;S.sides.p.hand.push({uid:9001,def:'049'},{uid:9002,def:'074'},{uid:9003,def:'043'});
         const mk=(side,slot,def,hp)=>{const d=E.DEFS[def];const u={uid:++S.uid,def,atk:d.atk,hp:hp||d.hp,maxHp:d.hp,sick:false,owner:side,statuses:[],bonus:{}};S.sides[side].field[slot]=u;return u};
         mk('e',0,'127');mk('e',1,'007');mk('e',2,'074');mk('p',0,'043');mk('p',1,'127');D.view=E.snap(S);render()})()""")
        await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('#handL .dcard').click()");await pg.wait_for_timeout(200)
        await pg.evaluate("document.querySelectorAll('.slotHit')[3].click()");await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('#fldE .dcard.tg').click()");await pg.wait_for_timeout(300)
        await pg.screenshot(path=S+'f_pest_pick.png')
        await pg.evaluate("document.querySelector('#fldE .dcard.tg').click()");await pg.wait_for_timeout(2500)
        await pg.screenshot(path=S+'f_pest_done.png')
        await pg.mouse.move(560,640);await pg.wait_for_timeout(300)
        await pg.screenshot(path=S+'f_hover.png')
        await pg.evaluate("document.querySelector('#btnEnd').click()")
        await pg.wait_for_timeout(9000)
        await pg.screenshot(path=S+'f_after.png')
        # força vitória
        await pg.evaluate("""(()=>{const {S}=SC.duel._dbg();S.sides.e.hp=1;S.sides.e.field=[null,null,null,null]})()""")
        for _ in range(60):
            if not await pg.evaluate("document.querySelector('#btnEnd').classList.contains('dis')"):break
            await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('#btnEnd').click()");await pg.wait_for_timeout(5500)
        print('scene',await pg.evaluate("scene"))
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path=S+'f_win1.png')
        await pg.keyboard.press('Enter');await pg.wait_for_timeout(300);await pg.keyboard.press('Enter');await pg.wait_for_timeout(1800)
        await pg.screenshot(path=S+'f_win2.png')
        await pg.keyboard.press('Enter');await pg.wait_for_timeout(1200)
        print('scene',await pg.evaluate("scene"))
        print(errs);await b.close()
asyncio.run(main())
