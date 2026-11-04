import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.evaluate("localStorage.setItem('scp-card-save',JSON.stringify({tutDone:true}))");await pg.reload();await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('duel')");await pg.wait_for_timeout(2500)
        for _ in range(80):
            if not await pg.evaluate("document.querySelector('#btnEnd').classList.contains('dis')"):break
            await pg.wait_for_timeout(300)
        await pg.evaluate("""(()=>{const {S,D,render}=SC.duel._dbg();const E=CombatEngine;S.sides.p.pc=5;S.sides.p.pcMax=5;
         S.sides.p.hand.length=0;S.sides.p.hand.push({uid:9001,def:'096'},{uid:9002,def:'3008'},{uid:9003,def:'682'});
         const mk=(side,slot,def,hp)=>{const d=E.DEFS[def];const u={uid:++S.uid,def,atk:d.atk,hp:hp||d.hp,maxHp:d.hp,sick:false,owner:side,statuses:[],bonus:{}};S.sides[side].field[slot]=u;return u};
         S.sides.p.field=[null,null,null,null];S.sides.e.field=[null,null,null,null];mk('e',3,'3008');mk('e',1,'007',3);mk('p',2,'127');mk('p',1,'127');mk('p',3,'682');D.view=E.snap(S);render()})()""")
        await pg.evaluate("document.querySelector('#handL .dcard').click()");await pg.wait_for_timeout(200)
        await pg.evaluate("document.querySelectorAll('.slotHit')[0].click()");await pg.wait_for_timeout(2500)
        await pg.evaluate("(()=>{const {S,D,render}=SC.duel._dbg();S.sides.p.field[0].sick=false;D.view=CombatEngine.snap(S);render()})()")
        await pg.hover('#btnEnd');await pg.wait_for_timeout(400);await pg.screenshot(path=S+'nc1.png')
        await pg.hover('#handL .dcard');await pg.wait_for_timeout(400);await pg.screenshot(path=S+'nc2.png')
        await pg.mouse.move(5,5);await pg.evaluate("document.querySelector('#btnEnd').click()");await pg.wait_for_timeout(1400);await pg.screenshot(path=S+'nc3.png')
        await pg.wait_for_timeout(8000)
        print(errs);await b.close()
asyncio.run(main())
