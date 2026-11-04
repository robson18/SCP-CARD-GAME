import asyncio,random,json,time
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/rooms/'
import os;os.makedirs(S,exist_ok=True)
rnd=random.Random(5)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.evaluate("localStorage.setItem('scp-card-save',JSON.stringify({tutDone:true,met:{eng:1}}))");await pg.reload();await pg.wait_for_timeout(700)
        ev=pg.evaluate;rep={}
        await ev("document.querySelector('#boot').style.display='none'")
        for room,npc in [('lab','PESQUISADORA'),('eng','ENGENHEIRO-CHEFE')]:
            R={'stuck':0,'inWall':0,'overlapWalker':0,'walkerInWall':0,'maxStill':0,'visited':set()}
            await ev(f"go('{room}')");await pg.wait_for_timeout(900)
            still=0;last=None;t0=time.time()
            while time.time()-t0<70:
                k=rnd.choice(['w','a','s','d','w','w','a','d']);k2=rnd.choice([None,None,'a','d','w','s'])
                sh=rnd.random()<.3
                if sh:await pg.keyboard.down('Shift')
                await pg.keyboard.down(k)
                if k2 and k2!=k:await pg.keyboard.down(k2)
                await pg.wait_for_timeout(rnd.choice([150,400,800]))
                await pg.keyboard.up(k)
                if k2 and k2!=k:await pg.keyboard.up(k2)
                if sh:await pg.keyboard.up('Shift')
                o=await ev(f"""(()=>{{if(scene!=='{room}')return {{scene}};const d=SC['{room}']._dbg(),L=d.L;
                 const dirs=[[6,0],[-6,0],[0,6],[0,-6]].filter(([a,b])=>d.free(L.x+a,L.y+b)).length;
                 const W=('{room}'==='eng')?ENGW.map(w=>({{x:w.x,y:w.y,d:Math.hypot(w.x-L.x,(w.y-L.y)*1.4)}})):[];
                 return {{scene,x:L.x,y:L.y,ok:d.ok,dirs,W}}}})()""")
                if o['scene']!=room:
                    await ev(f"go('{room}','back')");await pg.wait_for_timeout(900);continue
                R['visited'].add((int(o['x']//60),int(o['y']//60)))
                if not o['ok']:R['inWall']+=1
                if o['dirs']==0:R['stuck']+=1
                for w in o['W']:
                    if w['d']<20:R['overlapWalker']+=1
                pos=(round(o['x']),round(o['y']))
                still=still+1 if pos==last else 0;last=pos;R['maxStill']=max(R['maxStill'],still)
            # caminhantes nunca dentro de móveis (checa contra colisões estáticas)
            if room=='eng':
                bad=await ev("(()=>{const d=SC.eng._dbg();let n=0;for(let i=0;i<300;i++){}return ENGW.filter(w=>!d.free(w.x,w.y+0)).length})()")
                R['walkerInWall']=bad
            R['visited']=len(R['visited'])
            # conversa pelo balão e retorno
            bub='#bubHit' if room=='lab' else '#engBub'
            await ev(f"(()=>{{const d=SC['{room}']._dbg();d.L.x={727 if room=='lab' else 772};d.L.y={900 if room=='lab' else 900}}})()")
            await ev(f"document.querySelector('{bub}').click()");await pg.wait_for_timeout(1400)
            R['dlgName']=await ev("document.querySelector('#dlgName').textContent");R['dlgScene']=await ev('scene')
            await pg.screenshot(path=S+room+'_dlg.png')
            await pg.keyboard.press('Escape');await pg.wait_for_timeout(1100);R['escBack']=await ev('scene')
            # saída pela porta
            await ev(f"(()=>{{const d=SC['{room}']._dbg();d.L.x={727 if room=='lab' else 772};d.L.y={1040 if room=='lab' else 985}}})()")
            await pg.keyboard.down('s');await pg.wait_for_timeout(1200);await pg.keyboard.up('s');await pg.wait_for_timeout(1000)
            R['exit']=await ev("scene");R['mapNode']=await ev("SC.map._dbg().P.at")
            rep[room]=R
        # celular na engenharia
        await ev("SAVE.mobile=false;Mobile.toggle();go('eng')");await pg.wait_for_timeout(1000)
        rep['mobile_stick_visible']=await ev("getComputedStyle(document.querySelector('#mstick')).display")
        await ev("SAVE.mobile=true;Mobile.toggle()")
        print(json.dumps(rep,ensure_ascii=False,indent=1));print('errs',errs)
        await b.close()
asyncio.run(main())
