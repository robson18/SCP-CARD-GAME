# Teste de movimentação do sprite novo: todas as direções, andando e correndo, em todas as cenas
import asyncio,json,sys
from playwright.async_api import async_playwright
S='/tmp/claude-0/-home-claude/88112ec5-7ccd-5166-abee-922828468ee4/scratchpad/mv/'
ROUNDS=int(sys.argv[1]) if len(sys.argv)>1 else 2
EL={'map':'#pl','lab':'#lpl','eng':'#epl','log':'#gpl','adm':'#apl'}
EXP_WALK={'right':0,'left':1,'down':2,'up':3};EXP_RUN={'right':4,'left':5,'down':6,'up':7};STAND={'right':8,'left':9,'up':10}
KEY={'right':'ArrowRight','left':'ArrowLeft','down':'ArrowDown','up':'ArrowUp'}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1672,'height':941})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/game/scp_card_game.html');await pg.evaluate("localStorage.setItem('scp-card-save',JSON.stringify({tutDone:true,met:{eng:1}}))");await pg.reload();await pg.wait_for_timeout(800)
        ev=pg.evaluate;await ev("document.querySelector('#boot').style.display='none'")
        await ev("""window.__rec=[];(function r(){const s=window.__sel&&document.querySelector(window.__sel);if(s&&window.__on){const cs=s.style;window.__rec.push([cs.backgroundPosition,cs.transform])}requestAnimationFrame(r)})()""")
        probs=[];stats={}
        for rnd in range(ROUNDS):
          for sc in ['map','lab','eng','log','adm']:
            for _ in range(10):
                if await ev("scene")==sc:break
                await ev(f"go('{sc}')");await pg.wait_for_timeout(700)
            await pg.wait_for_timeout(500)
            sel=EL[sc];await ev(f"window.__sel='{sel}'")
            # posição central segura
            if sc!='map':await ev(f"(()=>{{const d=SC['{sc}']._dbg();d.L.x={{lab:727,eng:772,log:766,adm:770}}['{sc}'];d.L.y={{lab:860,eng:880,log:700}}['{sc}']}})()")
            PW=await ev(f"(()=>{{const e=document.querySelector('{sel}');return parseFloat(e.style.width)||e.offsetWidth}})()");PH=await ev(f"(()=>{{const e=document.querySelector('{sel}');return parseFloat(e.style.height)||e.offsetHeight}})()")
            for mode in ['walk','run']:
              for d in ['right','left','down','up']:
                # recoloca o boneco num ponto livre antes de cada teste (para não sair da sala)
                if sc!='map':await ev(f"(()=>{{const d=SC['{sc}']._dbg();d.L.x={{lab:727,eng:772,log:766,adm:770}}['{sc}'];d.L.y={{lab:700,eng:760,log:600,adm:700}}['{sc}'];d.L.face='down'}})()")
                else:await ev("(()=>{const d=SC.map._dbg();d.P.x=805;d.P.y=505;d.P.free=true;d.P.at=null})()")
                if await ev("scene")!=sc:probs.append(f'{sc}: saiu da cena');break
                if mode=='run':await pg.keyboard.down('Shift')
                await ev("window.__rec=[];window.__on=1")
                await pg.keyboard.down(KEY[d]);await pg.wait_for_timeout(1500 if sc=='map' else 500)
                if rnd==0 and sc in('lab','map'):
                    await pg.screenshot(path=S+f'{sc}_{mode}_{d}.png')
                await pg.keyboard.up(KEY[d])
                if mode=='run':await pg.keyboard.up('Shift')
                await pg.wait_for_timeout(250)
                rec=await ev("window.__on=0;window.__rec")
                cells=[];
                for bp,tf in rec:
                    try:x,y=[abs(float(v.replace('px',''))) for v in bp.split()];cells.append((round(y/PH),round(x/PW)))
                    except Exception:pass
                moving=[c for c in cells[:max(1,len(cells)-int(len(cells)*.25))]]
                rows={}
                for r,c in moving:rows.setdefault(r,set()).add(c)
                want=(EXP_RUN if mode=='run' else EXP_WALK)[d]
                stats[f'{sc} {mode} {d}']={r:len(v) for r,v in rows.items()}
                if want not in rows:probs.append(f'{sc} {mode} {d}: linha {want} nunca apareceu {list(rows)}')
                bad=[r for r in rows if r not in (want,8,9,10,11)]
                if bad:probs.append(f'{sc} {mode} {d}: linhas erradas {bad}')
                endr,endc=cells[-1]
                exp_end=(8,STAND[d]) if d!='down' else (8,None)
                if endr!=8 or (d!='down' and endc!=STAND[d]):probs.append(f'{sc} {mode} {d}: parado em {cells[-1]} (esperado {exp_end})')
                # o boneco andou para o lado certo?
                def pos(tf):
                    import re;m=re.findall(r'(-?[\d.]+)px',tf);return float(m[0]),float(m[1])
                try:
                    x0,y0=pos(rec[2][1]);x1,y1=pos(rec[-1][1]);dx,dy=x1-x0,y1-y0
                    ok={'right':dx>5,'left':dx<-5,'down':dy>5,'up':dy<-5}[d]
                    if not ok:probs.append(f'{sc} {mode} {d}: não se moveu certo dx={dx:.0f} dy={dy:.0f}')
                except Exception as e:probs.append(f'{sc} {mode} {d}: sem posição {e}')
            # diagonais
            for a,c in [('up','right'),('down','left'),('up','left'),('down','right')]:
                await ev("window.__rec=[];window.__on=1")
                await pg.keyboard.down(KEY[a]);await pg.keyboard.down(KEY[c]);await pg.wait_for_timeout(500);await pg.keyboard.up(KEY[a]);await pg.keyboard.up(KEY[c]);await pg.wait_for_timeout(150)
                rec=await ev("window.__on=0;window.__rec")
            # interação
            if sc!='map':
                pass
        print(json.dumps({'problemas':probs,'erros':errs},ensure_ascii=False,indent=1))
        print(json.dumps(stats))
        await b.close()
asyncio.run(main())
