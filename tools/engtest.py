import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/eng/'
import os;os.makedirs(S,exist_ok=True)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.evaluate("localStorage.setItem('scp-duel-speed','6')");await pg.reload();await pg.wait_for_timeout(700)
        ev=pg.evaluate
        await ev("document.querySelector('#boot').style.display='none';go('map')");await pg.wait_for_timeout(900)
        await ev("document.querySelector('.mk[data-node=d_eng]').click()")
        for _ in range(40):
            await pg.wait_for_timeout(400)
            if await ev('scene')=='eng':break
        print('scene',await ev('scene'));await pg.wait_for_timeout(800);await pg.screenshot(path=S+'1_enter.png')
        await pg.keyboard.down('w');await pg.wait_for_timeout(2600);await pg.keyboard.up('w');await pg.wait_for_timeout(400)
        await pg.screenshot(path=S+'2_near.png');print('near prompt',await ev("getComputedStyle(document.querySelector('#engPrompt')).display"))
        await pg.keyboard.press('e');await pg.wait_for_timeout(1500);print('scene',await ev('scene'))
        await pg.wait_for_timeout(1500);await pg.screenshot(path=S+'3_dlg.png')
        for _ in range(8):
            if await ev("!document.querySelector('#dlgSvg').classList.contains('off')"):break
            await pg.keyboard.press('Enter');await pg.wait_for_timeout(450)
        await pg.screenshot(path=S+'4_mat.png')
        await ev("document.querySelector('#dlgSvg polygon').dispatchEvent(new MouseEvent('click',{bubbles:true}))");await pg.wait_for_timeout(2500)
        print('scene',await ev('scene'),await ev("SC.duel._dbg().S.profiles.e"));await pg.screenshot(path=S+'5_duel.png')
        for _ in range(60):
            if not await ev("document.querySelector('#btnEnd').classList.contains('dis')"):break
            await pg.wait_for_timeout(300)
        await ev("(()=>{const {S}=SC.duel._dbg();S.sides.e.hp=1;S.sides.e.field=[null,null,null,null];S.sides.p.field[0]={uid:998,def:'127',atk:3,hp:4,maxHp:4,sick:false,owner:'p',statuses:[],bonus:{}}})()")
        await ev("document.querySelector('#btnEnd').click()")
        for _ in range(40):
            await pg.wait_for_timeout(400)
            if await ev('scene')=='dlg':break
        await pg.wait_for_timeout(1800);await pg.screenshot(path=S+'6_win.png')
        for _ in range(10):
            if await ev('scene')!='dlg':break
            await pg.keyboard.press('Enter');await pg.wait_for_timeout(450)
        print('after win',await ev('scene'))
        await pg.wait_for_timeout(700)
        await ev("document.querySelector('#engBub').click()");await pg.wait_for_timeout(1600);await pg.keyboard.press('Enter');await pg.wait_for_timeout(300);await pg.keyboard.press('Enter');await pg.wait_for_timeout(500)
        await pg.screenshot(path=S+'7_back.png')
        await ev("document.querySelector('#chTut').click()");await pg.wait_for_timeout(1000);print('sair→',await ev('scene'))
        await pg.keyboard.down('s');await pg.wait_for_timeout(2500);await pg.keyboard.up('s');await pg.wait_for_timeout(900)
        print('exit→',await ev('scene'),await ev("SC.map._dbg().P.at"))
        # pesquisadora ainda funciona
        await ev("go('lab')");await pg.wait_for_timeout(900);await ev("document.querySelector('#bubHit').click()");await pg.wait_for_timeout(1500)
        print('pes dlg name',await ev("document.querySelector('#dlgName').textContent"))
        await pg.wait_for_timeout(1000);await pg.screenshot(path=S+'8_pes.png')
        print(errs);await b.close()
asyncio.run(main())
