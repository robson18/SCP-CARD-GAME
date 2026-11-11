import base64,json,re,sys,os
import os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
def rd(p):return open(R+p,encoding='utf-8').read()
src=rd('src/merged.src.html')
def sub(old,new,cnt=1):
    global src
    assert src.count(old)==cnt,(old[:70],src.count(old))
    src=src.replace(old,new)
# sprite compartilhado
sub("background:url(@@A:asset03.png@@) no-repeat","background:var(--spr) no-repeat")
# CSS / HTML
sub("</style>",rd('src/new.css')+"\n</style>")
sub('  <div id="crt"></div>',rd('src/new.html')+'\n  <div id="crt"></div>')
# gerenciador de cenas
sub("const SC={menu:null,map:null};","const SC={menu:null,map:null,lab:null,dlg:null,duel:null};")
sub("$('#sceneMenu').style.display=to==='menu'?'block':'none';$('#sceneMap').style.display=to==='map'?'block':'none';",
    "Object.entries({menu:'#sceneMenu',map:'#sceneMap',lab:'#sceneLab',eng:'#sceneEng',log:'#sceneLog',adm:'#sceneAdm',safe:'#sceneSafe',intro:'#sceneIntro',dlg:'#sceneDlg',duel:'#sceneDuel'}).forEach(([k,s])=>$(s).style.display=k===to?'block':'none');")
# mapa -> laboratório
sub("const bad=(d&&!isDone(d.n)&&d.n!==nextDuel())||node==='d_dome';","const bad=(d&&node!=='d_pes'&&node!=='d_eng'&&node!=='d_log'&&node!=='d_adm'&&node!=='d_safe'&&!isDone(d.n)&&d.n!==nextDuel())||node==='d_dome';")
sub("function promptFor(node){const d=duelAt(node);\n","function promptFor(node){const d=duelAt(node);\n if(node==='d_pes')return{t:'<b>E</b> Entrar — Laboratório de Pesquisa',lock:0};\n if(node==='d_eng')return{t:'<b>E</b> Entrar — Setor de Engenharia',lock:0};\n if(node==='d_log')return{t:'<b>E</b> Entrar — Logística',lock:0};\n if(node==='d_adm')return{t:'<b>E</b> Entrar — Administração',lock:0};\n if(node==='d_safe')return{t:'<b>E</b> Entrar — Setor Safe',lock:0};\n")
sub("function openFor(node){\n const d=duelAt(node);\n","function openFor(node){\n if(node==='d_pes'){go('lab');return}\n if(node==='d_eng'){go('eng');return}\n if(node==='d_log'){go('log');return}\n if(node==='d_adm'){go('adm');return}\n if(node==='d_safe'){go('safe');return}\n const d=duelAt(node);\n")
sub("Object.keys(SHOPS).forEach(k=>mk[k].className='mk shop');","mk.d_pes.className='mk lab';mk.d_pes.textContent='LAB';mk.d_eng.className='mk lab';mk.d_eng.textContent='ENG';Object.keys(SHOPS).forEach(k=>mk[k].className='mk shop');mk.d_log.className='mk lab';mk.d_log.textContent='LOG';mk.d_adm.className='mk lab';mk.d_adm.textContent='ADM';mk.d_safe.className='mk lab';mk.d_safe.textContent='SAFE';")
sub("function enter(){const c=adj.PLAZA[0];","function enter(pre){const c=adj.PLAZA[0];")
sub(" route=null;goal=null;openOnArrive=false;blur();refreshMarkers();drawMini();const h=$('#help')",
    " if(pre==='fromLab'||pre==='fromEng'||pre==='fromLog'||pre==='fromAdm'||pre==='fromSafe'){const nd={fromLab:'d_pes',fromEng:'d_eng',fromLog:'d_log',fromAdm:'d_adm',fromSafe:'d_safe'}[pre],c2=adj[nd][0];P.e=c2.e;P.s=c2.start?0:c2.e.len;P.at=nd;P.face='down';const q2=posOn(P.e,P.s);P.x=q2.x;P.y=q2.y}\n route=null;goal=null;openOnArrive=false;blur();refreshMarkers();drawMini();const h=$('#help')")

# ---- mapa: base limpa + efeitos vivos, minimapa limpo, movimento livre
sub('<img id="map" alt="" src="@@A:asset05.png@@">','<img id="map" alt="" src="@@A:map_base.webp@@">\n  <canvas id="fxTrees" width="1672" height="941"></canvas><canvas id="fxWater" width="1672" height="941"></canvas><canvas id="fxCloud" width="418" height="235"></canvas>')
sub("mx=mc.getContext('2d'),mapImg=$('#map');","mx=mc.getContext('2d'),mapImg=new Image();mapImg.src='@@A:minimap.webp@@';")
sub("const P={e:null,s:0,at:'PLAZA',face:'down',moving:false,","const P={e:null,s:0,at:'PLAZA',face:'down',free:false,moving:false,")
sub("const WALK=190,RUN=330;","""const WALK=190,RUN=330,LANE=17;
const PTS=[];edges.forEach(e=>{for(let s=0;s<=e.len;s+=5){const q=posOn(e,s);PTS.push([q.x,q.y,e,s])}});
function nearEdge(x,y){let b=1e9;for(const p of PTS){const d=(p[0]-x)**2+(p[1]-y)**2;if(d<b)b=d}return Math.sqrt(b)}
function snapToGraph(){let b=1e9,q=null;for(const p of PTS){const d=(p[0]-P.x)**2+(p[1]-P.y)**2;if(d<b){b=d;q=p}}
 P.e=q[2];P.s=q[3];P.at=null;P.free=false;P.x=q[0];P.y=q[1]}
function freeStep(ix,iy,sp,dt){P.free=true;P.at=null;const m=Math.hypot(ix,iy)||1;let mv=false;
 const okA=(x,y)=>nearEdge(x,y)<=LANE||Math.hypot(x-805,(y-505)*1.3)<72,inside=okA(P.x,P.y),ok=(x,y)=>okA(x,y)||!inside;
 mv=slideMove(P,ix/m,iy/m,sp*dt,ok);
 if(!mv){let b=1e9,q=null;for(const p of PTS){const d=(p[0]-P.x)**2+(p[1]-P.y)**2;if(d<b){b=d;q=p}}
  const tt=tang(q[2],q[3],1),dd=(tt[0]*ix+tt[1]*iy)/m;if(Math.abs(dd)>.2){const sg=dd>0?1:-1,st=sp*dt*Math.max(.6,Math.abs(dd)),x2=P.x+tt[0]*sg*st,y2=P.y+tt[1]*sg*st;if(ok(x2,y2)){P.x=x2;P.y=y2;mv=true}}}
 P.moving=mv;P.face=Math.abs(ix)>Math.abs(iy)*1.15?(ix>0?'right':'left'):(iy>0?'down':'up')}""")
sub("function goTo(node,open){if(UI.cur||P.anim)return;goal=node;openOnArrive=!!open;","function goTo(node,open){if(UI.cur||P.anim)return;if(P.free)snapToGraph();goal=node;openOnArrive=!!open;")
sub(" let dir=0;const sp=keys.shift?RUN:WALK;\n"," let dir=0;const sp=keys.shift?RUN:WALK;\n if(manual){freeStep(ix,iy,sp,dt);return}\n if(P.free){if(route&&route.length)snapToGraph();else{P.moving=false;return}}\n")
sub("P.face='down';P.moving=false;P.anim=null;P.animT=0;const q=posOn(P.e,P.s);","P.face='down';P.free=false;P.moving=false;P.anim=null;P.animT=0;const q=posOn(P.e,P.s);")
sub("c2=adj[nd][0];P.e=c2.e;","c2=adj[nd][0];P.free=false;P.e=c2.e;")

sub("const[px,py]=tp(P.x,P.y);if(Math.floor(performance.now()/300)%2){mx.fillStyle='#fff';mx.fillRect(Math.round(px-3),Math.round(py-3),6,6)}mx.fillStyle='#f2c84b';mx.fillRect(Math.round(px-2),Math.round(py-2),4,4);",
 "const[px,py]=tp(P.x,P.y),pr=2+(performance.now()/90)%7;mx.strokeStyle='rgba(255,230,120,'+(1-pr/9)+')';mx.lineWidth=1;mx.strokeRect(Math.round(px-pr)+.5,Math.round(py-pr)+.5,Math.round(pr*2),Math.round(pr*2));mx.fillStyle='#000';mx.fillRect(Math.round(px-3),Math.round(py-3),6,6);mx.fillStyle='#ffe27a';mx.fillRect(Math.round(px-2),Math.round(py-2),4,4);")
sub(" let row,n,fps,flip=false;\n if(P.anim==='interact')"," let row,n,fps,flip=false,off=0;\n if(P.anim==='interact')")
sub(" else{row=ROW[P.face];n=1;fps=1}\n const fr=P.anim"," else{row=4;n=1;fps=1;off={right:4,left:5,up:6}[P.face]}\n const fr=P.anim")
sub("el.style.backgroundPosition=`-${fr*PW}px -${row*PH}px`","el.style.backgroundPosition=`-${(fr+off)*PW}px -${row*PH}px`")
sub("{row=6;n=6;fps=13;flip=P.face==='left'}else{row=ROW[P.face];n=8;fps=keys.shift?14:10}","{row=6;n=8;fps=14;flip=P.face==='left'}else{row=ROW[P.face];n=7;fps=keys.shift?13:9}")
sub("return{enter,leave(){blur()},key,keyup,blur}\n\n})();","return{enter,leave(){blur()},key,keyup,blur,_dbg:()=>({P,PTS,freeStep,UIcur:UI.cur,okPos:(x,y)=>nearEdge(x,y)<=LANE+1.5||Math.hypot(x-805,(y-505)*1.3)<73.5})}\n\n})();")
sub('<div class="row"><span>Tela cheia</span><div class="tog" id="tfs">ALTERNAR</div></div>','<div class="row"><span>Tela cheia</span><div class="tog" id="tfs">ALTERNAR</div></div>\n  <div class="row"><span>Modo celular (controles na tela)</span><div class="tog ${SAVE.mobile?\'on\':\'\'}" id="tmob">${SAVE.mobile?\'LIGADO\':\'DESLIGADO\'}</div></div>')
sub("  tg('#tcrt','crt');tg('#tfx','fx');","  tg('#tcrt','crt');tg('#tfx','fx');\n  $('#tmob').onclick=()=>{Mobile.toggle();const el=$('#tmob');el.classList.toggle('on',!!SAVE.mobile);el.textContent=SAVE.mobile?'LIGADO':'DESLIGADO';sHover()};")
sub("const s=Math.min(innerWidth/W,innerHeight/H);st.style.transform='scale('+s+')';","const s=Math.min(innerWidth/W,innerHeight/H);st.style.transform='scale('+s+')';document.documentElement.style.setProperty('--fs',s);")
sub('<meta name="viewport" content="width=device-width,initial-scale=1">','<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">')
# ---- SCP-001: estado salvo, nova operação zera o uso, compra no endgame, modo teste
sub("function persist(){","function S001(){SAVE.scp001=Object.assign({unlocked:false,usedOp:false,test:false},SAVE.scp001||{});return SAVE.scp001}\nfunction persist(){")
sub("function newRun(){SAVE.progress.done=[];SAVE.stats.runs++;persist();startRun()}","window.__startRun=startRun;\nfunction newRun(){SAVE.progress.done=[];SAVE.stats.runs++;S001().usedOp=false;persist();UI.close();go('intro')}")
sub("$('#rst').onclick=()=>{SAVE.progress.done=[];persist();","$('#rst').onclick=()=>{SAVE.progress.done=[];S001().usedOp=false;persist();")
sub(" if(SHOPS[node]){openWin(`<h2>MÁQUINA DE VENDA</h2>"," if(SHOPS[node]&&SAVE.progress.done.length>=6&&!S001().unlocked){openWin(`<h2 style=\"color:#e5ac30\">ITEM ANÔMALO DISPONÍVEL</h2><div class=\"sub\">// ${SHOPS[node].toUpperCase()} — ACESSO DE NÍVEL 5</div><div style=\"display:flex;justify-content:center;margin:8px 0\"><div style=\"width:150px;height:198px;background:url(@@A:card_001.webp@@) center/contain no-repeat;filter:drop-shadow(0 0 12px rgba(229,172,48,.6))\"></div></div><p style=\"text-align:center\">SCP-001 — O PRIMEIRO</p><p class=\"dim\" style=\"text-align:center\">Não entra no seu baralho. Pode se manifestar sozinho durante os duelos (1% por turno) e só pode ser usado uma vez por Operação de Contenção.</p><div class=\"act\"><button class=\"abtn alt\" id=\"buy1\">ADQUIRIR</button><button class=\"abtn\" id=\"x\">VOLTAR</button></div>`,'shop');back();$('#buy1').onclick=()=>{S001().unlocked=true;persist();closeWin();sWin();toast('SCP-001 ADQUIRIDO','Ele pode se manifestar nos duelos — 1% por turno')};return}\n if(SHOPS[node]){openWin(`<h2>MÁQUINA DE VENDA</h2>")
sub('  <div class="row"><span>Tela cheia</span><div class="tog" id="tfs">ALTERNAR</div></div>\n','  <div class="row"><span>Tela cheia</span><div class="tog" id="tfs">ALTERNAR</div></div>\n  <div class="row"><span>Teste do SCP-001 (força a manifestação)</span><div class="tog ${S001().test?\'on\':\'\'}" id="t001">${S001().test?\'LIGADO\':\'DESLIGADO\'}</div></div>\n')
sub("  tg('#tcrt','crt');tg('#tfx','fx');","  tg('#tcrt','crt');tg('#tfx','fx');\n  $('#t001').onclick=()=>{const z=S001();z.test=!z.test;if(z.test){z.unlocked=true;z.usedOp=false}persist();const el=$('#t001');el.classList.toggle('on',z.test);el.textContent=z.test?'LIGADO':'DESLIGADO';sHover()};")
# novas cenas (JS)
sub("/* ====================== entrada global ====================== */",rd('src/engine.js')+"\n"+rd('src/mapfx.js')+"\n"+rd('src/room.js')+"\n"+rd('src/dlg.js')+"\n"+rd('src/duel.js')+"\n"+rd('src/cards_ui.js')+"\n"+rd('src/intro.js')+"\n"+rd('src/patchnotes.js')+"\n"+rd('src/save.js')+"\nwindow.__saveSys=SaveSys;\n"+rd('src/mobile.js')+"\n"+rd('src/feel.js')+"\n"+rd('src/labfx.js')+"\n"+rd('src/portrait.js')+"\n/* ====================== entrada global ====================== */")
sub("addEventListener('keyup',e=>{if(scene==='map')SC.map.keyup(e)});","addEventListener('keyup',e=>{const s=SC[scene];if(s&&s.keyup)s.keyup(e)});")
sub("addEventListener('blur',()=>SC.map.blur());","addEventListener('blur',()=>Object.values(SC).forEach(s=>s&&s.blur&&s.blur()));")
sub(" if(UI.cur){if(e.key==='Escape')UI.close(true);return}\n SC[scene].key(e)});",
    " if(OV.cur){OV.key(e);return}\n if(UI.cur){if(e.key==='Escape')UI.close(true);return}\n if((e.key==='i'||e.key==='I')&&['map','lab','eng','log','adm','safe'].includes(scene)&&!busy){Inv.open();return}\n SC[scene].key(e)});")
sub("setTimeout(()=>[play,()=>UI.config(),colecao,stats,sair][i](),140)}","setTimeout(()=>[play,()=>UI.config(),()=>Album.open(),stats,sair][i](),140)}")
sub(" <div class=\"row\"><span>Cartas no Arquivo</span><b>${s.cards} / 70</b></div>"," <div class=\"row\"><span>Cartas no Álbum</span><b>${ALBUM.filter(owns).length} / ${ALBUM.length}</b></div>\n <div class=\"row\"><span>Pacotes abertos</span><b>${COLL().packs}</b></div>")
sub("if(blocked())return;audio();setSel(i);act(i)});","if(blocked()||OV.cur)return;audio();setSel(i);act(i)});")
sub("if(blocked())return;if(sel!==i){setSel(i);sHover()}});","if(blocked()||OV.cur)return;if(sel!==i){setSel(i);sHover()}});")
sub('<p class="dim" style="text-align:center">Cartas, itens de uso único e itens passivos.<br>A loja será montada na próxima etapa.</p>','<p class="dim" style="text-align:center">Esta máquina está fora de serviço.<br>A máquina da <b style="color:#f2c84b">Logística</b> está funcionando — e os pacotes estão de graça.</p>')
# sprite novo do agente no mapa (usa sprFrame/SPR de room.js)
sub("background-size:376.3px 504px","background-size:752.64px 945px")
src=re.sub(r"function drawPlayer\(t\)\{.*?\n\n/\* ====================== interações",lambda m:'''function drawPlayer(t){
 const run=P.moving&&keys.shift;if(run){if(!P.runS)P.runS=t}else P.runS=0;
 const dd=P._lx==null?0:Math.hypot(P.x-P._lx,P.y-P._ly);P._lx=P.x;P._ly=P.y;sprAdvance(P,dd,P.moving,run,WALK,RUN);
 const F=sprFrame({moving:P.moving,run,face:P.face,anim:P.anim,animT:P.animT,runT:run?(t-P.runS)/1000:0,cyc:P.cyc},t);
 if(P.moving&&F.step&&F.col!==lastFrame)sStep();lastFrame=F.col;
 const el=$('#pl');setBlink(el,P.face,t);const bp=`-${F.col*PW}px -${F.row*PH}px`;if(el._bp!==bp){el.style.backgroundPosition=bp;el._bp=bp}
 el.style.transform=`translate(${P.x-PW/2}px,${P.y-BASE*K}px)`;
 const sh=$('#shadow');sh.style.transform=`translate(${P.x-15}px,${P.y-5}px)`}

/* ====================== interações''',src,count=1,flags=re.S)
assert 'sprFrame({moving:P.moving' in src
# ---- sistema de save
sub("function persist(){try{localStorage.setItem('scp-card-save',JSON.stringify(SAVE))}catch(e){}}","function persist(){try{localStorage.setItem('scp-card-save',JSON.stringify(SAVE))}catch(e){}if(window.__saveSys)window.__saveSys.write()}")
src=re.sub(r"function play\(\)\{const n=SAVE\.progress\.done\.length;.*?else newRun\(\)\}",lambda m:"window.__newRun=newRun;\nfunction play(){SaveSys.open()}",src,count=1,flags=re.S)
assert 'function play(){SaveSys.open()}' in src
sub("TTY.show(['> AUTENTICANDO CREDENCIAL ........ OK','> CARREGANDO DECK SAFE ............ OK','> ABRINDO PORTAS DO SITE-19 ........ OK','> DESIGNAÇÃO: CLASSE-D','','BEM-VINDO AO SITE-19.'],()=>go('map',null,","TTY.show(['> AUTENTICANDO CREDENCIAL ........ OK','> CARREGANDO DECK SAFE ............ OK','> ABRINDO PORTAS DO SITE-19 ........ OK','> DESIGNAÇÃO: CLASSE-D','','BEM-VINDO AO SITE-19.'],()=>go((SAVE.loc&&SAVE.loc!=='map'&&SC[SAVE.loc])?SAVE.loc:'map',null,")
sub('<button class="abtn" id="x">CONTINUAR</button><button class="abtn" id="cfg">CONFIGURAÇÕES</button>','<button class="abtn" id="x">CONTINUAR</button><button class="abtn alt" id="svn">SALVAR AGORA</button><button class="abtn" id="cfg">CONFIGURAÇÕES</button>')
sub(" $('#cfg').onclick=()=>UI.config(pause);"," $('#cfg').onclick=()=>UI.config(pause);\n $('#svn').onclick=()=>{persist();SaveSys.write(true);closeWin();toast('JOGO SALVO','Espaço '+SaveSys.active())};")
sub("const HOT={z:inventory,c:cards,m:missions,p:pause};","const HOT={z:()=>Inv.open('inv'),c:()=>Inv.open('deck'),m:missions,p:pause};")
# tokens
mime={'ttf':'font/ttf','png':'image/png','webp':'image/webp','mp4':'video/mp4','webm':'video/webm'}
def asset(m):
    n=m.group(1);ext=n.rsplit('.',1)[1]
    return 'data:%s;base64,%s'%(mime[ext],base64.b64encode(open(R+'assets/'+n,'rb').read()).decode())
src=re.sub(r'@@A:([^@]+)@@',asset,src)
src=src.replace('@@LABJSON@@',json.dumps(json.load(open(R+'assets/lab_res.json')),separators=(',',':')))
src=src.replace('@@SAFEJSON@@',json.dumps(json.load(open(R+'assets/safe_rig.json')),separators=(',',':')))
src=src.replace('@@ADMJSON@@',json.dumps(json.load(open(R+'assets/adm_rig.json')),separators=(',',':')))
src=src.replace('@@ENGJSON@@',json.dumps(json.load(open(R+'assets/eng_rig.json')),separators=(',',':')))
src=src.replace('@@PESJSON@@',json.dumps(json.load(open(R+'assets/pes_rig.json')),separators=(',',':')))
src=src.replace('@@KWBOX@@',json.dumps({k:v for k,v in json.load(open(R+'assets/kwbox.json')).items()},separators=(',',':')))
src=src.replace('@@NAV@@',json.dumps(json.load(open(R+'assets/nav.json')),separators=(',',':')))
assert '@@' not in src
open(R+'scp_card_game.html','w',encoding='utf-8').write(src)
print('ok',len(src)//1024,'KB')
