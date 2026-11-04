import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('duel')");await pg.wait_for_timeout(3500)
        await pg.evaluate("""(()=>{const {S,D,render}=SC.duel._dbg();const E=CombatEngine;S.sides.p.rr=8;S.sides.p.pc=8;S.sides.p.pcMax=8;
         S.sides.p.hand.push({uid:9001,def:'106'},{uid:9002,def:'007'});
         const mk=(side,slot,def)=>{const d=E.DEFS[def];S.sides[side].field[slot]={uid:++S.uid,def,atk:d.atk,hp:d.hp,maxHp:d.hp,sick:false,owner:side,statuses:[],bonus:{}}};
         mk('e',1,'127');mk('e',2,'N02');mk('p',0,'N01');D.view=E.snap(S);D.busy=false;render()})()""")
        await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('#handL .dcard:nth-last-child(2)').click()")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=S+'e0.png')
        await pg.evaluate("document.querySelectorAll('.slotHit')[2].click()")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=S+'e1.png')
        await pg.evaluate("document.querySelector('#fldE .dcard.tg').click()")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=S+'e2.png')
        await pg.evaluate("document.querySelector('#cy').click()")
        await pg.wait_for_timeout(1000)
        await pg.screenshot(path=S+'e3.png')
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path=S+'e4.png')
        await b.close();print(errs)
asyncio.run(main())
