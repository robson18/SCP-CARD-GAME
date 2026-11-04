import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/mob/'
import os;os.makedirs(S,exist_ok=True)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        # derrota → fala
        pg=await b.new_page(viewport={'width':1672,'height':941});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.evaluate("localStorage.setItem('scp-card-save',JSON.stringify({tutDone:true}));localStorage.setItem('scp-duel-speed','6')");await pg.reload();await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('duel')");await pg.wait_for_timeout(2500)
        for _ in range(60):
            if not await pg.evaluate("document.querySelector('#btnEnd').classList.contains('dis')"):break
            await pg.wait_for_timeout(300)
        await pg.evaluate("(()=>{const {S}=SC.duel._dbg();S.sides.p.hp=1;S.sides.p.field=[null,null,null,null];const E=CombatEngine,d=E.DEFS['127'];S.sides.e.field[0]={uid:999,def:'127',atk:3,hp:4,maxHp:4,sick:false,owner:'e',statuses:[],bonus:{}}})()")
        await pg.evaluate("document.querySelector('#btnEnd').click()")
        for _ in range(40):
            await pg.wait_for_timeout(400)
            if await pg.evaluate("scene")=='dlg':break
        await pg.wait_for_timeout(1500);await pg.screenshot(path=S+'lose1.png')
        for _ in range(3):await pg.keyboard.press('Enter');await pg.wait_for_timeout(250);await pg.keyboard.press('Enter');await pg.wait_for_timeout(700)
        await pg.screenshot(path=S+'lose_choice.png')
        await pg.evaluate("document.querySelector('#chDuel').click()");await pg.wait_for_timeout(500)
        await pg.evaluate("document.querySelector('#dlgSvg polygon').dispatchEvent(new MouseEvent('click',{bubbles:true}))");await pg.wait_for_timeout(1500)
        print('after revanche',await pg.evaluate('scene'),errs);await pg.close()
        # celular paisagem
        ctx=await b.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=2)
        pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(700)
        await pg.evaluate("document.querySelector('#boot').style.display='none';UI.config()");await pg.wait_for_timeout(300)
        await pg.screenshot(path=S+'cfg.png')
        await pg.evaluate("document.querySelector('#tmob').click()");await pg.wait_for_timeout(200);await pg.evaluate("UI.close();go('map')");await pg.wait_for_timeout(1200)
        x0=await pg.evaluate("SC.map._dbg().P.x")
        r=await pg.evaluate("(()=>{const r=document.querySelector('#mstick').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width]})()")
        await pg.mouse.move(r[0],r[1]);await pg.mouse.down();await pg.mouse.move(r[0]-r[2]*.4,r[1],steps=4);await pg.wait_for_timeout(900)
        await pg.screenshot(path=S+'map.png');await pg.mouse.up()
        print('moveu',x0,'→',await pg.evaluate("SC.map._dbg().P.x"))
        await pg.evaluate("go('lab')");await pg.wait_for_timeout(1000);await pg.screenshot(path=S+'lab.png')
        await pg.evaluate("go('duel')");await pg.wait_for_timeout(3500);await pg.screenshot(path=S+'duel.png')
        await pg.set_viewport_size({'width':390,'height':844});await pg.wait_for_timeout(400);await pg.screenshot(path=S+'portrait.png')
        print(errs);await b.close()
asyncio.run(main())
