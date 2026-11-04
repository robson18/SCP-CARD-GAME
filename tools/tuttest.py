import asyncio
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/tut/'
import os;os.makedirs(S,exist_ok=True)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.evaluate("localStorage.clear()");await pg.reload();await pg.wait_for_timeout(700)
        ev=pg.evaluate
        await ev("document.querySelector('#boot').style.display='none';go('lab')");await pg.wait_for_timeout(900)
        await ev("document.querySelector('#bubHit').click()");await pg.wait_for_timeout(1400)
        for _ in range(4):
            await pg.keyboard.press('Enter');await pg.wait_for_timeout(250);await pg.keyboard.press('Enter');await pg.wait_for_timeout(600)
        await pg.screenshot(path=S+'00_dlg.png')
        print('scene',await ev('scene'))
        await ev("document.querySelector('#dlgSvg polygon').dispatchEvent(new MouseEvent('click',{bubbles:true}))");await pg.wait_for_timeout(2500)
        print('scene',await ev('scene'))
        n=0
        for it in range(80):
            st=await ev("(()=>{const d=SC.duel._dbg();const c=document.querySelector('#coach');return {hid:c.classList.contains('hid'),txt:document.querySelector('#coachText').textContent,busy:d.D.busy,next:getComputedStyle(document.querySelector('#coachNext')).display!=='none',btn:document.querySelector('#coachNext').textContent,ring:document.querySelector('#tutRing').style.display}})()")
            if st['busy'] or st['hid']:
                if st['hid'] and not st['busy']:break
                await pg.wait_for_timeout(300);continue
            await pg.wait_for_timeout(1700)
            n+=1;await pg.screenshot(path=S+f'{n:02d}.png')
            t=await ev("document.querySelector('#coachText').textContent")
            if st['next']:
                await ev("document.querySelector('#coachNext').click()");await pg.wait_for_timeout(300);continue
            if 'SCP-127' in t or 'SCP-007' in t:
                d='127' if 'SCP-127' in t else '007'
                # tenta errar primeiro
                await ev("document.querySelector('#btnEnd').click()");await pg.wait_for_timeout(200)
                await ev(f"(()=>{{const {{S}}=SC.duel._dbg();const c=S.sides.p.hand.find(x=>x.def==='{d}');document.querySelector(`#handL .dcard[data-uid='${{c.uid}}']`).click()}})()");await pg.wait_for_timeout(300)
                n+=1;await pg.screenshot(path=S+f'{n:02d}_slot.png')
                await ev("document.querySelector('.slotHit.ok') && [...document.querySelectorAll('.slotHit')].find(s=>s.getBoundingClientRect && document.querySelector('#tutRing')) && 0")
                slot=1 if d=='127' else 2
                await ev(f"document.querySelectorAll('.slotHit')[{slot}].click()");await pg.wait_for_timeout(1500);continue
            if 'ENCERRAR' in t or 'encerre' in t:
                await ev("document.querySelector('#btnEnd').click()");await pg.wait_for_timeout(1500);continue
            if 'zerar o risco' in t:
                await ev("document.querySelector('#btnEmerg').click()");await pg.wait_for_timeout(1200);continue
            print('?',t);break
        await pg.wait_for_timeout(500);await pg.screenshot(path=S+'99_free.png')
        print('steps',n,'tutDone',await ev("SAVE.tutDone"),'profile',await ev("SC.duel._dbg().S.profiles.e"),'hp',await ev("[SC.duel._dbg().S.sides.p.hp,SC.duel._dbg().S.sides.e.hp]"))
        # volta ao lab e fala de novo → escolha
        await ev("go('lab','back')");await pg.wait_for_timeout(900);await ev("document.querySelector('#bubHit').click()");await pg.wait_for_timeout(1400)
        await pg.keyboard.press('Enter');await pg.wait_for_timeout(250);await pg.keyboard.press('Enter');await pg.wait_for_timeout(600)
        await pg.screenshot(path=S+'98_choice.png')
        print(errs);await b.close()
asyncio.run(main())
