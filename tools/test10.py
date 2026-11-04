import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(700)
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('duel')");await pg.wait_for_timeout(500)
        await pg.screenshot(path=S+'h_banner.png')
        for _ in range(80):
            if not await pg.evaluate("document.querySelector('#btnEnd').classList.contains('dis')"):break
            await pg.wait_for_timeout(300)
        await pg.evaluate("""(()=>{const {S,D,render}=SC.duel._dbg();const E=CombatEngine;
         const mk=(side,slot,def,hp)=>{const d=E.DEFS[def];const u={uid:++S.uid,def,atk:d.atk,hp:hp||d.hp,maxHp:d.hp,sick:false,owner:side,statuses:[],bonus:{}};S.sides[side].field[slot]=u;return u};
         S.sides.p.field=[null,null,null,null];S.sides.e.field=[null,null,null,null];mk('p',0,'127');mk('p',1,'049');mk('p',3,'007');mk('e',0,'043',2);mk('e',1,'106');D.view=E.snap(S);render()})()""")
        await pg.hover('#btnEnd');await pg.wait_for_timeout(400)
        await pg.screenshot(path=S+'h_forecast.png')
        print(errs);await b.close()
asyncio.run(main())
