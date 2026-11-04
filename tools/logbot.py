import asyncio,random,json,time,os
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/rooms/';os.makedirs(S,exist_ok=True)
rnd=random.Random(9)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.evaluate("localStorage.setItem('scp-card-save',JSON.stringify({tutDone:true,met:{eng:1}}))");await pg.reload();await pg.wait_for_timeout(700)
        ev=pg.evaluate;R={'stuck':0,'inWall':0,'maxStill':0,'visited':set(),'shopOpened':0}
        await ev("document.querySelector('#boot').style.display='none'")
        # entrar pelo mapa
        await ev("(()=>{const d=SC.map._dbg();})()");await ev("go('map')");await pg.wait_for_timeout(900)
        await ev("SC.map._dbg();");await ev("(()=>{})()")
        await pg.wait_for_timeout(600)
        for _ in range(10):
            if await ev("scene")=='log':break
            await ev("go('log')");await pg.wait_for_timeout(700)
        R['entered']=await ev("scene")
        still=0;last=None;t0=time.time()
        while time.time()-t0<70:
            k=rnd.choice(['w','a','s','d','w','w','a','d','d']);k2=rnd.choice([None,None,'a','d','w','s'])
            sh=rnd.random()<.3
            if sh:await pg.keyboard.down('Shift')
            await pg.keyboard.down(k)
            if k2 and k2!=k:await pg.keyboard.down(k2)
            await pg.wait_for_timeout(rnd.choice([150,400,800]))
            await pg.keyboard.up(k)
            if k2 and k2!=k:await pg.keyboard.up(k2)
            if sh:await pg.keyboard.up('Shift')
            if rnd.random()<.08:
                await pg.keyboard.press('e');await pg.wait_for_timeout(700)
                if await ev("!!(OV.cur&&OV.cur.id==='shop')"):R['shopOpened']+=1;await pg.keyboard.press('Escape');await pg.wait_for_timeout(300)
            o=await ev("""(()=>{if(scene!=='log')return {scene};const d=SC.log._dbg(),L=d.L;const dirs=[[6,0],[-6,0],[0,6],[0,-6]].filter(([a,b])=>d.free(L.x+a,L.y+b)).length;return {scene,x:L.x,y:L.y,ok:d.ok,dirs}})()""")
            if o['scene']!='log':
                await ev("go('log','back')");await pg.wait_for_timeout(900);continue
            R['visited'].add((int(o['x']//60),int(o['y']//60)))
            if not o['ok']:R['inWall']+=1
            if o['dirs']==0:R['stuck']+=1
            pos=(round(o['x']),round(o['y']));still=still+1 if pos==last else 0;last=pos;R['maxStill']=max(R['maxStill'],still)
        R['visited']=len(R['visited'])
        await pg.screenshot(path=S+'log_walk.png')
        # clique direto na máquina abre a loja
        await ev("document.querySelector('#vmHit').click()");await pg.wait_for_timeout(900);R['clickShop']=await ev("OV.cur&&OV.cur.id")
        # 3 pacotes seguidos pelo teclado
        cnt0=await ev("Object.values(COLL().owned).reduce((a,b)=>a+b,0)")
        for i in range(3):
            await pg.keyboard.press('e');await pg.wait_for_timeout(600);await pg.keyboard.press('e');await pg.wait_for_timeout(2800)
            for j in range(6):await pg.keyboard.press('e');await pg.wait_for_timeout(350)
            await pg.wait_for_timeout(400)
        R['afterPacks']=await ev("OV.cur&&OV.cur.id");R['gained']=await ev("Object.values(COLL().owned).reduce((a,b)=>a+b,0)")-cnt0;R['packs']=await ev("COLL().packs")
        # inventário bloqueado com a loja aberta; ESC fecha a loja; I abre inventário
        await pg.keyboard.press('i');await pg.wait_for_timeout(300);R['iInShop']=await ev("OV.cur&&OV.cur.id")
        await pg.keyboard.press('Escape');await pg.wait_for_timeout(300);await pg.keyboard.press('i');await pg.wait_for_timeout(400);R['inv']=await ev("OV.cur&&OV.cur.id")
        # não anda com o inventário aberto
        x0=await ev("SC.log._dbg().L.x");await pg.keyboard.down('a');await pg.wait_for_timeout(500);await pg.keyboard.up('a');R['movedWithInv']=abs(await ev("SC.log._dbg().L.x")-x0)>1
        # tirar e colocar cartas no baralho
        await ev("Inv._dbg().rem(COLL().deck[0])");R['deckAfterRemove']=await ev("COLL().deck.length")
        await ev("Inv._dbg().add(Object.keys(COLL().owned)[3])");R['deckAfterAdd']=await ev("COLL().deck.length")
        await ev("Inv._dbg().add(Object.keys(COLL().owned)[3])");R['deckOver']=await ev("COLL().deck.length")
        await pg.keyboard.press('i');await pg.wait_for_timeout(300);R['invClosed']=await ev("OV.cur")
        # saída pela porta
        await ev("(()=>{const d=SC.log._dbg();d.L.x=766;d.L.y=985})()")
        await pg.keyboard.down('s');await pg.wait_for_timeout(1200);await pg.keyboard.up('s');await pg.wait_for_timeout(1000)
        R['exit']=await ev("scene");R['mapNode']=await ev("SC.map._dbg().P.at")
        # I no mapa
        await pg.keyboard.press('i');await pg.wait_for_timeout(300);R['invOnMap']=await ev("OV.cur&&OV.cur.id");await pg.keyboard.press('Escape');await pg.wait_for_timeout(300)
        # reabre a logística pelo mapa (E no nó)
        await pg.keyboard.press('e');await pg.wait_for_timeout(1200);R['reenter']=await ev("scene")
        # duelo usa o baralho do inventário
        await ev("COLL().deck=['158','158','158','088','088','088','138','138','138','119','119','119','075','075','075','072','072','072','054','054'];Object.assign(COLL().owned,{'158':3,'088':3,'138':3,'119':3,'075':3,'072':3,'054':3});persist();CUR_NPC='pes'");await pg.wait_for_timeout(800)
        for _ in range(10):
            if await ev("scene")=='duel':break
            await ev("go('duel')");await pg.wait_for_timeout(700)
        await pg.wait_for_timeout(1500)
        R['duelDeckOk']=await ev("(()=>{const S=SC.duel._dbg().S,x=S.sides.p;const all=x.deck.concat(x.hand).map(c=>c.def);return all.every(d=>['158','088','138','119','075','072','054'].includes(d))&&all.length===20})()")
        R['oppDeck']=await ev("(()=>{const S=SC.duel._dbg().S,x=S.sides.e;return x.deck.concat(x.hand).map(c=>c.def).sort().join(',')})()")
        print(json.dumps(R,ensure_ascii=False,indent=1));print('errs',errs)
        await b.close()
asyncio.run(main())
