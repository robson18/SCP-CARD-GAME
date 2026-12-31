/* ====================== SPRITE DO AGENTE (folha nova, células 112×150) ======================
 linhas: 0–3 andar (dir, esq, baixo, cima) · 4–7 correr · 8 parado (0–7 respiração; 8/9/10 parado de lado/esq/costas)
         9 interagir · 10 arrancada para a direita · 11 arrancada para a esquerda */
const SPR={W:1792,H:2250,CW:112,CH:150,
 walk:{right:0,left:1,down:2,up:3},run:{right:4,left:5,down:6,up:7},idle:{down:8,right:12,left:13,up:14}};
// passo da animação acompanha a distância andada (sem pé patinando): 1 ciclo = 'stride' pixels
const STRIDE={walk:12/15,run:15.5/21}; // segundos por ciclo na velocidade normal
function sprAdvance(st,dist,moving,run,walkSp,runSp){if(!moving){st.cyc=null;st.wasM=false;return}
 if(!st.wasM||st.cyc==null){st.cyc=.06;st.wasM=true}st.cyc+=dist/((run?runSp*STRIDE.run:walkSp*STRIDE.walk)||1)}
// s = {moving, run, face, anim, animT, runT, cyc}; devolve coluna, linha e se o quadro é de passo (som)
// folha: 0–3 andar · 4–7 correr (16 quadros, pernas alternadas + balanço) · 8 respirar de frente · 9 interagir
//        10/11 arrancada · 12/13/14 respirar de lado/esq/costas
function sprFrame(s,t){let row,col;
 if(s.anim==='interact'){row=9;col=Math.min(7,Math.floor(s.animT*14));return{row,col,step:false}}
 if(s.moving&&s.run){
  if((s.face==='left'||s.face==='right')&&s.runT<.22){row=s.face==='right'?10:11;col=Math.min(6,Math.floor(s.runT*32));return{row,col,step:col===3}}
  row=SPR.run[s.face];col=s.cyc!=null?Math.floor(s.cyc*16)%16:Math.floor(t/1000*24)%16;return{row,col,step:col===2||col===10}}
 if(s.moving){row=SPR.walk[s.face];col=s.cyc!=null?Math.floor(s.cyc*16)%16:Math.floor(t/1000*18)%16;return{row,col,step:col===2||col===10}}
 // parado: respiração lenta (ciclo de ~3,2 s)
 row=SPR.idle[s.face]||8;col=Math.floor(t/200)%16;return{row,col,step:false}}
/* piscar: troca a folha (olhos abertos / meio / fechados) por classe; os olhos aparecem de frente e de lado */
const BLINK={next:performance.now()+2500,seq:null};
function blinkClass(face,t){if(face==='up')return'';
 if(!BLINK.seq&&t>=BLINK.next){const dbl=Math.random()<.18;BLINK.seq={t0:t,steps:dbl?[1,2,1,0,1,2,1]:[1,2,2,1]};BLINK.next=t+2600+Math.random()*3400}
 if(!BLINK.seq)return'';const i=Math.floor((t-BLINK.seq.t0)/45);if(i>=BLINK.seq.steps.length){BLINK.seq=null;return''}
 const v=BLINK.seq.steps[i];return v?'b'+v:''}
function setBlink(el,face,t){const c=blinkClass(face,t);if(el._bl!==c){el.classList.remove('b1','b2');if(c)el.classList.add(c);el._bl=c}}
/* movimento com deslize: tenta o passo inteiro; se bater, desliza pela parede (um eixo de cada vez) e,
   se ainda travar numa quina, tenta direções girando até 75° para os dois lados (contorna quinas e entra em corredores) */
function slideMove(P,ux,uy,sp,ok){
 if(ok(P.x+ux*sp,P.y+uy*sp)){P.x+=ux*sp;P.y+=uy*sp;return true}
 const ax=Math.abs(ux)>.05&&ok(P.x+ux*sp,P.y),ay=Math.abs(uy)>.05&&ok(P.x,P.y+uy*sp);
 if(ax&&(!ay||Math.abs(ux)>=Math.abs(uy))){P.x+=ux*sp;return true}
 if(ay){P.y+=uy*sp;return true}
 for(const a of[.26,.52,.79,1.05,1.31])for(const sg of[1,-1]){const c=Math.cos(a),s=Math.sin(a)*sg,vx=ux*c-uy*s,vy=ux*s+uy*c,st=sp*Math.max(.55,c);
  if(ok(P.x+vx*st,P.y+vy*st)){P.x+=vx*st;P.y+=vy*st;return true}}
 return false}
/* ====================== SALAS COM MOVIMENTO LIVRE (fábrica) ====================== */
let CUR_NPC='pes';
const NPCS={
 pes:{room:'lab',name:'PESQUISADORA',cols:6,prompt:'Falar com a Pesquisadora'},
 eng:{room:'eng',name:'ENGENHEIRO-CHEFE',cols:7,prompt:'Falar com o Engenheiro-Chefe'},
 rec:{room:'map',name:'ZELADOR',cols:8},eu:{room:'map',name:'CHEFE DE SEGURANÇA',cols:8},keter:{room:'map',name:'DIRETOR DO SITE',cols:8},
 log:{room:'log',name:'',cols:1,prompt:'Usar a Máquina de Vendas'},
 adm:{room:'adm',name:'REBECA',cols:8,prompt:'Falar com a Rebeca'},
 safe:{room:'safe',name:'DR. VIEIRA',cols:8,prompt:'Falar com o Dr. Vieira'}};
const NPC_=()=>NPCS[CUR_NPC];
const ENGW=[],ADMW=[];
function makeRoom(c){
const S=1672/c.W,VH=941,CAMMAX=c.H*S-VH,FW=SPR.CW*c.f,FH=SPR.CH*c.f,AX=FW/2,AY=FH*146/150,HW=c.hw||20;
const L={x:c.start[0],y:c.start[1],face:'up',moving:false,anim:null,animT:0,shift:false};
const K={up:0,down:0,left:0,right:0};
const KM={ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down',ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right'};
const ROW={right:0,left:1,down:2,up:3},NPC=c.npc;
const $w=$(c.ids.world),$p=$(c.ids.pl),$sh=$(c.ids.shadow),$pr=$(c.ids.prompt),$h=$(c.ids.help);
$p.style.cssText+=`;width:${FW}px;height:${FH}px;background-size:${SPR.W*c.f}px ${SPR.H*c.f}px`;
let camY=0,last=performance.now(),lastFr=-1,near=false,leaving=false;
const free=(x,y)=>{if(!c.inside(x,y))return false;if(c.dyn)for(const o of c.dyn())if(Math.hypot(x-o.x,(y-o.y)*1.4)<o.r&&Math.hypot(x-o.x,(y-o.y)*1.4)<Math.hypot(L.x-o.x,(L.y-o.y)*1.4))return false;for(const b of c.BL)if(x+HW>b[0]&&x-HW<b[2]&&y>b[1]&&y<b[3])return false;return true};
function step(dt){
 if(L.anim){L.moving=false;sprAdvance(L,0,false);return}
 const ix=K.right-K.left,iy=K.down-K.up;
 if(!ix&&!iy){L.moving=false;sprAdvance(L,0,false);return}
 // arranca macio e passa de andar para correr sem salto
 const top=L.shift?c.run:c.walk;L.sp=L.moving?L.sp+(top-L.sp)*(1-Math.exp(-dt*12)):top*.45;
 const m=Math.hypot(ix,iy),sp=L.sp*dt,ox=L.x,oy=L.y;
 slideMove(L,ix/m,iy/m,sp,(x,y)=>free(x,y)||!free(L.x,L.y));
 L.moving=Math.abs(L.x-ox)+Math.abs(L.y-oy)>.05;sprAdvance(L,Math.hypot(L.x-ox,L.y-oy),L.moving,L.shift,c.walk,c.run);
 L.face=Math.abs(ix)>=Math.abs(iy)&&ix?(ix>0?'right':'left'):(iy>0?'down':'up');
 if(L.y>c.exitY&&!leaving)exit()}
function draw(t){
 const run=L.moving&&L.shift;if(run){if(!L.runS)L.runS=t}else L.runS=0;
 const F=sprFrame({moving:L.moving,run,face:L.face,anim:L.anim,animT:L.animT,runT:run?(t-L.runS)/1000:0,cyc:L.cyc},t),fr=F.col,row=F.row,off=0,flip=false;
 if(L.moving&&F.step&&fr!==lastFr)sStep();lastFr=fr;
 setBlink($p,L.face,t);const bp=`-${(fr+off)*FW}px -${row*FH}px`,tf=`translate3d(${L.x-AX}px,${L.y-AY}px,0)${flip?' scaleX(-1)':''}`;
 if(bp!==D0.bp){$p.style.backgroundPosition=bp;D0.bp=bp}
 if(tf!==D0.tf){$p.style.transform=tf;$sh.style.transform=`translate3d(${L.x-FW*.25}px,${L.y-8}px,0)`;D0.tf=tf}
 if(c.zsort&&!D0.z){$p.style.zIndex=150;$sh.style.zIndex=99;D0.z=150}
 if(!D0.w){$sh.style.width=(FW*.5)+'px';D0.w=1}}
const D0={};
let lastCam='',camX=0,camDt=.016;function cam(snap){
 // em pé: a sala ocupa a altura toda e a câmera segue o agente para os lados
 const P=!!window.PORTRAIT,PH=window.PH||1672,S2=P?PH/c.H:S,vw=P?941:1672,vh=P?PH:941;
 const wy=Math.max(0,Math.min(c.H*S2-vh,L.y*S2-vh*.58)),wx=P?Math.max(0,Math.min(c.W*S2-vw,L.x*S2-vw/2)):0;
 const q=1-Math.exp(-camDt*9);camY=snap?wy:camY+(wy-camY)*q;camX=snap?wx:camX+(wx-camX)*q;if(Math.abs(camY-wy)<.05)camY=wy;if(Math.abs(camX-wx)<.05)camX=wx;
 const t=`translate(${-camX.toFixed(2)}px,${-camY.toFixed(2)}px) scale(${S2})`;if(t!==lastCam){$w.style.transform=t;lastCam=t}}
addEventListener('layout',()=>cam(true));
function loop(t){const dt=Math.min(.05,(t-last)/1000);last=t;
 if(scene===c.key){
  if(L.anim)L.animT+=dt;
  step(dt);
  near=!L.anim&&!leaving&&(((L.x-NPC.x)/NPC.rx)**2+((L.y-NPC.y)/NPC.ry)**2<1);
  if(near){if(!$pr._t){$pr.innerHTML='<b>E</b> '+NPCS[c.npcKey].prompt;$pr._t=1}$pr.style.display='block';$pr.style.left=L.x+'px';$pr.style.top=(L.y+FH*.42)+'px'}else $pr.style.display='none';
  draw(t);camDt=dt;cam(false)}
 requestAnimationFrame(loop)}
function talk(ms){K.up=K.down=K.left=K.right=0;L.shift=false;L.face=L.y>NPC.y-30?'up':'down';L.anim='interact';L.animT=0;sClick();
 if(c.onInteract){setTimeout(()=>{L.anim=null;if(scene===c.key)c.onInteract()},ms);return}
 CUR_NPC=c.npcKey;setTimeout(()=>{L.anim=null;go('dlg')},ms)}
function interact(){if(!near||L.anim||UI.cur)return;talk(520)}
function exit(){if(leaving)return;leaving=true;K.up=K.down=K.left=K.right=0;go('map',c.from)}
function key(e){
 if(busy)return;
 if(e.key==='Shift'){L.shift=true;return}
 if(KM[e.key]){e.preventDefault();K[KM[e.key]]=1;$h.style.opacity=0;return}
 const k=e.key.toLowerCase();
 if(k==='e'||k==='enter'||k===' '){e.preventDefault();interact();return}
 if(e.key==='Escape')exit()}
function keyup(e){if(e.key==='Shift')L.shift=false;if(KM[e.key])K[KM[e.key]]=0}
function blur(){K.up=K.down=K.left=K.right=0;L.shift=false}
function enter(pre){leaving=false;blur();L.anim=null;L.moving=false;
 if(pre!=='back'){L.x=c.start[0];L.y=c.start[1];L.face='up'}
 $h.style.opacity=1;clearTimeout(enter.t);enter.t=setTimeout(()=>{$h.style.opacity=0},8000);cam(true);draw(performance.now())}
// balão clicável sobre o NPC
$(c.ids.bubble).addEventListener('click',e=>{e.stopPropagation();audio();if(scene!==c.key||busy||L.anim||UI.cur||leaving||(window.OV&&OV.cur))return;talk(420)});
// poeira flutuando
(function(){const cv=$(c.ids.dust);if(!cv)return;const x=cv.getContext('2d'),w=cv.width,h=cv.height,P=[];for(let i=0;i<50;i++)P.push({x:Math.random()*w,y:Math.random()*h,v:.6+Math.random()*1.4,p:Math.random()*6.28,a:.25+Math.random()*.5});
 let lt=0;(function tick(ms){requestAnimationFrame(tick);if(scene!==c.key||ms-lt<30)return;const dt=Math.min(.1,(ms-lt)/1000);lt=ms;x.clearRect(0,0,w,h);
  for(const d of P){d.y-=d.v*dt*2;d.x+=Math.sin(ms/1300+d.p)*.08;if(d.y<4){d.y=h-2;d.x=Math.random()*w}
   const tw=.5+.5*Math.sin(ms/700+d.p);x.fillStyle=`rgba(${c.dustCol||'255,235,200'},${(d.a*tw).toFixed(2)})`;x.fillRect(d.x,d.y,1,1)}})(0)})();
if(c.extra)c.extra(L,{FW,FH,AX,AY,f:c.f});
requestAnimationFrame(loop);
return{enter,leave(){blur()},key,keyup,blur,_dbg:()=>({L,ok:free(L.x,L.y),free})}}


/* ---------- funcionários que andam pela sala (sprite do agente, cinza) ---------- */
function roomWalkers(key,L,G,boxSel,paths,list,speed){
  const box=$(boxSel),ROWW={right:0,left:1,down:2,up:3};
  paths.forEach((pt,i)=>{const el=document.createElement('div');el.className='wk';el.style.width=G.FW+'px';el.style.height=G.FH+'px';el.style.backgroundSize=`${SPR.W*G.f}px ${SPR.H*G.f}px`;
   const sh=document.createElement('div');sh.className='wsh';sh.style.width=(G.FW*.5)+'px';box.appendChild(sh);box.appendChild(el);
   list.push({x:pt[0][0],y:pt[0][1],r:30,pts:pt,k:0,wait:1+i*1.3,act:'idle',face:'down',el,sh,ph:Math.random()*5,cyc:null,wasM:false})});
  let lt0=0;(function tick(ms){requestAnimationFrame(tick);if(scene!==key){lt0=ms;return}const dt=Math.min(.05,(ms-lt0)/1000);lt0=ms;
   for(const w of list){let moving=false,dist=0;
    if(w.wait>0){w.wait-=dt;if(w.wait<=0){w.k=(w.k+1)%w.pts.length}}
    else{const[tx,ty]=w.pts[w.k],dx=tx-w.x,dy=ty-w.y,d=Math.hypot(dx,dy);
     if(d<2){w.x=tx;w.y=ty;w.wait=1.2+Math.random()*2.6;w.act=Math.random()<.45?'tab':'idle';w.face=w.pts[w.k][2]||'down'}
     else{const s=speed*dt,nx=w.x+dx/d*s,ny=w.y+dy/d*s;
      if(Math.hypot(nx-L.x,(ny-L.y)*1.4)<34&&Math.hypot(nx-L.x,(ny-L.y)*1.4)<Math.hypot(w.x-L.x,(w.y-L.y)*1.4)){w.face=Math.abs(L.x-w.x)>Math.abs(L.y-w.y)?(L.x>w.x?'right':'left'):(L.y>w.y?'down':'up')}
      else{w.x=nx;w.y=ny;moving=true;dist=s;w.face=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')}}}
    sprAdvance(w,dist,moving,false,speed,speed);
    const F=sprFrame({moving,run:false,face:w.face,anim:null,cyc:w.cyc},ms+w.ph*1000);let row=F.row,fr=F.col;
    if(!moving&&w.wait>0&&w.act==='tab'){row=9;fr=Math.floor((ms/1000+w.ph)*5)%8}
    const bp=`-${fr*G.FW}px -${row*G.FH}px`;if(bp!==w._bp){w.el.style.backgroundPosition=bp;w._bp=bp}
    const tx=Math.round(w.x*2)/2,ty=Math.round(w.y*2)/2;if(tx!==w._x||ty!==w._y){w.el.style.transform=`translate3d(${tx-G.AX}px,${ty-G.AY}px,0)`;w.sh.style.transform=`translate3d(${tx-G.FW*.25}px,${ty-7}px,0)`;w._x=tx;w._y=ty}
    const z=w.y>L.y?160:140;if(z!==w._z){w.el.style.zIndex=z;w._z=z}}})(0)}
const LOGW=[];
function engCrew(L,key='eng',boxSel='#ewalk',LIST=ENGW,CC=null){const box=$(boxSel);
 // img: tira com 4 quadros; w,h: quadro; fx: x dos pés no quadro; pts: pontos (pés) do trajeto; sp: velocidade; face: lado para onde a arte olha
 const C=CC||[{img:'@@A:ew_walker.png@@',w:54,h:106,fx:27,fy:104,pts:[[962,815],[1035,815],[700,815],[470,815],[700,815]],sp:46,face:1,r:26},
  {img:'@@A:ew_cart.png@@',w:110,h:124,fx:30,fy:120,pts:[[314,668],[452,668]],sp:30,face:1,r:40,cart:1}];
 C.forEach((c,i)=>{const el=document.createElement('div');el.className='ew';el.style.cssText=`width:${c.w}px;height:${c.h}px;background-image:url(${c.img});background-size:${c.w*4}px ${c.h}px`;
  const sh=document.createElement('div');sh.className='wsh';sh.style.width=(c.cart?96:44)+'px';box.appendChild(sh);box.appendChild(el);
  Object.assign(c,{x:c.pts[0][0],y:c.pts[0][1],k:0,wait:1.5+i*2,dir:1,dist:0,el,sh});LIST.push(c)});
 let lt=0;(function tick(ms){requestAnimationFrame(tick);if(scene!==key){lt=ms;return}const dt=Math.min(.05,(ms-lt)/1000);lt=ms;
  for(const c of C){let mv=false;
   if(c.wait>0){c.wait-=dt;if(c.wait<=0)c.k=(c.k+1)%c.pts.length}
   else{const[tx,ty]=c.pts[c.k],dx=tx-c.x,dy=ty-c.y,d=Math.hypot(dx,dy);
    if(d<1.5){c.x=tx;c.y=ty;c.wait=1.4+Math.random()*2.8}
    else{const s=c.sp*dt,nx=c.x+dx/d*s,ny=c.y+dy/d*s;
     // espera o agente passar em vez de atravessá-lo
     if(Math.hypot(nx-L.x,(ny-L.y)*1.6)<c.r+18&&Math.hypot(nx-L.x,(ny-L.y)*1.6)<Math.hypot(c.x-L.x,(c.y-L.y)*1.6)){}
     else{c.x=nx;c.y=ny;c.dist+=s;mv=true;if(Math.abs(dx)>.5)c.dir=dx>0?1:-1}}}
   const f=mv?Math.floor(c.dist/(c.cart?9:8))%4:0,bob=mv&&(f===1||f===3)?-1:0,flip=c.dir!==c.face;
   const bp=`-${f*c.w}px 0px`;if(bp!==c._bp){c.el.style.backgroundPosition=bp;c._bp=bp}
   const ox=flip?c.w-c.fx:c.fx,tx=Math.round(c.x*2)/2,ty=Math.round(c.y*2)/2,tf=`translate3d(${tx-ox}px,${ty-c.fy+bob}px,0)${flip?' scaleX(-1)':''}`;
   if(tf!==c._tf){c.el.style.transform=tf;c.sh.style.transform=`translate3d(${tx-(c.cart?48:22)+(c.cart?(flip?-28:28):0)}px,${ty-6}px,0)`;c._tf=tf}
   const z=c.y>L.y?160:140;if(z!==c._z){c.el.style.zIndex=z;c._z=z}}})(0)}
/* ---------- Laboratório de Pesquisa ---------- */
SC.lab=makeRoom({key:'lab',npcKey:'pes',from:'fromLab',W:1448,H:1086,f:1.15,walk:317,run:507,start:[727,1032],exitY:1068,
 ids:{world:'#labWorld',pl:'#lpl',shadow:'#lshadow',prompt:'#labPrompt',help:'#labHelp',bubble:'#bubHit',dust:'#ldust'},
 BL:[[545,395,900,626],[572,560,662,662],[92,488,442,760],[1040,575,1345,760],[1165,495,1352,580],[1092,390,1232,494],[1312,395,1402,548],[50,395,132,425],[100,792,382,915],[1012,798,1342,915]],
 inside:(x,y)=>(x>=100&&x<=1348&&y>=408&&y<=896)||(x>=692&&x<=762&&y>896&&y<=1080),
 npc:{x:725,y:648,rx:230,ry:115}});

/* ---------- Setor de Engenharia ---------- */
SC.eng=makeRoom({key:'eng',npcKey:'eng',from:'fromEng',W:1536,H:1024,f:0.92,walk:285,run:460,start:[772,1000],exitY:1012,hw:16,dustCol:'255,210,150',
 ids:{world:'#engWorld',pl:'#epl',shadow:'#eshadow',prompt:'#engPrompt',help:'#engHelp',bubble:'#engBub',dust:'#edust'},
 zsort:1,dyn:()=>ENGW,BL:[[90,55,425,460],[435,100,655,270],[890,80,1080,240],[1085,100,1455,335],[555,370,1010,698],[1095,340,1440,552],[80,480,268,695],[280,540,398,672],
  [95,715,435,890],[928,700,996,812],[1085,580,1462,700],[1045,700,1462,890],[430,835,572,930],[900,875,1065,930]],
 inside:(x,y)=>(x>=78&&x<=1458&&y>=228&&y<=928)||(x>=708&&x<=838&&y>928&&y<=1020),
 npc:{x:780,y:722,rx:250,ry:70},
 extra(L,G){
  // funcionários da própria arte da Engenharia andando pelo setor (sprites recortados da pintura, 4 quadros de passo)
  engCrew(L);
  // clarões de solda que iluminam a sala
  (function flash(){const a=$('#efx .flashR'),b=$('#efx .flashB');setInterval(()=>{if(scene!=='eng')return;const t=performance.now()/1000;
   a.style.opacity=Math.sin(t*3.9+1)>.2?(.55+Math.random()*.45).toFixed(2):'0';b.style.opacity=Math.sin(t*3.1)>.3?(.5+Math.random()*.5).toFixed(2):'0'},70)})();
  // faíscas de solda (laranja no robô, azul na bancada da direita)
  // faíscas: uma tela pequena (240×240) em volta de cada ponto de solda, em vez de uma tela do tamanho da sala
  const src=[{x:302,y:262,col:[255,190,80],rate:.55},{x:1292,y:440,col:[120,200,255],rate:.45},{x:1212,y:262,col:[255,230,120],rate:.12}];
  src.forEach(s=>{const c=document.createElement('canvas');c.width=240;c.height=240;c.className='spk';c.style.left=s.x+'px';c.style.top=s.y+'px';$('#efx').appendChild(c);s.cx=c.getContext('2d');s.P=[];s.dirty=false});
  let lt=0;(function tick(ms){requestAnimationFrame(tick);if(scene!=='eng'){lt=ms;return}const dt=Math.min(.05,(ms-lt)/1000);lt=ms;
   for(const s of src){const burst=Math.sin(ms/260+s.x)>.15;if(burst&&Math.random()<s.rate)for(let i=0;i<3;i++)s.P.push({x:120,y:150,vx:(Math.random()-.5)*160,vy:-Math.random()*120-20,t:0,l:.35+Math.random()*.35});
    if(!s.P.length&&!s.dirty)continue;const x=s.cx;x.clearRect(0,0,240,240);s.dirty=s.P.length>0;
    for(let i=s.P.length-1;i>=0;i--){const p=s.P[i];p.t+=dt;p.vy+=380*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.t>p.l){s.P.splice(i,1);continue}
     x.globalAlpha=1-p.t/p.l;x.fillStyle=`rgb(${s.col[0]},${s.col[1]},${s.col[2]})`;x.fillRect(Math.round(p.x),Math.round(p.y),2,2)}x.globalAlpha=1}})(0)}});

/* ---------- Setor de Logística (máquina de vendas) ---------- */
SC.log=makeRoom({key:'log',npcKey:'log',from:'fromLog',W:1536,H:1024,f:1.05,walk:312,run:504,start:[766,1000],exitY:1012,hw:16,dustCol:'215,230,255',
 ids:{world:'#logWorld',pl:'#gpl',shadow:'#gshadow',prompt:'#logPrompt',help:'#logHelp',bubble:'#vmHit',dust:'#gdust'},
 zsort:1,dyn:()=>LOGW,BL:[[138,290,372,498],[372,325,596,502],[1050,300,1120,394],[1126,165,1320,402],[1334,290,1462,552],[1390,598,1462,738],[128,575,370,810],[360,628,414,784],[1062,640,1390,810],[600,290,665,382],[930,290,985,382]],
 inside:(x,y)=>(x>=114&&x<=1394&&y>=380&&y<=796)||(x>=690&&x<=846&&y>796&&y<=1020),
 npc:{x:1222,y:420,rx:150,ry:62},
 onInteract(){Shop.open()},
 extra(L){
  // equipe do depósito: um funcionário com carrinho e outro conferindo as prateleiras
  engCrew(L,'log','#gwalk',LOGW,[
   {img:'@@A:ew_cart.png@@',w:125,h:141,fx:34,fy:137,pts:[[345,560],[545,560],[680,470],[680,560],[440,560]],sp:44,face:1,r:42,cart:1},
   {img:'@@A:ew_walker.png@@',w:62,h:121,fx:31,fy:119,pts:[[470,745],[600,745],[1000,745],[1000,560],[1290,560],[1000,560],[1000,745]],sp:62,face:1,r:28}])}});

/* ---------- Setor de Administração ---------- */
SC.adm=makeRoom({key:'adm',npcKey:'adm',from:'fromAdm',W:1536,H:1024,f:1.02,walk:306,run:495,start:[770,990],exitY:1000,hw:16,dustCol:'255,215,170',
 ids:{world:'#admWorld',pl:'#apl',shadow:'#ashadow',prompt:'#admPrompt',help:'#admHelp',bubble:'#admBub',dust:'#adust'},
 zsort:1,BL:[[140,350,440,505],[560,378,975,512],[1100,345,1385,505],[1055,545,1385,695],[70,520,198,700],[200,555,255,690],[295,598,560,826],
  [980,738,1050,836],[1075,700,1250,792],[1265,738,1340,836],[1108,790,1215,846],[1000,690,1045,745],[55,740,110,870],[170,765,232,866],[118,825,152,866],[1385,815,1430,870]],
 inside:(x,y)=>(x>=118&&x<=1425&&y>=332&&y<=868)||(x>=708&&x<=832&&y>868&&y<=1012),
 npc:{x:768,y:545,rx:240,ry:60}});

/* ---------- Setor Safe ---------- */
SC.safe=makeRoom({key:'safe',npcKey:'safe',from:'fromSafe',W:1672,H:941,f:.86,walk:300,run:485,start:[798,900],exitY:918,hw:15,dustCol:'210,255,215',
 ids:{world:'#safeWorld',pl:'#spl',shadow:'#sshadow',prompt:'#safePrompt',help:'#safeHelp',bubble:'#safeBub',dust:'#sdust'},
 zsort:1,BL:[[40,330,445,598],[1235,330,1640,598],[470,60,1235,302],[1278,170,1338,300],[1488,170,1548,300],
  [646,440,964,562],[524,328,588,442],[446,440,588,600],[1016,328,1108,482],[1112,378,1188,516],[1026,568,1252,722],[1272,618,1388,724],[260,612,538,740],[28,598,258,746],[1432,598,1646,746]],
 inside:(x,y)=>(x>=440&&x<=1240&&y>=300&&y<=738)||(x>=255&&x<=1435&&y>=598&&y<=738)||(x>=1238&&x<=1560&&y>=292&&y<=338)||(x>=730&&x<=866&&y>738&&y<=925),
 npc:{x:806,y:596,rx:210,ry:52},
 extra(L){
  // os dois seguranças da porta de cima: chegando perto, pedem a credencial
  const box=$('#guardMsg'),txt=box.querySelector('b'),G=[[1307,170],[1517,170]];
  const LINES=['ALTO AÍ, AGENTE.','ÁREA RESTRITA: SÓ ENTRA COM <b>CREDENCIAL</b>.','SEM CREDENCIAL, SEM ACESSO. ORDENS DA DIRETORIA.'];
  let inZone=false,step=0,tm=null;
  function say(i){const[x,y]=G[i%2];box.style.left=x+'px';box.style.top=y+'px';box.innerHTML=LINES[i];box.classList.remove('on');void box.offsetWidth;box.classList.add('on');tone(240,.08,'square',.05,180);setTimeout(()=>tone(200,.08,'square',.05,150),90)}
  setInterval(()=>{if(scene!=='safe'){if(inZone){inZone=false;box.classList.remove('on')}return}
   const z=L.x>1262&&L.x<1560&&L.y<372;
   if(z&&!inZone){inZone=true;step=0;say(0);clearInterval(tm);tm=setInterval(()=>{if(!inZone){clearInterval(tm);return}step++;if(step<3)say(step);else clearInterval(tm)},1900)}
   else if(!z&&inZone){inZone=false;clearInterval(tm);setTimeout(()=>{if(!inZone)box.classList.remove('on')},700)}},120)}});
