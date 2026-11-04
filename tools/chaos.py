# Robô de caos: ações aleatórias em todas as cenas + checagens de invariantes da interface.
import asyncio,random,sys,json,time
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/chaos/'
import os;os.makedirs(S,exist_ok=True)
SEED=int(sys.argv[1]) if len(sys.argv)>1 else 1;DUR=float(sys.argv[2]) if len(sys.argv)>2 else 150
rnd=random.Random(SEED)
PROBE="""(()=>{const vis=['#sceneMenu','#sceneMap','#sceneLab','#sceneEng','#sceneDlg','#sceneDuel'].filter(s=>getComputedStyle(document.querySelector(s)).display!=='none');
 const o={scene,busy,ui:UI.cur,tty:TTY.on,vis,fade:+getComputedStyle(document.querySelector('#fade')).opacity};
 if(scene==='map'){const d=SC.map._dbg();o.px=d.P.x;o.py=d.P.y;o.pok=d.okPos(d.P.x,d.P.y);o.free=d.P.free}
 if(scene==='lab'||scene==='eng'){const d=SC[scene]._dbg();o.lx=d.L.x;o.ly=d.L.y;o.lok=d.ok}
 if(scene==='duel'){const d=SC.duel._dbg();if(d.S){o.dact=d.S.active;o.dphase=d.S.phase;o.dwin=d.S.winner;o.dturn=d.S.turn;o.dbusy=d.D.busy;o.dmode=d.D.mode;
   o.res=document.querySelector('#dResult').classList.contains('on');o.hand=d.S.sides.p.hand.length;o.handDom=document.querySelectorAll('#handL .dcard').length;
   o.fieldDom=document.querySelectorAll('#fldP .dcard').length;o.field=d.S.sides.p.field.filter(Boolean).length;o.efieldDom=document.querySelectorAll('#fldE .dcard').length;o.efield=d.S.sides.e.field.filter(Boolean).length}}
 return o})()"""
KEYS=['Escape','Enter',' ','e','q','z','c','m','p','Shift','w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append('pageerror: '+str(e)));pg.on('console',lambda m:errs.append('console: '+m.text) if m.type=='error' else None)
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.wait_for_timeout(700)
        await pg.evaluate("document.querySelector('#boot').style.display='none'")
        issues=[];seen={};turns=set();t0=time.time();last_turn=None;turn_since=time.time();busy_since=None;steps=0;hist=[]
        async def flag(kind,info):
            if any(i['kind']==kind for i in issues):return
            fn=S+f's{SEED}_{len(issues)}.png';await pg.screenshot(path=fn);issues.append({'kind':kind,'info':info,'shot':fn,'recent':hist[-12:]})
        while time.time()-t0<DUR:
            steps+=1;r=rnd.random()
            try:
                if r<.06:
                    sc=rnd.choice(['map','lab','eng','dlg','duel','duel','menu']);hist.append('go '+sc);await pg.evaluate(f"go('{sc}')");await pg.wait_for_timeout(rnd.choice([50,400,700]))
                elif r<.40:
                    k=rnd.choice(KEYS);hold=rnd.choice([0,0,80,300,900]);hist.append(f'key {k} {hold}')
                    if hold:await pg.keyboard.down(k);await pg.wait_for_timeout(hold);await pg.keyboard.up(k)
                    else:await pg.keyboard.press(k)
                elif r<.70:
                    # clique em algo interativo visível
                    sel=rnd.choice(['#handL .dcard','.slotHit','#fldE .dcard','#fldP .dcard','#btnEnd','#btnEmerg','.abtn','#dlgSvg polygon','#dlgBox','.mk','#menu .btn','.hit','#cy','#dAgain','#dExit'])
                    n=await pg.evaluate(f"(()=>{{const l=[...document.querySelectorAll('{sel}')].filter(e=>e.offsetParent!==null||e.tagName==='polygon');if(!l.length)return 0;const e=l[Math.floor(Math.random()*l.length)];e.dispatchEvent(new MouseEvent('click',{{bubbles:true}}));return l.length}})()")
                    hist.append(f'click {sel} ({n})')
                else:
                    x=rnd.randint(0,1671);y=rnd.randint(0,940);hist.append(f'mouse {x},{y}');await pg.mouse.click(x,y)
                await pg.wait_for_timeout(rnd.choice([10,40,120,250]))
                o=await pg.evaluate(PROBE)
            except Exception as e:
                await flag('exceção do robô',str(e)[:200]);continue
            seen[o['scene']]=seen.get(o['scene'],0)+1
            if 'dturn' in o:turns.add((o.get('dwin'),o['dturn']))
            # ---- invariantes ----
            if len(o['vis'])!=1 and not o['busy']:await flag('cenas visíveis ≠ 1',o)
            if o['fade']>0.5 and not o['busy']:
                await pg.wait_for_timeout(1500);o2=await pg.evaluate(PROBE)
                if o2['fade']>0.5 and not o2['busy']:await flag('tela preta (fade preso)',o2)
            if o.get('pok') is False:await flag('personagem fora da estrada',o)
            if o.get('lok') is False:await flag('personagem dentro de móvel/parede no lab',o)
            if o['scene']=='duel' and 'dact' in o:
                if o['dturn']!=last_turn:last_turn=o['dturn'];turn_since=time.time()
                if not o['dwin'] and not o['ui'] and time.time()-turn_since>40:await flag('duelo parado (turno não avança)',o)
                if o['dact']=='p' and o['dbusy'] and not o['dwin']:
                    busy_since=busy_since or time.time()
                    if time.time()-busy_since>25:await flag('jogador travado (busy)',o)
                else:busy_since=None
                if not o['dbusy'] and (o['hand']!=o['handDom'] or o['field']!=o['fieldDom'] or o['efield']!=o['efieldDom']):
                    await pg.wait_for_timeout(300);o2=await pg.evaluate(PROBE)
                    if o2.get('dbusy') is False and (o2['hand']!=o2['handDom'] or o2['field']!=o2['fieldDom'] or o2['efield']!=o2['efieldDom']):await flag('tela do duelo diferente do estado',o2)
            else:turn_since=time.time();busy_since=None
            if errs:await flag('erro de JavaScript',errs[:3]);errs.clear()
        print(json.dumps({'seed':SEED,'steps':steps,'seen':seen,'duelTurns':len(turns),'issues':issues},ensure_ascii=False,indent=1))
        await b.close()
asyncio.run(main())
