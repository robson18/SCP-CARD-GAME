import asyncio,json
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.evaluate("localStorage.setItem('scp-card-save',JSON.stringify({tutDone:true}))");await pg.reload();await pg.wait_for_timeout(800)
        ev=pg.evaluate;await ev("document.querySelector('#boot').style.display='none'");R={}
        async def goto(sc,pre=None):
            for _ in range(10):
                if await ev("scene")==sc:return
                await ev(f"go('{sc}'{','+json.dumps(pre) if pre else ''})");await pg.wait_for_timeout(700)
        await goto('map');await pg.wait_for_timeout(500)
        # anda até o nó da administração pelo clique no marcador
        await ev("(()=>{const d=SC.map._dbg();})()")
        R['marker']=await ev("(()=>{const m=[...document.querySelectorAll('#markers .mk')].find(x=>x.textContent==='ADM');return !!m})()")
        await goto('adm');await pg.wait_for_timeout(1500);await pg.screenshot(path=S+'adm_room.png')
        R['scene']=await ev("scene")
        # vai até a mesa e fala
        await ev("(()=>{const d=SC.adm._dbg();d.L.x=768;d.L.y=560})()");await pg.wait_for_timeout(300)
        R['prompt']=await ev("document.querySelector('#admPrompt').textContent")
        await pg.keyboard.press('e');await pg.wait_for_timeout(1500);await pg.screenshot(path=S+'adm_dlg.png')
        R['dlg']=await ev("[scene,document.querySelector('#dlgName').textContent]")
        for i in range(6):await pg.keyboard.press('Enter');await pg.wait_for_timeout(250);await pg.keyboard.press('Enter');await pg.wait_for_timeout(250)
        R['mat']=await ev("!document.querySelector('#dlgSvg').classList.contains('off')")
        await ev("document.querySelector('#dlgSvg polygon').dispatchEvent(new MouseEvent('click',{bubbles:true}))");await pg.wait_for_timeout(2500)
        R['duel']=await ev("[scene,SC.duel._dbg().S.profiles.e,SC.duel._dbg().S.sides.p.hp,!!SC.duel._dbg().S.sides.p.scry]")
        # vitória forçada
        await ev("(()=>{const {S}=SC.duel._dbg();S.sides.e.hp=1})()")
        for _ in range(60):
            if not await ev("SC.duel._dbg().D.busy"):break
            await pg.wait_for_timeout(300)
        await ev("(()=>{const {S}=SC.duel._dbg();const E=CombatEngine;if(S.active==='p'){S.sides.p.field[0]={uid:999,def:'127',atk:9,hp:9,maxHp:9,sick:false,owner:'p',statuses:[],bonus:{}};S.sides.e.field[0]=null}})()")
        await ev("document.querySelector('#btnEnd').click()");await pg.wait_for_timeout(5000)
        R['afterWin']=await ev("[scene,document.querySelector('#dlgText').textContent]")
        for i in range(8):await pg.keyboard.press('Enter');await pg.wait_for_timeout(300);await pg.keyboard.press('Enter');await pg.wait_for_timeout(300)
        await pg.wait_for_timeout(1500);await pg.screenshot(path=S+'adm_perk.png')
        R['perk']=await ev("[scene,JSON.stringify(SAVE.perks),UI.cur]")
        await ev("UI.close()")
        # novo duelo: deve oferecer a escolha
        await ev("CUR_NPC='adm'");await goto('duel');await pg.wait_for_timeout(2500)
        for k in range(30):
            st=await ev("(()=>{const {S,D}=SC.duel._dbg();return [S.phase,S.active,D.busy,document.querySelector('#scryBox').classList.contains('on')]})()")
            if st[3]:break
            if st[0]=='plan' and st[1]=='p' and not st[2]:await ev("document.querySelector('#btnEnd').click()")
            await pg.wait_for_timeout(700)
        R['scryShown']=st;await pg.screenshot(path=S+'adm_scry.png')
        h0=await ev("SC.duel._dbg().S.sides.p.hand.length")
        await ev("document.querySelector('#scryBox .dcard').click()");await pg.wait_for_timeout(1500)
        R['afterScry']=await ev("(()=>{const {S}=SC.duel._dbg();return [S.phase,S.sides.p.hand.length]})()");R['h0']=h0
        print(json.dumps(R,ensure_ascii=False));print('errs',errs);await b.close()
asyncio.run(main())
