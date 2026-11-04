import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/s001/'
import os;os.makedirs(S,exist_ok=True)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.evaluate("localStorage.setItem('scp-card-save',JSON.stringify({tutDone:true}))");await pg.reload();await pg.wait_for_timeout(700)
        ev=pg.evaluate
        # sem desbloqueio: nunca aparece
        await ev("document.querySelector('#boot').style.display='none';UI.config()");await pg.wait_for_timeout(300);await pg.screenshot(path=S+'cfg.png')
        await ev("document.querySelector('#t001').click()");print('estado',await ev("JSON.stringify(SAVE.scp001)"));await ev("UI.close();go('duel')")
        for _ in range(80):
            h=await ev("(()=>{const d=SC.duel._dbg();return d.S&&d.S.sides.p.hand.some(c=>c.def==='001')&&!d.D.busy})()")
            if h:break
            await pg.wait_for_timeout(300)
        print('manifestou',h);await pg.screenshot(path=S+'hand.png')
        await ev("document.querySelector('#handL .dcard.gold').click()");await pg.wait_for_timeout(300);await pg.screenshot(path=S+'confirm.png')
        await ev("document.querySelector('#y001').click()");await pg.wait_for_timeout(300)
        print('usedOp salvo antes da animação',await ev("JSON.parse(localStorage.getItem('scp-card-save')).scp001.usedOp"))
        for i in range(8):
            await pg.wait_for_timeout(900);await pg.screenshot(path=S+f'anim{i}.png')
        for _ in range(30):
            if await ev('scene')=='dlg':break
            await pg.wait_for_timeout(300)
        print('depois',await ev('scene'),'vencedor',await ev("SC.duel._dbg().S&&SC.duel._dbg().S.winner"))
        await pg.wait_for_timeout(1200);await pg.screenshot(path=S+'win.png')
        # novo duelo na mesma operação: não aparece mesmo com o teste ligado
        await ev("go('duel')");await pg.wait_for_timeout(9000)
        print('reapareceu?',await ev("SC.duel._dbg().S.sides.p.hand.some(c=>c.def==='001')"),'avail',await ev("SC.duel._dbg().S.scp001.available"))
        # recarrega a página: estado mantido
        await pg.reload();await pg.wait_for_timeout(700);print('após recarregar',await ev("JSON.stringify(SAVE.scp001)"))
        await ev("document.querySelector('#boot').style.display='none'");await ev("[...document.querySelectorAll('#menu .btn')].find(b=>/NOVA/i.test(b.textContent))?.click()");await pg.wait_for_timeout(600);await ev("document.querySelector('#yes')?.click()");await pg.wait_for_timeout(600);print('nova operação',await ev("JSON.stringify(SAVE.scp001)"))
        print(errs);await b.close()
asyncio.run(main())
