# Robô de duelo: joga partidas completas pela interface (cliques reais), checando tela × estado.
import asyncio,random,sys,json,time
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/chaos/'
SEED=int(sys.argv[1]) if len(sys.argv)>1 else 1;GAMES=int(sys.argv[2]) if len(sys.argv)>2 else 3
rnd=random.Random(SEED)
ST="""(()=>{const d=SC.duel._dbg();if(!d.S)return null;const S=d.S;return{scene,act:S.active,phase:S.phase,win:S.winner,turn:S.turn,busy:d.D.busy,mode:d.D.mode,
 res:document.querySelector('#dResult').classList.contains('on'),pc:S.sides.p.pc,rr:S.sides.p.rr,
 hand:S.sides.p.hand.length,handDom:document.querySelectorAll('#handL .dcard').length,
 f:S.sides.p.field.map(u=>u?u.uid+':'+u.hp+':'+CombatEngine.atkOf(u):''),fd:[...document.querySelectorAll('#fldP .dcard')].map(e=>e.dataset.uid+':'+e.querySelector('.st.h b').textContent+':'+e.querySelector('.st.a b').textContent),
 e:S.sides.e.field.map(u=>u?u.uid+':'+u.hp+':'+CombatEngine.atkOf(u):''),ed:[...document.querySelectorAll('#fldE .dcard')].map(e=>e.dataset.uid+':'+e.querySelector('.st.h b').textContent+':'+e.querySelector('.st.a b').textContent),
 pvE:document.querySelector('#pvE').textContent,pvP:document.querySelector('#pvP').textContent,hpE:S.sides.e.hp,hpP:S.sides.p.hp,
 pcTxt:document.querySelector('#pcBox i').textContent,pcMax:S.sides.p.pcMax,rrTxt:document.querySelector('#rrP b').textContent}})()"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.evaluate("localStorage.setItem('scp-duel-speed','6');localStorage.setItem('scp-card-save',JSON.stringify({tutDone:true}))");await pg.reload();await pg.wait_for_timeout(700)
        HD="['682','682','682','3008','3008','3008','096','096','096','106','106','049','049','043','043','127','127','007','074','074']"
        if len(sys.argv)>3 and sys.argv[3]=='new':HD="['158','158','088','088','138','138','119','119','075','075','072','072','082','082','054','054','060','060','008','008']"
        if len(sys.argv)>3 and sys.argv[3]=='mix':HD="['158','088','138','119','075','072','082','054','060','008','127','007','106','074','043','049','682','3008','096','060']"
        await pg.evaluate(f"window.__DECKS={{p:{HD},e:{HD}}}")
        await pg.evaluate("document.querySelector('#boot').style.display='none';go('duel')");await pg.wait_for_timeout(1500)
        issues=[];results=[];fc_mism=[]
        async def flag(k,i):
            if any(x['kind']==k for x in issues):return
            fn=S+f'duel{SEED}_{len(issues)}.png';await pg.screenshot(path=fn);issues.append({'kind':k,'info':i,'shot':fn})
        g=0;t0=time.time();wait_since=time.time()
        while g<GAMES and time.time()-t0<600:
            o=await pg.evaluate(ST)
            if o is None or o['scene']!='duel':
                sc=await pg.evaluate('scene')
                if sc=='dlg':
                    won=await pg.evaluate("SC.duel._dbg().S.winner==='p'");results.append('win' if won else 'loss');g+=1
                    for _ in range(12):
                        if await pg.evaluate("scene")!='dlg' or await pg.evaluate("document.querySelector('#dlgChoice').classList.contains('on')"):break
                        await pg.keyboard.press('Enter');await pg.wait_for_timeout(300)
                    await pg.wait_for_timeout(700);sc2=await pg.evaluate('scene')
                    if won and sc2!='lab':await flag('conversa de vitória não volta à sala',sc2)
                    if not won:
                        if not await pg.evaluate("document.querySelector('#dlgChoice').classList.contains('on')"):await flag('derrota sem botões de revanche',sc2)
                        else:
                            await pg.evaluate("document.querySelector('#chDuel').click()");await pg.wait_for_timeout(400)
                            await pg.evaluate("document.querySelector('#dlgSvg polygon').dispatchEvent(new MouseEvent('click',{bubbles:true}))");await pg.wait_for_timeout(1500);continue
                    await pg.evaluate("go('duel')");await pg.wait_for_timeout(1500);continue
                await pg.wait_for_timeout(300);continue
            if o['res']:
                await flag('tela antiga de resultado apareceu',o);await pg.evaluate("document.querySelector('#dAgain').click()");await pg.wait_for_timeout(1500);continue
            if o['busy'] or o['act']!='p':
                if time.time()-wait_since>30:await flag('duelo travado',o)
                await pg.wait_for_timeout(150);continue
            wait_since=time.time()
            # coerência tela × estado (quando parado)
            fs=[x for x in o['f'] if x];es=[x for x in o['e'] if x]
            if sorted(fs)!=sorted(o['fd']) or sorted(es)!=sorted(o['ed']):await flag('cartas na tela ≠ estado',o)
            if o['hand']!=o['handDom']:await flag('mão na tela ≠ estado',o)
            if o['pvE']!=str(o['hpE']) or o['pvP']!=str(o['hpP']):await flag('PV na tela ≠ estado',o)
            if o['pcTxt']!=f"{o['pc']}/{o['pcMax']}" or o['rrTxt']!=str(o['rr']):await flag('PC/RR na tela ≠ estado',o)
            # ação aleatória válida pela interface
            r=rnd.random()
            if r<.55:
                n=await pg.evaluate("document.querySelectorAll('#handL .dcard:not(.nope)').length")
                if n:
                    await pg.evaluate(f"document.querySelectorAll('#handL .dcard:not(.nope)')[{rnd.randrange(n)}].click()");await pg.wait_for_timeout(60)
                    k=await pg.evaluate("document.querySelectorAll('.slotHit.ok').length")
                    if k:
                        await pg.evaluate(f"document.querySelectorAll('.slotHit.ok')[{rnd.randrange(k)}].click()");await pg.wait_for_timeout(80)
                        for _ in range(2):
                            t=await pg.evaluate("document.querySelectorAll('#fldE .dcard.tg').length")
                            if t:await pg.evaluate(f"document.querySelectorAll('#fldE .dcard.tg')[{rnd.randrange(t)}].click()");await pg.wait_for_timeout(60)
                        if await pg.evaluate("SC.duel._dbg().D.mode==='pest'"):await pg.keyboard.press('Enter')
                        if await pg.evaluate("!!document.querySelector('#cy')"):
                            await pg.evaluate("document.querySelector(Math.random()<.6?'#cy':'#cx').click()")
                    else:await pg.mouse.click(5,5,button='right')
                    continue
            if r<.65:await pg.evaluate("document.querySelector('#btnEmerg').click()");await pg.wait_for_timeout(60);continue
            if r<.7:await pg.mouse.click(5,5,button='right');continue
            await pg.evaluate("document.querySelector('#btnEnd').dispatchEvent(new MouseEvent('mouseenter'))");await pg.wait_for_timeout(40)
            pre=await pg.evaluate("(()=>{const S=SC.duel._dbg().S;return {ot:S.log.filter(x=>x.type==='OVERTIME'&&x.side==='e').reduce((a,x)=>a+x.amount,0),hp:S.sides.e.hp,f:S.sides.e.field.map(u=>u&&u.uid),fc:[...document.querySelectorAll('.fcast')].map(x=>x.textContent)}})()")
            await pg.evaluate("document.querySelector('#btnEnd').click()")
            for _ in range(100):
                if await pg.evaluate("(()=>{const S=SC.duel._dbg().S;return !S||S.winner||S.active==='e'||S.phase!=='plan'})()"):break
                await pg.wait_for_timeout(50)
            post=await pg.evaluate("(()=>{const S=SC.duel._dbg().S;return {ot:S.log.filter(x=>x.type==='OVERTIME'&&x.side==='e').reduce((a,x)=>a+x.amount,0),hp:S.sides.e.hp,f:S.sides.e.field.map(u=>u&&u.uid),win:S.winner}})()")
            fcPV=sum(int(t.split('−')[1].split()[0]) for t in pre['fc'] if 'PV' in t)
            if not post['win'] and pre['hp']-post['hp']-(post['ot']-pre['ot'])!=fcPV and len(pre['fc'])>0:
                fc_mism.append((pre['fc'],pre['hp'],post['hp']))
            continue
            await pg.evaluate("document.querySelector('#btnEnd').click()");await pg.wait_for_timeout(200)
        if errs:issues.append({'kind':'erro JS','info':errs[:5]})
        print(json.dumps({'seed':SEED,'results':results,'issues':issues,'forecast_mismatch':fc_mism[:6],'n_mism':len(fc_mism)},ensure_ascii=False,indent=1))
        await b.close()
asyncio.run(main())
