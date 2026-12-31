/* ====================== DUELO — interface do sistema de combate ====================== */
SC.duel=(function(){
const E=CombatEngine,DEF=E.DEFS;
/* cada mesa tem a sua geometria: espaços das colunas, tamanho das cartas, mão e recorte do celular em pé */
const BCFG={
 pes:{img:'@@A:board6_lab.webp@@',cls:'b6',plane:{W:1170,H:600,quad:[[400,408],[1272,408],[1418,770],[252,770]]},
  slots:(()=>{const cw=170,ch=224,g=(1170-5*cw)/6,r=y=>[0,1,2,3,4].map(i=>[Math.round(g+i*(cw+g)),y,cw,ch]);return{e:r(36),p:r(340)}})(),
  cw:{e:170,p:170},face:{p:-110,e:720},frames:1,hand:{x:440,w:800,y:744,cw:140},crop:[318,392,1372,770]}};
// Engenharia: mesma mesa da Pesquisa, com cenário de oficina (tools/eng_board.py)
BCFG.eng=Object.assign({},BCFG.pes,{img:'@@A:board7_eng.webp@@',fx:'b7'});
BCFG.adm=Object.assign({},BCFG.pes,{img:'@@A:board8_adm.webp@@',fx:'b8'});
BCFG.safe=Object.assign({},BCFG.pes,{img:'@@A:board9_safe.webp@@',fx:'b9'});
// setores sem sala própria: mesa neutra do Site-19 com a luz do setor
BCFG.rec=Object.assign({},BCFG.pes,{sil:1,tint:'saturate(.75) hue-rotate(18deg)'});BCFG.eu=Object.assign({},BCFG.pes,{sil:1,tint:'sepia(.35) saturate(1.25) brightness(.9)'});BCFG.keter=Object.assign({},BCFG.pes,{sil:1,tint:'sepia(.55) hue-rotate(-22deg) saturate(1.7) brightness(.72)'});
/* plano da mesa: as cartas em jogo ficam num plano reto (W×H) projetado sobre o tapete pintado, no mesmo ângulo da mesa */
const PLANE=(function(){const p=document.createElement('div');p.id='plane';return p})();
let HM=[1,0,0,0,1,0,0,0,1];
function homog(W,H,q){ // retângulo (0,0)-(W,H) -> quadrilátero q (TL,TR,BR,BL); devolve a matriz 3x3
 const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q,dx1=x1-x2,dx2=x3-x2,dy1=y1-y2,dy2=y3-y2,sx=x0-x1+x2-x3,sy=y0-y1+y2-y3,den=dx1*dy2-dx2*dy1;
 const g=(sx*dy2-dx2*sy)/den,h=(dx1*sy-sx*dy1)/den,a=x1-x0+g*x1,b=x3-x0+h*x3,d=y1-y0+g*y1,e=y3-y0+h*y3;
 return[a/W,b/H,x0,d/W,e/H,y0,g/W,h/H,1]}
function P2W(x,y){const m=HM,w=m[6]*x+m[7]*y+m[8];return[(m[0]*x+m[1]*y+m[2])/w,(m[3]*x+m[4]*y+m[5])/w]}
function setPlane(){const pl=BC.plane;if(!pl){HM=[1,0,0,0,1,0,0,0,1];PLANE.style.transform='';PLANE.style.width=PLANE.style.height='0';return}
 const m=homog(pl.W,pl.H,pl.quad);HM=m;PLANE.style.width=pl.W+'px';PLANE.style.height=pl.H+'px';
 PLANE.style.transform=`matrix3d(${m[0]},${m[3]},0,${m[6]},${m[1]},${m[4]},0,${m[7]},0,0,1,0,${m[2]},${m[5]},0,${m[8]})`}
let BC=BCFG.pes;const SLOT={e:BC.slots.e,p:BC.slots.p};
const NS=SLOT.p.length;
{const o=document.createElement('div');o.id='oppTop';o.innerHTML='<i></i><b></b>';$('#sceneDuel').appendChild(o)}
const WRAP=(function(){const w=document.createElement('div');w.id='dWrap';const sc=$('#sceneDuel');sc.insertBefore(w,sc.firstChild);
 ['#boardImg','#dfx'].forEach(q=>{const e=$(q);if(e)w.appendChild(e)});w.appendChild(PLANE);['#cols','#slotsP','#fldE','#fldP'].forEach(q=>{const e=$(q);if(e)PLANE.appendChild(e)});return w})();
const CX=()=>window.PORTRAIT?470:836;
/* ---------- oponentes à mesa (mesas novas da Pesquisa e da Engenharia) ----------
   Bonecos em camadas recortados da arte original (sem redesenhar quadros, então ficam nítidos e sem tremer):
   corpo, cabeça e, na pesquisadora, as mãos com o leque. Respiram deformando as linhas (o ombro sobe, os braços ficam
   na mesa), piscam, olham para o tabuleiro, se inclinam para jogar e a carta voa até o espaço da mesa.
   A pesquisadora puxa a carta do leque; o engenheiro, de braços cruzados, deixa as cartas viradas na mesa à frente dele. */
let WT={k:1,x:0,y:0},LAND=0;const W2S=(x,y)=>[WT.x+x*WT.k,WT.y+y*WT.k];   // tabuleiro -> cena (em pé a mesa é escalada)
// baralhos na mesa (os dois oponentes usam os mesmos)
const DECKS=(function(){const dk={};for(const s of['e','p']){const d=document.createElement('div');d.className='deck d'+s;d.innerHTML='<i></i><b>20</b>';WRAP.appendChild(d);dk[s]=d}
 function set(d,n){if(d._n!=null&&d._n!==n){d.classList.remove('pulse');void d.offsetWidth;d.classList.add('pulse')}d._n=n;d.classList.toggle('empty',!n);d.style.setProperty('--n',Math.max(0,Math.min(20,n)));d.querySelector('b').textContent=n}
 return{el:dk,on(v){for(const s in dk)dk[s].style.display=v?'block':'none'},set(e,p){set(dk.e,e);set(dk.p,p)}}})();
function mkRig(J,src,id){const K=J.k||1;   // K: o atlas e a tela interna estão em K× (arte em alta resolução)
 const[RX,RY,RW,RH]=J.roi,RC=J.rects,PV=J.pivot||[840,J.tbl],PIV=[PV[0]-RX,PV[1]-RY],PILE=J.pile?[J.pile[0]-RX,J.pile[1]-RY]:null,CH=RH+(PILE?50:0);
 const img=new Image();img.src=src;
 const cv=document.createElement('canvas');cv.id=id;cv.className='rigC';cv.width=RW*K;cv.height=CH*K;const g=cv.getContext('2d');
 const mk=()=>{const c=document.createElement('canvas');c.width=RW*K;c.height=CH*K;const x=c.getContext('2d');x.imageSmoothingEnabled=false;return[c,x]};
 const[fig,fg]=mk(),[tmp,tg]=mk();
 const back=document.createElement('canvas');back.width=RC.back[2];back.height=RC.back[3];
 img.onload=()=>{back.getContext('2d').drawImage(img,...RC.back,0,0,back.width,back.height);key=''};
 let on=false,key='',busy=false,expr=null,exprEnd=0,emote=null,blinkE=null,handN=0,hide=0,dropTo=-1;
 const V={hx:0,hy:0,ax:0,ay:0,L:0};const TW={};   // valores animados (cabeça, mãos, inclinação)
 const ez=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,eo=t=>1-Math.pow(1-t,3);
 const spd=()=>(typeof SPD!=='undefined'&&SPD)||1;
 function to(p,v,ms,e){TW[p]={a:V[p],b:v,t0:performance.now(),d:Math.max(1,ms/spd()),e:e||ez}}
 const wait=ms=>new Promise(r=>setTimeout(r,ms/spd()));
 const anim=(ms,f)=>new Promise(r=>{const t0=performance.now(),d=ms/spd();(function s(now){const t=Math.min(1,(now-t0)/d);f(t);key='';if(t<1)requestAnimationFrame(s);else r()})(t0)});
 // carta fora do leque / da pilha: {x,y,r,w,sy} no recorte; flat = na mesa (sem a inclinação do corpo)
 let held=null;
 let nextBlink=0,nextLook=0,nextFid=0,lookEnd=0;
 function eyeNow(now){if(expr&&now<exprEnd&&(expr.eye==='happy'||expr.eye==='closed'))return expr.eye;if(blinkE&&now<blinkE.end){const t=(now-blinkE.t0)/(blinkE.end-blinkE.t0);return t<.25||t>.75?'half':'closed'}
  if(expr&&now<exprEnd&&expr.eye)return expr.eye;if(now<lookEnd)return'down';return null}
 // respiração: desloca as linhas para cima, 100% acima do peito e 0% na borda da mesa
 const BR0=(J.breath||215)-RY,BR1=J.tbl-RY;const bw=y=>y<=BR0?1:y>=BR1?0:(BR1-y)/(BR1-BR0);
 function breath(now){return 1-Math.cos(now/3800*2*Math.PI)}            // 0..2 px
 // emoções em pixel art (4 px por ponto), presas à cabeça
 const EMO={bang:{c:{y:'#ffd23a',k:'#1a0e08'},p:['..k......k..','.kyk....kyk.','.kyk...kyk..','..kyk..kyk..','..kyk.kyk...','...k...k....','............','.kkk........','kyyyk.......','.kkk........']},
  anger:{c:{r:'#ff2a2a',k:'#2a0606'},p:['...k...k...','..krk.krk..','kkkrk.krkkk','krrrk.krrrk','kkkk...kkkk','...........','kkkk...kkkk','krrrk.krrrk','kkkrk.krkkk','..krk.krk..','...k...k...']},
  dots:{c:{w:'#f4efe6',k:'#151015',g:'#9a93a0'},p:['..kkkkkkkkkkk..','.kwwwwwwwwwwwk.','kwwwwwwwwwwwwwk','kwwkkwwkkwwkkwk','kwwkkwwkkwwkkwk','kwwwwwwwwwwwwgk','.kwwwwwwwwwwgk.','..kkkkkwwkkkk..','......kwk......','.....kk........']},
  drop:{c:{b:'#8fd8ff',w:'#e8f8ff',k:'#0b2030'},p:['...k...','..kbk..','..kbk..','.kbbbk.','kbwbbbk','kbwbbbk','kbbbbbk','.kbbbk.','..kkk..']},
  spark:{c:{y:'#ffe066',w:'#fffbe0',k:'#3a2a00'},p:['....k....','...kyk...','...kyk...','.kkywykk.','kyywwwyyk','.kkywykk.','...kyk...','...kyk...','....k....']}};
 function drawEmo(e,now){const d=EMO[e.k];if(!d)return;const t=(now-e.t0)/1000,u=4,pop=Math.min(1,t*6),bob=Math.round(Math.sin(t*7)*1.5);
  if(pop<1&&Math.floor(t*30)%2)return;const[ox,oy]=[J.emote[0]-RX,J.emote[1]-RY];
  g.setTransform(K,0,0,K,0,0);d.p.forEach((row,j)=>{for(let i=0;i<row.length;i++){const ch=row[i];if(ch==='.')continue;g.fillStyle=d.c[ch];g.fillRect(ox+i*u+Math.round(V.hx),oy+j*u+bob+Math.round(V.hy),u,u)}});g.setTransform(1,0,0,1,0,0)}
 function rect(n,dx,dy){const r=RC[n];if(r)fg.drawImage(img,r[0],r[1],r[2],r[3],dx*K,dy*K,r[2],r[3])}
 // carta deitada/em pé: centro (x,y), giro r, achatamento vertical sy (deitada na mesa ~0.42)
 const CW0=56;function cardM(c){const s=c.w/back.width,co=Math.cos(c.r),si=Math.sin(c.r),sy=c.sy==null?1:c.sy;return[co*s,si*s*sy,-si*s,co*s*sy,c.x,c.y]}
 function drawCard(ctx,c){const m=cardM(c);ctx.save();ctx.imageSmoothingEnabled=true;ctx.scale(K,K);ctx.transform(...m);ctx.drawImage(back,-back.width/2,-back.height/2);ctx.restore()}
 function cardQuad(c,toB){const m=cardM(c),hw=back.width/2,hh=back.height/2;return[[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]].map(([x,y])=>W2S(...toB(m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5])))}
 // cartas viradas na mesa, em leque (engenheiro); a contagem segue a mão dele
 function pileCard(i,n){const m=(n-1)/2,d=i-m;return{x:PILE[0]+d*19,y:PILE[1]+d*d*1.1,r:d*.12,w:CW0,sy:.42}}
 function drawPile(){const n=Math.max(0,Math.min(10,handN-hide));for(let i=0;i<n;i++)drawCard(g,pileCard(i,n))}
 function compose(eye,hx,hy,ax,ay){fg.clearRect(0,0,RW*K,CH*K);rect('body',0,0);rect('head',hx,hy);
  if(eye)rect('eye_'+eye,J.eyes[0]-RX+hx,J.eyes[1]-RY+hy);
  if(held&&!held.flat)drawCard(fg,held);
  rect('hands',ax,ay)}
 // ponto do recorte -> ponto do tabuleiro, com a respiração e a inclinação aplicadas
 let A=0;function rig2board(x,y){const yy=y-A*bw(y),s=1+.035*V.L;return[RX+PIV[0]+(x-PIV[0])*s,RY+PIV[1]+(yy-PIV[1])*s+3*V.L]}
 const flat2board=(x,y)=>[RX+x,RY+y];
 function frame(now){if(!on||scene!=='duel'||!img.complete)return;
  for(const p in TW){const w=TW[p],t=Math.min(1,(now-w.t0)/w.d);V[p]=w.a+(w.b-w.a)*w.e(t);if(t>=1)delete TW[p]}
  if(!busy){
   if(now>nextBlink){nextBlink=now+2200+Math.random()*3400;const d=Math.random()<.15;blinkE={t0:now,end:now+170};if(d)setTimeout(()=>{blinkE={t0:performance.now(),end:performance.now()+160}},260)}
   if(now>nextLook&&!(expr&&now<exprEnd)){nextLook=now+7000+Math.random()*7000;lookEnd=now+900+Math.random()*700;to('hy',1,220);setTimeout(()=>{if(!busy&&!(expr&&performance.now()<exprEnd))to('hy',0,260)},(lookEnd-now))}
   if(RC.hands&&now>nextFid){nextFid=now+9000+Math.random()*9000;to('ay',1,180);setTimeout(()=>{if(!busy)to('ay',0,260)},420)}}
  A=Math.round(breath(now)*4)/4;const eye=eyeNow(now),hx=Math.round(V.hx),hy=Math.round(V.hy),ax=Math.round(V.ax),ay=Math.round(V.ay),L=V.L;
  if(emote&&now>emote.end)emote=null;
  const k=[eye,hx,hy,ax,ay,A,L.toFixed(3),handN-hide,held&&[held.x,held.y,held.r,held.sy].map(v=>(+v||0).toFixed(2)).join(),emote&&emote.k+Math.floor((now-emote.t0)/33)].join('|');if(k===key)return;key=k;
  compose(eye,hx,hy,ax,ay);
  tg.clearRect(0,0,RW*K,CH*K);for(let y=0;y<RH*K;y++){const sy=Math.min(RH*K-1,y+Math.round(A*K*bw(y/K)));tg.drawImage(fig,0,sy,RW*K,1,0,y,RW*K,1)}
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,RW*K,CH*K);g.imageSmoothingEnabled=false;
  if(window.PORTRAIT)g.drawImage(img,...RC.base,0,0,RW*K,RH*K);
  if(L>.001){const s=1+.035*L;g.setTransform(s,0,0,s,PIV[0]*K*(1-s),PIV[1]*K*(1-s)+3*L*K)}
  g.drawImage(tmp,0,0);g.setTransform(1,0,0,1,0,0);
  if(PILE)drawPile();if(held&&held.flat)drawCard(g,held);
  if(emote)drawEmo(emote,now)}
 (function loop(now){requestAnimationFrame(loop);frame(now)})(performance.now());
 // carta voando: quadrilátero na cena, desenhado com matrix3d (mesma técnica do plano da mesa)
 function flyer(){const c=document.createElement('canvas');c.width=back.width;c.height=back.height;c.getContext('2d').drawImage(back,0,0);c.className='pesFly';$('#sceneDuel').appendChild(c);return c}
 function setQ(el,q){const m=homog(el.width,el.height,q);el.style.transform=`matrix3d(${m[0]},${m[3]},0,${m[6]},${m[1]},${m[4]},0,${m[7]},0,0,1,0,${m[2]},${m[5]},0,${m[8]})`}
 const heldQuad=()=>cardQuad(held,held.flat?flat2board:rig2board);
 function slotQuad(i){const[x,y,w,h]=SLOT.e[i],cw=CW.e,ch=cw*1.318,l=x+(w-cw)/2,t=y+(h-ch)/2;return[[l,t],[l+cw,t],[l+cw,t+ch],[l,t+ch]].map(p=>W2S(...P2W(...p)))}
 function deckQuad(){const d=DECKS.el.e,x=d.offsetLeft,y=d.offsetTop;return[[x+40,y+18],[x+150,y+22],[x+156,y+92],[x+30,y+88]].map(p=>W2S(...p))}
 function fly(el,q0,q1,ms,lift){return new Promise(res=>{const t0=performance.now(),d=ms/spd();
  (function f(now){const t=Math.min(1,(now-t0)/d),e=ez(t),up=Math.sin(Math.PI*t)*lift;
   setQ(el,q0.map((p,i)=>[p[0]+(q1[i][0]-p[0])*e,p[1]+(q1[i][1]-p[1])*e-up]));if(t<1)requestAnimationFrame(f);else res()})(t0)})}
 const FAN=J.fan?[J.fan[0]-RX,J.fan[1]-RY]:null;
 function setExpr(e,ms){expr=e;exprEnd=e?performance.now()+(ms||1e9):0}
 return{on:()=>on,
  show(v){on=v;cv.style.display=v?'block':'none';if(v){const now=performance.now();nextBlink=now+1500;nextLook=now+5000;nextFid=now+8000;lookEnd=0;busy=false;held=null;emote=null;hide=0;dropTo=-1;setExpr(null);for(const p in V){V[p]=0;delete TW[p]}key='';this.layout()}},
  layout(){if(!on)return;if(!window.PORTRAIT){if(cv.parentNode!==WRAP)WRAP.insertBefore(cv,$('#boardImg').nextSibling);cv.style.transform=`translate(${RX}px,${RY}px) scale(${1/K})`}
   else{const sc=$('#sceneDuel');if(cv.parentNode!==sc)sc.insertBefore(cv,WRAP);cv.style.transform=`translate(${WT.x+RX*WT.k}px,${WT.y+RY*WT.k}px) scale(${WT.k/K})`}key=''},
  // mão do oponente (as cartas viradas na mesa do engenheiro); a carta que está voando fica de fora até pousar
  hand(n){if(dropTo>=0&&n<=dropTo){hide=0;dropTo=-1}handN=n},
  // jogar: olha o espaço, inclina, tira uma carta do leque (ou da pilha na mesa) e ela voa até o espaço; resolve quando toca a mesa
  async playCard(slot){if(!on||!img.complete||slot==null)return;for(let i=0;busy&&i<40;i++)await wait(25);busy=true;lookEnd=0;setExpr({eye:'down'},2000);
   to('hy',2,200);to('L',1,320);to('ay',2,320);to('hx',(slot-2)*.6,300);
   if(FAN){held={x:FAN[0]+(slot-2)*6,y:FAN[1]+34,r:(slot-2)*.1,w:58};await wait(160);
    const y0=held.y,RISE=J.rise||46;await anim(230+(RISE-46)*2,t=>{held.y=y0-RISE*eo(t);held.r=(slot-2)*.1*(1+t*.6)})}
   else{const n=Math.max(1,handN-hide),c=pileCard(n-1,n);hide++;dropTo=handN-1;held=Object.assign({flat:true},c);await wait(140);
    const x0=c.x,y0=c.y,r0=c.r;await anim(260,t=>{const e=eo(t);held.y=y0-38*e;held.x=x0+(slot-2)*8*e;held.r=r0*(1-e)+(slot-2)*.08*e;held.sy=.42+.48*e;held.w=CW0+10*e})}
   const fl=flyer(),q0=heldQuad();setQ(fl,q0);held=null;key='';
   to('L',.35,380);to('ay',0,380);
   await fly(fl,q0,slotQuad(slot),360,70);
   // a carta vira ao tocar a mesa
   const q1=slotQuad(slot),mx=(q1[0][0]+q1[1][0])/2,mx2=(q1[3][0]+q1[2][0])/2;await fly(fl,q1,[[mx,q1[0][1]],[mx,q1[1][1]],[mx2,q1[2][1]],[mx2,q1[3][1]]],80,0);
   fl.remove();LAND=1;
   setTimeout(()=>{to('L',0,300);to('hy',0,300);to('hx',0,300);setExpr(null);busy=false},120/spd())},
  // comprar: a carta sai do baralho e entra atrás do leque (ou pousa na pilha da mesa)
  async draw(){if(!on||busy||!img.complete||window.PORTRAIT)return;busy=true;const fl=flyer();
   if(FAN){held={x:FAN[0],y:FAN[1]-14,r:0,w:58};const q1=heldQuad();held=null;
    await fly(fl,deckQuad(),q1,300,50);fl.remove();held={x:FAN[0],y:FAN[1]-14,r:0,w:58};key='';to('ay',1,120);
    await anim(200,t=>{held.y=FAN[1]-14+50*ez(t)});held=null;key='';to('ay',0,200)}
   else{hide++;const n=handN-hide+1,c=pileCard(n-1,Math.max(1,n));held=null;
    await fly(fl,deckQuad(),cardQuad(c,flat2board),340,60);fl.remove();hide=Math.max(0,hide-1);key=''}
   busy=false},
  think(){if(!on||busy)return;lookEnd=performance.now()+1200;emote={k:'dots',t0:performance.now(),end:performance.now()+1300/spd()};to('hy',1,250);setTimeout(()=>{if(!busy)to('hy',0,300)},1200/spd())},
  react(k,long){if(!on)return;const now=performance.now(),D=(long?1e9:1300)/spd(),E=(k,ms)=>emote={k,t0:now,end:now+(ms||D)};
   switch(k){
    case'pensativa':setExpr({eye:'down'},D);E('dots');break;
    case'surpresa':setExpr(null);E('bang',900/spd());V.hy=-3;to('hy',0,420,eo);break;
    case'desconfiada':setExpr({eye:'narrow'},D);to('hx',1,260);setTimeout(()=>to('hx',0,300),D);break;
    case'irritada':setExpr({eye:'narrow'},D);E('anger');[-2,2,-2,2,-1,0].forEach((v,i)=>setTimeout(()=>to('hx',v,60),i*70/spd()));break;
    case'satisfeita':setExpr({eye:'happy'},D);E('spark',900/spd());to('hy',2,180);setTimeout(()=>to('hy',0,260),200/spd());break;
    case'derrota':setExpr({eye:'closed'},D);E('drop',D);to('hy',4,700);to('L',.5,700);break;
    case'vitoria':setExpr({eye:'happy'},D);E('spark',D);to('hy',-2,400);break}}}}
const RIGS={pes:mkRig(@@PESJSON@@,'@@A:pes_rig.webp@@','pesC'),eng:mkRig(@@ENGJSON@@,'@@A:eng_rig.webp@@','engC'),adm:mkRig(@@ADMJSON@@,'@@A:adm_rig.webp@@','admC'),safe:mkRig(@@SAFEJSON@@,'@@A:safe_rig.webp@@','safeC')};
const RIG_OFF={on:()=>false,show(){},layout(){},hand(){},playCard:async()=>{},draw(){},think(){},react(){}};
/* oponentes sem sala: silhueta na cadeira ("identidade expurgada"), com as poses da introdução */
const SILR=(function(){const el=document.createElement('div');el.id='silC';el.innerHTML='<i></i>';const f=el.firstChild;let on=false,end=0,tm=0;
 const pose=n=>{f.style.backgroundPosition=`-${n%8*220}px -${Math.floor(n/8)*330}px`},set=(n,ms)=>{if(!on)return;pose(n);clearTimeout(tm);if(ms)tm=setTimeout(()=>on&&pose(0),ms/(SPD||1))};
 setInterval(()=>{if(on&&scene==='duel'&&Math.random()<.3&&!f.dataset.k)set([3,10,14,11,2][Math.floor(Math.random()*5)],1800)},3500);
 return{on:()=>false,show(v){on=v;el.style.display=v?'block':'none';if(v){f.dataset.k='';pose(0);this.layout()}},
  layout(){if(!on)return;if(!window.PORTRAIT){if(el.parentNode!==WRAP)WRAP.insertBefore(el,$('#boardImg').nextSibling);el.style.transform=''}
   else{const sc=$('#sceneDuel');if(el.parentNode!==sc)sc.insertBefore(el,WRAP);el.style.transform=`translate(${WT.x}px,${WT.y}px) scale(${WT.k})`}},
  hand(){},async playCard(){},draw(){},think(){set(3,1300)},
  react(k,long){const n={surpresa:8,irritada:6,satisfeita:15,desconfiada:9,derrota:20,vitoria:17,pensativa:3}[k];if(n!=null){f.dataset.k=long?1:'';set(n,long?0:1300)}}}})();
let PES=RIG_OFF;   // boneco da mesa atual
// celular em pé: mesa recortada (colunas) encaixada na largura; barras do inimigo e do jogador, mão e botões em volta
function layoutP(){const root=document.documentElement.style;
 if(!window.PORTRAIT){WRAP.style.transform='';WRAP.style.clipPath='';WT={k:1,x:0,y:0};PES.layout();return}
 const PH=window.PH||1672,[cx0,cy0,cx1,cy1]=BC.crop,k=941/(cx1-cx0),pb=Math.round(150+(cy1-cy0)*k+56),free=PH-(pb+90+250+200),oy=Math.round(Math.max(16,Math.min(400,free*.55)));
 // a barra do jogador fica logo abaixo da mesa; a mão usa todo o espaço até os botões (cartas maiores em celulares compridos)
 const top=oy+pb+84,by=Math.max(top+270,PH-175),room=by-24-top,cw=Math.round(Math.max(172,Math.min(290,room/1.318*.88))),hy=Math.round(top+Math.max(0,(room-cw*1.318)/2)+10);
 root.setProperty('--pb',(oy+pb)+'px');root.setProperty('--oy',oy+'px');root.setProperty('--hy',hy+'px');root.setProperty('--hcw',cw+'px');root.setProperty('--by',by+'px');root.setProperty('--th',(by-12-(oy+pb+70))+'px');
 WRAP.style.transform=`translate(${(-cx0*k).toFixed(1)}px,${(oy+150-cy0*k).toFixed(1)}px) scale(${k.toFixed(4)})`;WT={k,x:-cx0*k,y:oy+150-cy0*k};
 // espaço sobrando no topo: retrato do oponente, como nos jogos de cartas de celular
 const op=$('#oppTop'),lk=window.NPC_LOOK&&NPC_LOOK[CUR_NPC];op.style.display=oy>230&&lk?'block':'none';
 if(lk){op.style.top=Math.max(20,oy-300)+'px';op.querySelector('i').style.cssText=`background:${lk.img} 0 0/${lk.size} no-repeat`;op.querySelector('b').textContent=(NPCS[CUR_NPC]&&NPCS[CUR_NPC].name)||''}WRAP.style.clipPath=`inset(${cy0}px ${1672-cx1}px ${941-cy1}px ${cx0}px)`;PES.layout();
 if(typeof D!=='undefined'&&D&&D.view)render()}
addEventListener('layout',layoutP);
// mão: área e tamanho das cartas (deitado: bandeja do tabuleiro; em pé: largura toda)
const cssN=v=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue(v))||0;
const HAND=()=>window.PORTRAIT?{x:14,w:913,y:cssN('--hy')||930,cw:cssN('--hcw')||172}:BC.hand;E.RULES.SLOTS=NS;
const CW={e:108,p:122};
const COL={'1440':'#ff4a44','1178':'#ff4a44','1155':'#ff4a44','3812':'#ff4a44','127':'#3df07a','007':'#aab8bc','106':'#ff4a44','074':'#aab8bc','043':'#3df07a','049':'#aab8bc','682':'#9aa0a6','3008':'#a49ab8','096':'#9aa0a6','001':'#e5ac30',T074:'#b58cff',
 '158':'#e5c03a','088':'#3df07a','138':'#3df07a','119':'#a49ab8','075':'#aab8bc','072':'#a49ab8','082':'#aab8bc','054':'#3df07a','060':'#ff4a44','008':'#aab8bc',T088:'#7ad65a'};
window.CARD_COL=COL;
/* texto de habilidade gerado pelas palavras-chave, por cima da caixa bege da arte */
const KWBOX=@@KWBOX@@;
const KWRE=new RegExp('('+Object.keys(E.GLOSS).sort((a,b)=>b.length-a.length).map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','g');
const kwMark=t=>t.replace(KWRE,'<b>$1</b>');
function kwFit(L,bw,bh,fs0){let fs=fs0;const longest=Math.max(...L.join(' ').split(' ').map(w=>w.length));for(;fs>4;fs-=.25){if(longest*.45*fs>bw)continue;let n=0;for(const x of L){let ln=1,cur=0;for(const wd of x.split(' ')){const ww=(wd.length+1)*.43*fs;if(cur+ww>bw&&cur>0){ln++;cur=ww}else cur+=ww}n+=ln}if(n*fs*1.02+(L.length-1)*fs*.25<=bh)break}return fs}
// cartas grandes: nome + resumo; se a letra ficar pequena demais, só o nome das habilidades
function kwBox(def,w){const d=DEF[def],b0=KWBOX[def];if(!b0||!d.desc||d.special||d.printed)return'';   // printed: o texto já está na arte   // carta especial (001): o texto e os ∞ já estão na arte

 // habilidade exclusiva (Keter): mantém o ícone original da arte e escreve só à direita dele
 const b=d.exclusive?[b0[0],b0[5],b0[2],b0[6],b0[4]]:b0;const bw=b[3]/100*w*.94,bh=b[4]/100*w*1.318*.9;
 const full=d.desc.map(x=>x.t?x.n+': '+x.t:x.n);let fs=kwFit(full,bw,bh,w*.07),sm=w<200||fs<8,html;
 if(sm){fs=kwFit(d.short,bw,bh,w*.11);html=d.short.map(n=>`<p><b>${n}</b></p>`).join('')}
 else html=d.desc.map(x=>`<p><b>${x.n}${x.t?':':''}</b> ${x.t}</p>`).join('');
 fs=Math.max(5,Math.floor(fs)); // tamanho inteiro: letra mais nítida
 return `<div class="kwb ${sm?'sm':'lg'}" style="left:${b[1]}%;top:${b[2]}%;width:${b[3]}%;height:${b[4]}%;--kb:${b[0]}"><div style="font-size:${fs}px">${html}</div></div>`}
// habilidades com o resumo (prévia, inventário, álbum)
function kwGloss(def){const d=DEF[def];if(!d.desc)return'';return `<div class="kwg">${d.desc.concat(d.breachDesc?[d.breachDesc]:[]).map(x=>`<div><b>${x.n}</b>${x.t?' — '+x.t:''}</div>`).join('')}</div>`}
window.kwBox=kwBox;window.kwGloss=kwGloss;window.kwMark=kwMark;
const ART={T074:'s074 tok',T088:'s088 tok'};for(const k in DEF)if(!DEF[k].token)ART[k]='s'+k;window.CARD_ART=ART;
const PROF={defensive:'DEFENSIVO',aggressive:'AGRESSIVO',unstable:'INSTÁVEL'};
const CLSN={unique:'Única',safe:'Safe',euclid:'Euclídeo',keter:'Keter',neutral:'Neutra',token:'Ficha'};window.CLSN=CLSN;
let S=null,D=null,G=0,T=null;
let SPD=1;try{SPD=+localStorage.getItem('scp-duel-speed')||1}catch(e){}
const sleep=ms=>new Promise(r=>setTimeout(r,ms/SPD));
const sHit=()=>tone(150,.14,'sawtooth',.1,55);
const zone=i=>i<=3?'z1':i<=6?'z2':i<=9?'z3':'z4';

/* ---------- cartas ---------- */
function cardEl(c,w,cls){ // c = {def, atk?, hp?, maxHp?, sick?, statuses?}
 const d=DEF[c.def],atk=c.atk==null?d.atk:c.atk,hp=c.hp==null?d.hp:c.hp,mh=c.maxHp==null?d.hp:c.maxHp,e=document.createElement('div');
 e.className='dcard '+(d.special?'sp ':'')+(cls||'')+(c.infected?' infected':'')+(c.statuses&&c.statuses.some(s=>s.type==='silence')?' silenced':'');e.style.setProperty('--w',w+'px');e.style.setProperty('--c',COL[c.def]);if(c.uid)e.dataset.uid=c.uid;
 const art=ART[c.def]?`<div class="art ${ART[c.def]}"></div>`:`<div class="art nt"><div class="nh">${d.name}</div><div class="np"></div><div class="nx">${d.nick}</div></div>`;
 const bd=[];if(c.sick&&c.owner==='p')bd.push('<span>Zz</span>');if(c.statuses&&c.statuses.some(s=>s.type==='uncontrolled'))bd.push('<span class="bad">!</span>');if(c.statuses&&c.statuses.some(s=>s.type==='plague'))bd.push('<span class="pl">P</span>');if(c.copied)bd.push('<span class="cp">C</span>');if(c.statuses&&c.statuses.some(s=>s.type==='silence'))bd.push('<span class="si">MUDO</span>');if(c.infected)bd.push('<span class="inf">INF</span>');if(c.statuses&&c.statuses.some(s=>s.type==='fury'))bd.push('<span class="fu">FÚRIA</span>');if(c.statuses&&c.statuses.some(s=>s.type==='graffiti'))bd.push('<span class="gf">GRAFITE</span>');{const pz=c.statuses&&c.statuses.find(s=>s.type==='poison');if(pz)bd.push(`<span class="pz">☠${pz.n}</span>`);const wk=c.statuses&&c.statuses.filter(s=>s.type==='weak').reduce((a,s)=>a+s.n,0);if(wk)bd.push(`<span class="wk">−${wk}</span>`)}
 e.innerHTML=`${art}${kwBox(c.def,w)}${d.token?`<div class="tokl">${c.def==='T088'?'REPTILIANO':'FICHA 074-1'}</div>`:d.special?'':`<div class="cost" title="Custo em PC">${d.cost}</div>`}<div class="st a"><b class="${atk>d.atk?'up':atk<d.atk?'dn':''}">${d.special?'∞':atk}</b></div><div class="st h"><b class="${hp<mh?'dn':mh>d.hp?'up':''}">${d.special?'∞':hp}</b></div><div class="bdg">${bd.join('')}</div>`;
 return e}
const slotPos=(side,i,w)=>{const[x,y,sw,sh]=SLOT[side][i];return[x+(sw-w)/2,y+(sh-w*1.318)/2]};
const unitEl=uid=>document.querySelector(`#fldE .dcard[data-uid="${uid}"],#fldP .dcard[data-uid="${uid}"]`);
function center(el){if(!el)return[836,470];const w=parseFloat(el.style.getPropertyValue('--w'));return[parseFloat(el.style.left)+w/2,parseFloat(el.style.top)+w*.66]}
function pop(x,y,t,col,sz){const d=document.createElement('div');d.className='dpop';d.style.left=x+'px';d.style.top=y+'px';d.style.color=col||'#fff';if(sz)d.style.fontSize=sz+'px';d.textContent=t;(arguments[5]||$('#sceneDuel')).appendChild(d);setTimeout(()=>d.remove(),1150)}
const popAt=(uid,t,col,sz)=>{const[x,y]=P2W(...center(unitEl(uid)));pop(x,y,t,col,sz,WRAP)};
// faíscas do impacto (canvas leve, só durante o golpe)
function impact(x,y){const c=document.createElement('canvas');c.width=160;c.height=160;c.className='impact';c.style.left=(x-80)+'px';c.style.top=(y-80)+'px';WRAP.appendChild(c);
 const g=c.getContext('2d'),P=[];for(let i=0;i<18;i++){const a=Math.random()*6.283,v=120+Math.random()*260;P.push({x:80,y:80,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:.22+Math.random()*.25})}
 let t0=performance.now();(function f(now){const t=(now-t0)/1000;g.clearRect(0,0,160,160);
  g.globalAlpha=Math.max(0,1-t*5);g.fillStyle='#fff6d0';g.beginPath();g.arc(80,80,10+t*120,0,6.283);g.fill();
  let any=false;for(const p of P){if(t>p.l)continue;any=true;g.globalAlpha=1-t/p.l;g.fillStyle=t<p.l*.4?'#fff':'#ffb84a';g.fillRect(Math.round(p.x+p.vx*t),Math.round(p.y+p.vy*t),3,3)}
  if(any||t<.2)requestAnimationFrame(f);else c.remove()})(t0)}
function shake(){window.Mobile&&Mobile.buzz(25);const s=$('#sceneDuel');s.classList.remove('shake');void s.offsetWidth;s.classList.add('shake')}
async function banner(t,sub,ms){const b=$('#dBanner');b.querySelector('b').innerHTML=t+(sub?`<small>${sub}</small>`:'');b.classList.remove('out');b.style.display='block';await sleep((ms||900)-170);b.classList.add('out');await sleep(170);b.style.display='none';b.classList.remove('out')}

/* ---------- inspeção ---------- */
function preview(c){const p=$('#prev'),pi=$('#prevInfo');if(!c){p.classList.remove('on');pi.classList.remove('on');return}
 p.innerHTML='';p.appendChild(cardEl(c,300));p.classList.add('on');const d=DEF[c.def];
 let h=d.special?`<b>${d.name}</b> · Única · <u>sem custo</u><br><i>Manifestação anômala — não pertence ao seu baralho.</i>`:`<b>${d.name}</b> · ${CLSN[d.cls]} · <u>${d.cost} PC</u><br>Risco de implantação: <i>${d.risk?'+'+d.risk:'0'} RR</i>`;
 if(d.desc)h+=kwGloss(c.def);
 if(c.def==='T074')h+=`<br>Ficha invocada pelo SCP-074. Some ao ser destruída.`;
 if(c.def==='T088')h+=`<br>Ficha invocada pelo SCP-088. Some ao ser destruída.`;
 if(c.infected)h+=`<br><i>INFECTADA:</i> cópia 1/1 criada por Contagiar (SCP-008). Mantém as habilidades e some ao ser destruída.`;
 if(c.statuses&&c.statuses.some(s=>s.type==='silence'))h+=`<br><i>SILENCIADA:</i> ${c.statuses.some(s=>s.type==='silence'&&!s.round)?'enquanto quem silenciou estiver em campo.':'até o próximo turno de quem silenciou.'}`;
 if(c.undyingUsed)h+=`<br><i>Imortal já usado nesta partida.</i>`;
 if(c.copied)h+=`<br><u>Copiando até o fim do turno:</u> ${E.KW[c.copied]?kwMark(E.KW[c.copied].txt(c.copiedE||{n:1})):c.copied}`;
 {const pz=c.statuses&&c.statuses.find(s=>s.type==='poison');if(pz)h+=`<br><i>ENVENENADA (${pz.n}):</i> sofre ${pz.n} de dano no início do turno do dono e perde 1 Veneno.`;const wk=c.statuses&&c.statuses.filter(s=>s.type==='weak').reduce((a,s)=>a+s.n,0);if(wk)h+=`<br><i>ENFRAQUECIDA:</i> −${wk} de Ataque até o próximo turno de quem enfraqueceu.`}
 if(c.statuses&&c.statuses.some(s=>s.type==='plague'))h+=`<br><i>PESTE:</i> sofre dano de novo no próximo turno do SCP-049.`;
 if(c.statuses&&c.statuses.some(s=>s.type==='uncontrolled'))h+=`<br><i>DESCONTROLADO:</i> não ataca no próximo turno.`;
 if(c.statuses&&c.statuses.some(s=>s.type==='graffiti'))h+=`<br><i>MARCADA PELO GRAFITE:</i> não ataca neste turno e é destruída no próximo turno do SCP-1155 se ainda estiver em campo.`;
 if(c.statuses&&c.statuses.some(s=>s.type==='fury'))h+=`<br><i>FÚRIA:</i> o próximo ataque vai no inimigo mais próximo, ignorando a coluna.`;
 pi.innerHTML=h;pi.classList.add('on');pi.style.top=(30+396+6)+'px'}

/* ---------- desenho ---------- */
function live(){return S&&!D.busy&&!S.winner&&S.active==='p'&&S.phase==='plan'}
function rrHTML(rr,gh){let h='<label>RR</label>';for(let i=1;i<=10;i++)h+=`<i class="${i<=rr?'on '+zone(i):i<=rr+gh?'gh':''}"></i>`;return h+`<b>${rr}</b>`}
/* render com continuidade: cada carta lembra onde estava (pelo uid); se mudou de lugar ou de tamanho (mão → mesa),
   desliza até o lugar novo em vez de sumir e aparecer. Cartas novas entram com animação própria. */
let PREV=new Map(),FIRST=true;
function render(){const V=D.view;if(!V)return;
 // memória curta: a carta some da mão um evento antes de aparecer na mesa, então guarda a última posição por 2 s
 const now=performance.now();for(const[k,v]of PREV)if(now-v.at>2000)PREV.delete(k);
 document.querySelectorAll('#fldE .dcard,#fldP .dcard,#handL .dcard').forEach(e=>{if(e.dataset.uid&&!e.classList.contains('die')&&!e.dataset.noprev){const r=e.getBoundingClientRect(),w=parseFloat(e.style.getPropertyValue('--w'));PREV.set(e.dataset.uid,{rl:r.left,rt:r.top,rw:r.width,l:parseFloat(e.style.left),t:parseFloat(e.style.top),w,at:now})}});
 ['#fldE','#fldP','#handL'].forEach(s=>$(s).innerHTML='');
 for(const side of['e','p'])V.sides[side].field.forEach((u,i)=>{if(!u)return;const w=CW[side],el=cardEl(u,w,u.sick&&side==='p'?'sick':'');const[l,t]=slotPos(side,i,w);el.style.left=l+'px';el.style.top=t+'px';
  if(side==='p'&&live()&&E.canAttack(S,'p',u.uid).ok)el.classList.add('can');if(AIM&&AIM.uid===u.uid)el.classList.add('aimsrc');
  if(D.tgt&&D.tgt.includes(u.uid))el.classList.add(D.picked&&D.picked.includes(u.uid)?'selc':'tg');
  el.addEventListener('mouseenter',()=>preview(u));el.addEventListener('mouseleave',()=>preview(null));
  el.addEventListener('click',e=>{e.stopPropagation();onUnit(u,side)});$(side==='e'?'#fldE':'#fldP').appendChild(el);glide(el,u.uid,l,t,w,side==='e'?(LAND?'flipE':'inE'):'inP')});
 const HD=HAND(),hand=V.sides.p.hand,n=hand.length,step=n>1?Math.min(HD.cw+22,(HD.w-HD.cw-40)/(n-1)):0,total=(n-1)*step+HD.cw,x0=HD.x+(HD.w-total)/2,pcNow=V.sides.p.pc;
 hand.forEach((c,i)=>{const el=cardEl(c,HD.cw,'hd'),d=DEF[c.def];el.style.left=(x0+i*step)+'px';el.style.top=HD.y+'px';if(BC.cls==='b6'&&!window.PORTRAIT){el.style.setProperty('--dx',(1380-(x0+i*step)-HD.cw/2)+'px');el.style.setProperty('--dy','30px')}
  {const t=i-(n-1)/2,R=window.PORTRAIT?1.6:Math.min(3.4,16/Math.max(1,n));el.style.setProperty('--rot',(t*R).toFixed(2)+'deg');el.style.setProperty('--ay',(Math.abs(t)*Math.abs(t)*(window.PORTRAIT?1.5:3.2)).toFixed(1)+'px');el.style.setProperty('--i',i)}
  const ok=live()&&(d.special||pcNow>=d.cost&&V.sides.p.field.some(x=>!x));if(!ok)el.classList.add('nope');if(d.special)el.classList.add('gold');if(!d.special&&pcNow<d.cost)el.querySelector('.cost').classList.add('lo');
  if(D.sel===c.uid)el.classList.add('selc');
  el.addEventListener('mouseenter',()=>{preview(c);setGhost(d.risk)});el.addEventListener('mouseleave',()=>{preview(null);setGhost(0)});
  el.addEventListener('click',e=>{e.stopPropagation();onHand(c)});$('#handL').appendChild(el);glide(el,c.uid,x0+i*step,HD.y,HD.cw,'draw')});
 FIRST=false;ui();requestAnimationFrame(()=>{const mob=window.Mobile&&Mobile.on();if(mob&&D.sel){const c=D.view.sides.p.hand.find(x=>x.uid===D.sel);if(c){preview(c);return}}if($('#prev').classList.contains('on')&&(mob||!document.querySelector('.dcard:hover')))preview(null)})}
function glide(el,uid,l,t,w,enter){const o=PREV.get(String(uid));
 if(!o){if(!FIRST||enter!=='draw'){el.classList.add(enter);el.addEventListener('animationend',()=>el.classList.remove(enter),{once:true})}return}
 el.style.transition='none';const r=el.getBoundingClientRect();if(!r.width)return;const u=r.width/w;   // px de tela por unidade do contêiner
 if(Math.abs(o.rl-r.left)<1&&Math.abs(o.rt-r.top)<1&&Math.abs(o.rw-r.width)<1){el.style.transition='';return}
 const k=o.rw/r.width;el.style.transformOrigin='0 0';el.style.transform=`translate(${(o.rl-r.left)/u}px,${(o.rt-r.top)/u}px) scale(${k})`;
 el.classList.add('glide');void el.offsetWidth;el.style.transition='';el.style.transform='';
 setTimeout(()=>{el.classList.remove('glide');el.style.transformOrigin=''},420)}
let ghost=0;function setGhost(n){ghost=n;if(D&&D.view)ui()}
function ui(){const V=D.view,P=V.sides.p,Em=V.sides.e;
 $('#pvE').textContent=Em.hp;$('#pvP').textContent=P.hp;DECKS.set(Em.deckN,P.deckN);PES.hand(Em.hand.length);
 $('#pcBox').innerHTML=`<b>PC</b><i>${P.pc}/${P.pcMax}</i>`;
 const rE=$('#rrE'),rP=$('#rrP');rE.innerHTML=rrHTML(Em.rr,0);rP.innerHTML=rrHTML(P.rr,ghost);rE.classList.toggle('alert',Em.rr>=7);rP.classList.toggle('alert',P.rr>=7);
 const em=$('#btnEmerg');let w='';if(!live())w='AGUARDE';else{const c=E.canProtocol(S,'p');if(!c.ok)w={USED:'JÁ USADA',PC_LOW:'SEM PC',RR_ZERO:'RR ZERO'}[c.reason]||''}
 em.classList.toggle('dis',!!w);em.querySelector('.why').textContent=w;em.classList.toggle('act',D.mode==='em');
 const en=$('#btnEnd'),off=!live();en.classList.toggle('dis',off);en.querySelector('.why').textContent=(S&&!S.winner&&S.active==='e')?'INIMIGO...':'';
 const info=(s,x)=>`MÃO ${x.hand.length} · BAR ${x.deckN} · DESC ${x.discardN}`;
 const pk=(x)=>x.pocket.length?`\n<em>◌ BOLSO ×${x.pocket.length}</em>`:'';
 $('#pkE').innerHTML=`PERFIL <strong>${PROF[S.profiles.e]}</strong>\n${info('e',Em)}${pk(Em)}${Em.fatigue?`\n<strong>FADIGA ${Em.fatigue}</strong>`:''}`;
 $('#pkP').innerHTML=`${info('p',P)}${pk(P)}${P.fatigue?`\n<strong>FADIGA ${P.fatigue}</strong>`:''}`;
 $('#pvE').classList.remove('tg');
 const h=$('#dHint');if(D.hint&&!T){h.style.display='block';h.firstElementChild.textContent=D.hint}else h.style.display='none';
 $('#coach').classList.toggle('hid',!T||!!D.busy||!!S.winner);requestAnimationFrame(tutRing);
 const sl=$('#slotsP').querySelectorAll('.slotHit');sl.forEach((s,i)=>s.classList.toggle('ok',D.mode==='play'&&live()&&!V.sides.p.field[i]));
 }
const cols=[];function colHi(i,cls){cols.forEach((c,j)=>{c.classList.toggle('on',j===i&&cls==='on')})}

/* ---------- entrada do jogador ---------- */
function clearMode(){D.mode=null;D.sel=null;D.tgt=null;D.pend=null;D.picked=null;D.hint='';ghost=0;render()}
function onHand(c){if(!live())return;const d=DEF[c.def];
 if(d.special){use001Ask(c);return}
 if(T&&!(T.step.wait==='play'&&c.def===T.step.def)){tutDeny();return}
 if(S.sides.p.pc<d.cost){pop(CX(),720,'PC INSUFICIENTE','#ff8a6a',54);sDeny();return}
 if(!S.sides.p.field.some(x=>!x)){pop(CX(),720,'SEM ESPAÇO','#ff8a6a',54);sDeny();return}
 if(D.sel===c.uid){clearMode();return}
 D.mode='play';D.sel=c.uid;D.tgt=null;const after=S.sides.p.rr+d.risk;
 D.hint=d.risk?`Escolha uma coluna livre — risco: +${d.risk} RR (${S.sides.p.rr} → ${Math.min(10,after)})${after>=10?'  ⚠ RUPTURA!':''}`:'Escolha uma coluna livre no seu lado do tabuleiro';sClick();render()}
function onSlot(i){if(!live()||D.mode!=='play'||S.sides.p.field[i])return;
 if(T&&T.step.slot!==i){tutDeny();return}const uid=D.sel,c=S.sides.p.hand.find(x=>x.uid===uid);if(!c)return;
 if(E.TARGETED[c.def]){const ts=E.targetsFor(S,'p',c.def,i);if(ts.length){D.mode='target';D.pend={uid,slot:i};D.tgt=ts;D.hint=({'106':'DIMENSÃO DE BOLSO: escolha qualquer carta em campo para o Bolso','158':'EXTRAÇÃO DE ESSÊNCIA: escolha quem perde as habilidades','072':'APAGAR DA MEMÓRIA: escolha quem perde as habilidades nesta rodada','119':'ENVELHECIMENTO: escolha quem perde 2 ATQ e 2 VIDA'})[c.def]+' (ESC cancela)';sClick();render();return}}
 if((DEF[c.def].kw||[]).some(e=>e.k==='entra_peste')){const ts=E.pestTargets(S,'p');if(ts.length){D.mode='pest';D.pend={uid,slot:i};D.tgt=ts;D.picked=[];D.hint='PESTILÊNCIA: escolha até 2 alvos (ENTER confirma, ESC cancela)';sClick();render();return}}
 confirmPlay(uid,i,null)}
function onUnit(u,side){if(!live())return;if(!D.tgt&&side==='p'&&!D.mode){aimStart(u.uid);return}if(!D.tgt||!D.tgt.includes(u.uid))return;
 if(D.mode==='target'){confirmPlay(D.pend.uid,D.pend.slot,u.uid);return}
 if(D.mode==='pest'){const k=D.picked.indexOf(u.uid);if(k>=0)D.picked.splice(k,1);else D.picked.push(u.uid);sClick();
  if(D.picked.length>=Math.min(2,D.tgt.length)){confirmPlay(D.pend.uid,D.pend.slot,null,D.picked.slice());return}render()}}
function pestConfirm(){if(D.mode==='pest'&&D.picked.length)confirmPlay(D.pend.uid,D.pend.slot,null,D.picked.slice())}
function onUnitInfo(){}
function confirmPlay(uid,slot,target,targets){const c=S.sides.p.hand.find(x=>x.uid===uid);if(!c)return;const d=DEF[c.def],after=S.sides.p.rr+d.risk;
 if(after>=E.RULES.RR_MAX){D.mode=null;D.sel=null;D.tgt=null;D.pend=null;D.picked=null;D.hint='';ghost=0;render()}
 if(after>=E.RULES.RR_MAX){UI.open(`<h2 class="glitch">RUPTURA IMINENTE</h2><div class="sub">// ${d.name} · +${d.risk} RR</div><p>Esta jogada leva o seu RR a <b style="color:#ff5a3a">10</b> e aciona uma <b style="color:#fff">ruptura de contenção</b>.</p><p class="dim">${(()=>{let b=null;for(const u of S.sides.p.field.concat([{def:c.def}]))if(u&&DEF[u.def].breach&&(!b||DEF[u.def].risk>DEF[b.def].risk))b=u;return b?'Unidade escolhida: '+DEF[b.def].name+' — '+DEF[b.def].breach.name+' ('+DEF[b.def].breach.dmg+' de dano direto a você e a unidade não ataca no próximo turno).':'Nenhuma unidade instável em campo: falha operacional (−2 PC).'})()} Depois da ruptura o RR volta para 5.</p><div class="act"><button class="abtn" id="cx">CANCELAR</button><button class="abtn alt" id="cy">ASSUMIR O RISCO</button></div>`,'breach');
  $('#cx').onclick=()=>{UI.close(true);clearMode()};$('#cy').onclick=()=>{UI.close();execPlay(uid,slot,target,targets)};return}
 execPlay(uid,slot,target,targets)}
async function execPlay(uid,slot,target,targets){const c=S.sides.p.hand.find(x=>x.uid===uid);D.mode=null;D.sel=null;D.tgt=null;D.pend=null;D.picked=null;D.hint='';ghost=0;await act({type:'PLAY',uid,slot,target,targets,def:c&&c.def})}
async function act(a){if(D.busy)return false;const TG=G;D.busy=true;render();const r=E.dispatch(S,a);if(!r.ok){D.busy=false;render();return false}
 await playEvents(r.events,TG);if(TG!==G)return;
 if(!S.winner&&S.active==='e')await runAI(TG);
 if(TG!==G)return;D.busy=false;D.view=E.snap(S);render();tutAfter(a);scryAsk();return true}
async function runAI(TG){PES.think();while(!S.winner&&S.active==='e'&&TG===G){await sleep(210);const a=T?tutOpp():E.aiChoose(S,'e'),r=E.dispatch(S,a);await playEvents(r.events,TG)}}
function emergency(){if(!live())return;if(T&&T.step.wait!=='protocol'){tutDeny();return}const c=E.canProtocol(S,'p');if(!c.ok){pop(window.PORTRAIT?700:1500,window.PORTRAIT?+getComputedStyle(document.documentElement).getPropertyValue('--by').replace('px','')||1200:500,{USED:'JÁ USADA',PC_LOW:'SEM PC',RR_ZERO:'RR JÁ É ZERO'}[c.reason]||'—','#ff8a6a',48);sDeny();return}clearMode();act({type:'PROTOCOL'})}
function endTurn(force){aimEnd();if(!live())return;if(T&&T.step.wait!=='end'){tutDeny();return}
 // aviso: ainda há cartas que podem atacar neste turno
 const idle=force||T?[]:E.legalActions(S,'p').filter(a=>a.type==='ATTACK').map(a=>a.uid).filter((u,i,arr)=>arr.indexOf(u)===i);
 if(idle.length){idle.forEach(u=>{const el=unitEl(u);if(el){el.classList.remove('nudge');void el.offsetWidth;el.classList.add('nudge')}});sDeny();
  const names=idle.map(u=>{const f=E.findUnit(S,u);return f?DEF[f.unit.def].name:''}).filter(Boolean);
  UI.open(`<h2>CARTAS SEM ATACAR</h2><div class="sub">// ${idle.length} ${idle.length>1?'cartas ainda podem':'carta ainda pode'} atacar neste turno</div><p style="text-align:center">${names.join(', ')}</p><p class="dim" style="text-align:center">Encerrar o turno mesmo assim?</p><div class="act"><button class="abtn" id="etBack">VOLTAR E ATACAR</button><button class="abtn alt" id="etGo">ENCERRAR TURNO</button></div>`,'etWarn');
  $('#etBack').onclick=()=>UI.close(true);$('#etGo').onclick=()=>{UI.close();endTurn(true)};return}
 clearMode();act({type:'END_TURN'})}

/* ---------- ATAQUE COM SETA (estilo Hearthstone): arraste da sua carta até o alvo, ou clique na carta e depois no alvo ---------- */
let AIM=null;
const ARW=(function(){const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg');s.id='aimArrow';
 s.innerHTML='<defs><linearGradient id="aimG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a1a12"/><stop offset="1" stop-color="#ff5a2a"/></linearGradient><linearGradient id="aimG2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c02a14"/><stop offset="1" stop-color="#ffd35a"/></linearGradient></defs><path class="tr"/><path class="bd"/><polygon class="hd"/><circle class="rt" r="34"/>';
 document.body.appendChild(s);return s})();
function ctr(el){const r=el.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]}
function aimTargetAt(x,y){for(const e of document.elementsFromPoint(x,y)){const c=e.closest&&e.closest('#fldE .dcard');if(c&&!c.classList.contains('die'))return{el:c,uid:+c.dataset.uid};if(e.id==='pvE'||(e.closest&&e.closest('#pvE')))return AIM&&E.canFace(S,'p',AIM.uid)?{el:$('#pvE'),uid:'face'}:null}return null}
function aimDraw(x,y){if(!AIM)return;const src=unitEl(AIM.uid);if(!src){aimEnd();return}const[sx,sy]=ctr(src);const t=aimTargetAt(x,y);
 document.querySelectorAll('.aimtg').forEach(e=>e.classList.remove('aimtg'));let ex=x,ey=y;if(t){t.el.classList.add('aimtg');[ex,ey]=ctr(t.el)}ARW.classList.toggle('lock',!!t);
 const dx=ex-sx,dy=ey-sy,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,cx=sx+dx*.5-uy*L*.18*Math.sign(dx||1),cy=sy+dy*.5+ux*L*.18*Math.sign(dx||1)-L*.12;
 const tx=ex-ux*28,ty=ey-uy*28,dpath=`M${sx},${sy} Q${cx},${cy} ${tx},${ty}`;ARW.querySelector('.tr').setAttribute('d',dpath);ARW.querySelector('.bd').setAttribute('d',dpath);
 const ax=ex-cx,ay=ey-cy,al=Math.hypot(ax,ay)||1,hx=ax/al,hy=ay/al,px=-hy,py=hx,b=[ex-hx*44,ey-hy*44];
 ARW.querySelector('.hd').setAttribute('points',`${ex},${ey} ${b[0]+px*24},${b[1]+py*24} ${b[0]-hx*-6},${b[1]-hy*-6} ${b[0]-px*24},${b[1]-py*24}`);
 const rt=ARW.querySelector('.rt');rt.setAttribute('cx',ex);rt.setAttribute('cy',ey);rt.style.transformOrigin=`${ex}px ${ey}px`;aimPrev(t);AIM.t=t}
/* prévia do golpe: quanto cada carta perde e quem é destruído */
let PVK='';function aimPrev(t){const k=t&&AIM?AIM.uid+'>'+t.uid:'';if(k===PVK)return;PVK=k;document.querySelectorAll('.aimP').forEach(e=>e.remove());if(!k)return;
 const v=E.previewAttack(S,'p',AIM.uid,t.uid);if(!v)return;const tag=(el,h,c)=>{if(!el)return;const[x,y]=ctr(el),d=document.createElement('div');d.className='aimP '+c;d.style.left=x+'px';d.style.top=y+'px';d.innerHTML=h;document.body.appendChild(d)};
 for(const u in v.units){const q=v.units[u];tag(unitEl(+u),q.dead?'☠':q.d>0?'+'+q.d:'−'+-q.d,q.dead?'dead':q.d>0?'heal':'')}
 if(v.face<0)tag($('#pvE'),'−'+-v.face,'')}
function aimStart(uid,drag){if(!live())return;const c=E.canAttack(S,'p',uid);
 if(!c.ok){pop(CX(),window.PORTRAIT?700:740,{SICK:'ACABOU DE ENTRAR (Zz)',USED:'JÁ ATACOU NESTE TURNO',NO_ATK:'SEM ATAQUE',BLOCKED:'NÃO PODE ATACAR'}[c.reason]||'NÃO PODE ATACAR','#ff8a6a',46);sDeny();return}
 if(T&&T.step.wait!=='attack'){tutDeny();return}
 clearMode();AIM={uid,drag:!!drag};ARW.classList.add('on');sClick();render();const el=unitEl(uid);if(el){const[x,y]=ctr(el);aimDraw(x,y-60)}}
function aimEnd(){AIM=null;aimPrev(null);ARW.classList.remove('on','lock');document.querySelectorAll('.aimtg,.aimsrc').forEach(e=>e.classList.remove('aimtg','aimsrc'))}
function faceTry(x,y){if(!AIM||E.canFace(S,'p',AIM.uid))return false;for(const e of document.elementsFromPoint(x,y))if(e.id==='pvE'||(e.closest&&e.closest('#pvE'))){pop(CX(),window.PORTRAIT?700:740,'TEM UMA CARTA NA FRENTE: ATAQUE ELA PRIMEIRO','#ff8a6a',40);sDeny();return true}return false}
async function aimFire(t){const uid=AIM.uid;aimEnd();if(!t)return;if(T&&T.step.wait==='attack'&&t.uid==='face'){tutDeny();return}await act({type:'ATTACK',uid,target:t.uid})}
document.addEventListener('pointerdown',e=>{if(scene!=='duel'||!S)return;const c=e.target.closest&&e.target.closest('#fldP .dcard');
 if(AIM){e.stopPropagation();e.preventDefault();const t=aimTargetAt(e.clientX,e.clientY);if(t)aimFire(t);else{faceTry(e.clientX,e.clientY);aimEnd();render()}return}
 if(c&&live()&&!D.mode&&c.classList.contains('can')){e.preventDefault();aimStart(+c.dataset.uid,true);if(AIM){AIM.x0=e.clientX;AIM.y0=e.clientY}}},true);
document.addEventListener('pointermove',e=>{if(AIM)aimDraw(e.clientX,e.clientY)},true);
document.addEventListener('pointerup',e=>{if(!AIM||!AIM.drag)return;const moved=Math.hypot(e.clientX-(AIM.x0||0),(e.clientY-(AIM.y0||0)))>12;
 if(moved){const t=aimTargetAt(e.clientX,e.clientY);if(t)aimFire(t);else{faceTry(e.clientX,e.clientY);aimEnd();render()}}else AIM.drag=false},true);
// o clique que inicia/encerra a mira não deve chegar aos outros manipuladores
document.addEventListener('click',e=>{if(scene==='duel'&&(AIM||(D&&!D.tgt&&e.target.closest&&e.target.closest('#fldP .dcard.can'))))e.stopPropagation()},true);
addEventListener('contextmenu',e=>{if(AIM){e.preventDefault();aimEnd();render()}});
/* ---------- Autorização de Arquivo (bônus da Rebeca): escolher 1 das 2 cartas do topo ---------- */
function scryAsk(){if(!S||S.winner||S.phase!=='scry'||S.active!=='p'||!S.scryOffer)return;const box=$('#scryBox'),row=box.querySelector('.scr');row.innerHTML='';
 S.scryOffer.cards.forEach(c=>{const el=cardEl({def:c.def},230,'scc');el.style.position='relative';el.style.left=el.style.top='auto';
  el.addEventListener('mouseenter',()=>preview({def:c.def}));el.addEventListener('mouseleave',()=>preview(null));
  el.addEventListener('click',async e=>{e.stopPropagation();audio();if(D.busy)return;box.classList.remove('on');preview(null);sClick();await act({type:'SCRY',uid:c.uid})});row.appendChild(el)});
 box.classList.add('on');tone(520,.08,'square',.05);setTimeout(()=>tone(780,.1,'square',.05),80)}
/* ---------- SCP-001 ---------- */
function use001Ask(c){if(!live()||!S.scp001||S.scp001.used)return;clearMode();
 UI.open(`<h2 style="color:#e5ac30;text-shadow:0 0 14px rgba(229,172,48,.6)">FIM DA CONTENÇÃO</h2><div class="sub">// SCP-001 · O PRIMEIRO</div><p style="text-align:center">Libertar o Primeiro encerra este duelo com a sua vitória.</p><p class="dim" style="text-align:center">Só pode ser usado uma vez nesta Operação de Contenção.</p><div class="act"><button class="abtn" id="n001">AINDA NÃO</button><button class="abtn alt" id="y001">LIBERTAR</button></div>`,'u001');
 $('#n001').onclick=()=>UI.close(true);$('#y001').onclick=()=>{UI.close();use001(c.uid)}}
async function use001(uid){if(!live()||S.scp001.used)return;
 // consumo salvo ANTES da animação e do fim do duelo
 try{S001().usedOp=true;persist()}catch(e){}
 await act({type:'USE_001',uid})}
const IMG001=new Image();IMG001.src='@@A:s001_anim.webp@@';
/* Libertação do Primeiro: 13 quadros com crossfade, zoom lento, raios, brasas, clarão total e tela final em texto */
/* libertação do SCP-001: vídeo (24 qps, quadros em dupla, cara de animação desenhada); se o vídeo falhar, usa a animação antiga */
const VIDS001=[['@@A:scp001_liberation.webm@@','video/webm; codecs="vp9, opus"'],['@@A:scp001_liberation.mp4@@','video/mp4; codecs="avc1.64001F, mp4a.40.2"']];const vidUrls={};
function vidUrl(k){if(vidUrls[k])return vidUrls[k];const d=VIDS001[k][0];try{const b=atob(d.split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);vidUrls[k]=URL.createObjectURL(new Blob([u],{type:d.slice(5,d.indexOf(';'))}))}catch(e){vidUrls[k]=null}return vidUrls[k]}
function anim001(){return new Promise(res=>{const probe=document.createElement('video');const order=[0,1].filter(k=>probe.canPlayType(VIDS001[k][1]));
 if(!order.length){anim001old().then(res);return}
 const ov=document.createElement('div');ov.id='a001v';
 ov.innerHTML=`<video playsinline preload="auto"></video><div class="end"><div class="logo"></div><div class="t1"><i></i><b>OPERAÇÃO</b><i></i></div><div class="t2">ENCERRADA</div><div class="sub">O PRIMEIRO FOI LIBERTADO</div></div><div class="skip">toque para pular</div>`;
 $('#sceneDuel').appendChild(ov);const v=ov.querySelector('video');v.volume=Math.max(0,Math.min(1,(SAVE.vol==null?60:SAVE.vol)/100));
 let done=false,fin=false,started=false,tm=null,oi=0;
 function finale(){if(fin)return;fin=true;clearTimeout(tm);ov.classList.add('final');setTimeout(end,2600)}
 function end(){if(done)return;done=true;clearTimeout(tm);ov.classList.add('out');setTimeout(()=>{try{v.pause()}catch(e){}ov.remove();res()},500)}
 function fail(){if(started||done)return;oi++;if(oi<order.length){tryPlay();return}clearTimeout(tm);done=true;ov.remove();anim001old().then(res)}
 function tryPlay(){const url=vidUrl(order[oi]);if(!url){fail();return}v.src=url;v.load();clearTimeout(tm);tm=setTimeout(()=>{if(!started)fail()},4000);
  const p=v.play();if(p&&p.catch)p.catch(()=>{v.muted=true;v.play().catch(()=>fail())})}
 v.addEventListener('playing',()=>{if(!started){started=true;clearTimeout(tm);tm=setTimeout(finale,(v.duration&&isFinite(v.duration)?v.duration*1000:10000)+1500)}});
 v.addEventListener('ended',finale);v.addEventListener('error',fail);
 setTimeout(()=>ov.addEventListener('click',()=>{if(!fin){v.pause();finale()}else end()}),900);
 requestAnimationFrame(()=>ov.classList.add('on'));tryPlay()})}
function anim001old(){return new Promise(res=>{let done=false,raf=0;const tms=[];const at=(ms,f)=>tms.push(setTimeout(()=>{if(!done)f()},ms));
 const ov=document.createElement('div');ov.id='a001';
 ov.innerHTML=`<div class="amb"></div><div class="rays"></div><div class="cam"><div class="fr a"></div><div class="fr b"></div><div class="eye"></div></div>
  <canvas class="emb" width="836" height="470"></canvas><div class="wh"></div>
  <div class="end"><div class="logo"></div><div class="t1"><i></i><b>OPERAÇÃO</b><i></i></div><div class="t2">ENCERRADA</div><div class="sub">O PRIMEIRO FOI LIBERTADO</div></div>
  <div class="skip">clique para pular</div>`;
 $('#sceneDuel').appendChild(ov);
 const end=()=>{if(done)return;done=true;tms.forEach(clearTimeout);cancelAnimationFrame(raf);ov.classList.add('out');setTimeout(()=>{ov.remove();res()},500)};
 tms.push(setTimeout(end,16000)); // nunca trava o duelo
 if(!IMG001.complete||!IMG001.naturalWidth){at(400,()=>{ov.classList.add('final');at(2200,end)});return}
 setTimeout(()=>ov.addEventListener('click',()=>{if(!done){tms.forEach(clearTimeout);ov.classList.add('final');ov.querySelector('.wh').style.opacity=0;setTimeout(end,1600)}}),1200);
 const A=ov.querySelector('.fr.a'),B=ov.querySelector('.fr.b'),wh=ov.querySelector('.wh'),cam=ov.querySelector('.cam');let top=A,nxt=B;
 const show=i=>{nxt.style.backgroundPosition=`-${i*318}px 0`;nxt.style.opacity=1;top.style.opacity=0;[top,nxt]=[nxt,top]};
 A.style.backgroundPosition='0 0';A.style.opacity=1;
 // brasas / faíscas
 const cv=ov.querySelector('.emb'),cx=cv.getContext('2d'),P=[];let mode=0,last=performance.now();
 const spawn=(n,burst)=>{for(let k=0;k<n;k++){const ang=Math.random()*6.283,r=burst?40+Math.random()*120:Math.random()*260;
  P.push({x:418+Math.cos(ang)*r,y:250+Math.sin(ang)*r*.8,vx:(burst?Math.cos(ang)*(60+Math.random()*160):(Math.random()-.5)*18),vy:burst?Math.sin(ang)*(60+Math.random()*160)-40:-(14+Math.random()*30),l:1+Math.random()*1.8,t:0,s:Math.random()<.2?2:1})}};
 (function tick(now){raf=requestAnimationFrame(tick);const dt=Math.min(.05,(now-last)/1000);last=now;
  if(mode===1&&Math.random()<.6)spawn(1);if(mode===2)spawn(3);
  cx.clearRect(0,0,836,470);
  for(let i=P.length-1;i>=0;i--){const p=P[i];p.t+=dt;if(p.t>p.l){P.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(mode===2?-20:28)*dt;
   const a=(1-p.t/p.l);cx.fillStyle=`rgba(255,${190+Math.floor(60*a)},${90+Math.floor(120*a)},${a.toFixed(2)})`;cx.fillRect(Math.round(p.x),Math.round(p.y),p.s,p.s)}})(last);
 const snd=(f,d,t,v,sl)=>tone(f,d,t,v,sl);
 // 01–03 contenção
 snd(48,4,'sawtooth',.05,36);ov.classList.add('s1');
 at(1100,()=>show(1));at(2100,()=>{show(2);ov.classList.add('glow1')});
 // 04–06 ruptura
 at(3000,()=>{show(3);mode=1;cam.classList.add('shake');snd(1400,.08,'square',.05);spawn(25,true)});
 at(3650,()=>{show(4);snd(1100,.1,'square',.05);spawn(30,true)});
 at(4300,()=>{show(5);snd(900,.12,'square',.06);spawn(40,true)});
 // 07–09 libertação
 at(4950,()=>{show(6);cam.classList.remove('shake');cam.classList.add('quake');snd(120,.7,'sawtooth',.1,40);spawn(80,true);wh.style.transition='opacity .12s';wh.style.opacity=.35;setTimeout(()=>{wh.style.transition='opacity .6s';wh.style.opacity=0},120)});
 at(5650,()=>{show(7);cam.classList.remove('quake')});
 at(6350,()=>{show(8);mode=2;ov.classList.add('rays-on')});
 // 10–12 manifestação: coro
 at(6900,()=>{[262,330,392,523].forEach((f,k)=>setTimeout(()=>snd(f,2.4,'sine',.045),k*90));show(9);ov.classList.add('glow2')});
 at(7600,()=>show(10));
 at(8300,()=>{show(11);ov.classList.add('glow3')});
 // 13 clarão, 14 branco total
 at(9000,()=>{show(12);snd(1568,1.4,'sine',.06,784);wh.style.transition='opacity .9s ease-in';wh.style.opacity=.7});
 at(9700,()=>{wh.style.transition='opacity .25s';wh.style.opacity=1;mode=0});
 // 15 tela final em texto (sem quadro)
 at(10600,()=>{ov.classList.add('final');snd(98,2.2,'triangle',.08,65)});
 at(11000,()=>{wh.style.transition='opacity 1.2s ease-out';wh.style.opacity=0});
 at(15000,end)})}
/* ---------- reprodução dos eventos (a lógica já terminou; isto só anima) ---------- */
async function playEvents(evs,T){
 for(const ev of evs){if(T!==G)return;const me=ev.side==='p';
  const setView=()=>{D.view=ev.snap;render()};
  switch(ev.type){
  case 'MATCH_STARTED':setView();break;
  case 'TURN_STARTED':setView();await banner(ev.side==='p'?'SEU TURNO':'TURNO INIMIGO',`PC máx. ${ev.pcMax}`,720);break;
  case 'CARD_DRAWN':if(!me)PES.draw();setView();tone(520,.05,'triangle',.05);await sleep(me?260:140);break;
  case 'DRAW_BLOCKED':setView();pop(me?836:836,me?720:300,'MÃO CHEIA','#ffb14a',50);await sleep(450);break;
  case 'DRAW_EMPTY':setView();pop(CX(),me?700:300,'BARALHO VAZIO','#ffb14a',50);await sleep(500);break;
  case 'OVERTIME':{setView();if(!D.otShown){D.otShown=1;await banner('COLAPSO DA CONTENÇÃO','A partida se arrastou: dano crescente a cada turno',1300)}break}
  case 'BONUS_PC':setView();break;
  case 'FATIGUE':setView();pop(CX(),me?700:300,'FADIGA −'+ev.amount,'#ff5a56',58);await sleep(600);break;
  case 'PC_SPENT':if(me)break;setView();if(me){const b=$('#pcBox');pop(b.offsetLeft+90,b.offsetTop-6,'−'+ev.amount+' PC','#7dd6ff',46)}await sleep(140);break;
  case 'CARD_PLAYED':if(!me&&PES.on()){await PES.playCard(ev.slot);}setView();LAND=0;tone(220,.12,'triangle',.08,330);if(me)PES.react(DEF[ev.def]&&DEF[ev.def].cost>=5?'surpresa':null);await sleep(me?420:260);break;
  case 'RISK_CHANGED':{setView();const r=$(me?'#rrP':'#rrE');r.classList.remove('flash');void r.offsetWidth;r.classList.add('flash');const g=ev.delta>0;
   pop(r.offsetLeft+r.offsetWidth+46,r.offsetTop+18,(g?'+':'')+ev.delta+' RR',g?'#ff7a4a':'#6dff8a',44);if(g)tone(240,.1,'square',.06,160);else tone(700,.1,'sine',.07);await sleep(ev.reason==='breach'?500:420);break}
  case 'PROTOCOL_USED':if(me)PES.react('desconfiada');setView();tone(560,.2,'sine',.08,880);await sleep(260);break;
  case 'COMBAT_STARTED':setView();await sleep(180);break;
  case 'ATTACK':{setView();const el=unitEl(ev.uid);if(el){const a=center(el),side=ev.side,te=ev.target?unitEl(ev.target):null,ty=te?center(te)[1]:((BC.face||{p:282,e:620})[side]),tx2=te?center(te)[0]:a[0],dx=tx2-a[0],dy=ty-a[1],L=Math.hypot(dx,dy)||1;
    el.style.zIndex=30;el.classList.add('atk');
    el.style.transition='transform .11s cubic-bezier(.3,0,.5,1)';el.style.transform=`translate(${-dx/L*10}px,${-dy/L*10}px) scale(1.04)`;await sleep(110);   // preparo
    el.style.transition='transform .12s cubic-bezier(.6,0,.9,.4)';el.style.transform=`translate(${dx*.62}px,${dy*.62}px) scale(1.1)`;await sleep(120);         // investida
    if(te){te.classList.remove('hit');void te.offsetWidth;te.style.setProperty('--kx',(dx/L*12).toFixed(1)+'px');te.style.setProperty('--ky',(dy/L*12).toFixed(1)+'px');te.classList.add('hit')}
    impact(...P2W(a[0]+dx*.8,a[1]+dy*.8));
    el.style.transition='transform .26s cubic-bezier(.2,.8,.3,1)';el.style.transform='';await sleep(200);el.classList.remove('atk');el.style.zIndex='';el.style.transition=''}
   cols.forEach(c=>c.classList.remove('atk'));colHi(-1);break}
  case 'UNIT_DAMAGED':setView();popAt(ev.uid,'−'+ev.amount+(ev.half?' ½':''),ev.half?'#7dd6ff':ev.reason==='plague'||ev.reason==='poison'?'#b6ff5a':ev.reason==='retaliate'?'#ff8a5a':ev.reason==='devastate'?'#ffb14a':ev.reason==='blaze'?'#ffb14a':'#ff5a56');if(ev.amount){sHit();if(ev.reason!=='blaze')shake()}await sleep(ev.reason==='blaze'?240:420);break;
  case 'UNIT_WEAKENED':{setView();const t=[];if(ev.dAtk)t.push(ev.dAtk+' ATQ');if(ev.dMax)t.push(ev.dMax+' VIDA MÁX');popAt(ev.uid,t.join(' · ')||'—',ev.reason==='caustic'?'#d6ff5a':'#ffb14a',42);tone(200,.3,'sawtooth',.06,90);await sleep(560);break}
  case 'STATUS_REMOVED':setView();if(ev.status==='silence')popAt(ev.uid,'HABILIDADES DE VOLTA','#9fdcff',36);await sleep(300);break;
  case 'PLAYER_DAMAGED':{setView();const el=$(me?'#pvP':'#pvE');el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump');pop(el.offsetLeft+el.offsetWidth/2,el.offsetTop-6,'−'+ev.amount+(ev.reason==='breach'?' (ruptura)':ev.reason==='fatigue'?' (fadiga)':ev.reason==='overtime'?' (colapso)':''),'#ff5a56',ev.reason==='attack'?66:50);sHit();shake();await sleep(560);break}
  case 'UNIT_DESTROYED':{PES.react(ev.side==='e'?'irritada':'satisfeita');const el=unitEl(ev.uid);if(el)el.classList.add('die');sHit();await sleep(480);setView();break}
  case 'UNIT_BUFFED':{setView();const t=[];if(ev.dAtk)t.push('+'+ev.dAtk+' ATQ');if(ev.dMax)t.push('+'+ev.dMax+' VIDA MÁX');if(ev.heal)t.push('+'+ev.heal+' VIDA');popAt(ev.uid,t.join(' · '),ev.dAtk?'#ffb14a':'#7dff8a',46);tone(660,.12,'sine',.07);await sleep(620);break}
  case 'UNIT_SENT_TO_POCKET':{const el=unitEl(ev.uid);if(el){el.style.transition='opacity .5s,transform .5s,filter .5s';el.style.filter='hue-rotate(250deg) brightness(1.6)';el.style.opacity='0';el.style.transform='scale(.55) rotate(-12deg)'}pop(...P2W(...center(el)),'BOLSO','#d6a0ff',60,WRAP);tone(300,.5,'sawtooth',.07,60);await sleep(620);setView();break}
  case 'UNIT_RETURNED_FROM_POCKET':setView();popAt(ev.uid,'RETORNO','#d6a0ff',52);tone(500,.3,'sine',.07,900);await sleep(620);break;
  case 'STATUS_APPLIED':setView();if(ev.status==='fury'){popAt(ev.uid,'FÚRIA!','#ff3a36',62);tone(110,.5,'sawtooth',.12,420);shake();await sleep(650)}else if(ev.status==='poison'){popAt(ev.uid,'VENENO '+ev.n,'#9dff4a',44);tone(170,.22,'sawtooth',.06,120);await sleep(360)}else if(ev.status==='weak'){popAt(ev.uid,'−'+ev.n+' ATQ','#ffb14a',46);tone(220,.25,'sawtooth',.06,100);await sleep(480)}else if(ev.status==='plague'){popAt(ev.uid,'PESTE','#b6ff5a',48);tone(180,.25,'sawtooth',.06,120);await sleep(380)}else if(ev.status==='silence'){popAt(ev.uid,ev.round?'ESQUECEU':'ESSÊNCIA EXTRAÍDA','#d6a0ff',44);tone(330,.4,'sine',.07,110);await sleep(560)}else{popAt(ev.uid,'DESCONTROLADO','#ff5a56',44);await sleep(650)}break;
  case 'TOKEN_CREATED':setView();popAt(ev.uid,ev.infected?'INFECTADO':ev.def==='T088'?'REPTILIANO':'FICHA',ev.infected?'#9aff5a':'#c9a8ff',50);tone(820,.12,'sine',.07,1200);await sleep(480);break;
  case 'TOKEN_FAILED':break;
  case 'SCP001_CHECK':break;
  case 'SCP001_MANIFEST':{setView();const f=document.createElement('div');f.className='m001';$('#sceneDuel').appendChild(f);setTimeout(()=>f.remove(),1600);
   tone(660,.5,'sine',.07,990);setTimeout(()=>tone(990,.6,'sine',.06,1320),180);await banner('UMA PRESENÇA SE MANIFESTA','Algo dourado surgiu na sua mão',1400);break}
  case 'SCP001_USED':setView();$('#coach').classList.add('hid');await anim001();break;
  case 'UNIT_PROTECTED':setView();popAt(ev.uid,ev.by==='regen'?'IMORTAL':ev.by==='undying'?'NÃO MORRE':'PROTEGIDO PELA LOJA','#7dd6ff',40);tone(880,.15,'sine',.07,440);await sleep(560);break;
  case 'FURY_END':setView();break;
  case 'ABILITY':setView();popAt(ev.uid,ev.name.toUpperCase()+(ev.draw?' · +1 CARTA':''),'#ffd36a',38);await sleep(/^Ao atacar/.test(ev.name)?320:520);break;
  case 'ABILITY_COPIED':setView();popAt(ev.uid,'COPIOU: '+ev.name,'#7dd6ff',38);tone(440,.18,'triangle',.07,880);await sleep(800);break;
  case 'COPY_ENDED':setView();break;
  case 'BREACH_TRIGGERED':{setView();const s=$('#sceneDuel');s.classList.add('breach');UI.flash();shake();tone(90,.8,'sawtooth',.12,40);
   {const bd=ev.def&&DEF[ev.def];await banner('RUPTURA DE CONTENÇÃO',bd&&bd.breach?bd.breach.name+' — '+bd.name+' fora de controle':'Falha operacional',1500)}s.classList.remove('breach');break}
  case 'BREACH_GENERIC':setView();pop(CX(),me?700:300,'−2 PC','#ff5a56',56);await sleep(500);break;
  case 'TURN_ENDED':setView();break;
  case 'MATCH_FINISHED':PES.react(ev.winner==='e'?'vitoria':'derrota',1);setView();finish(ev.winner==='p');break;
  default:setView()}}
}

/* ---------- fim / início ---------- */
function finish(win){D.busy=true;{const TG=G,by001=S&&S.scp001&&S.scp001.used;setTimeout(async()=>{win?sWin():sDeny();await banner(win?'VITÓRIA':'DERROTA',by001?'O Primeiro decidiu este duelo':win?'':'Seus PV chegaram a zero',1300);if(TG!==G)return;if(!TUTG){const a=await Campaign.show(Campaign.record(CUR_NPC,win),S);if(TG!==G)return;if(a==='again'){newGame();return}}NPC_().room==='map'?Campaign.leave():go('dlg',win?'win':'lose')},by001?150:700);return}}
// ai: 1 = básica, 2 = experimenta cada jogada (aiSmart). bonus: PV a mais do jogador. Vitórias de um jogador forte com o baralho inicial:
// Recreação ~72%, Safe ~62%, Engenharia ~51%, Pesquisa ~52%, Administração ~55%, Euclid ~58%, Keter ~59%; jogador fraco: 53% na Recreação, 18% no Keter
const OPP={rec:{prof:'defensive',bonus:8,ai:1,deck:['127','127','127','074','074','074','007','007','007','043','043','054','008','008','008','049','049','049','3008','138']},
 eu:{prof:'aggressive',bonus:0,ai:2,deck:['127','074','074','074','007','007','049','049','072','072','072','3008','3008','3008','082','082','682','682','096','096']},
 keter:{prof:'aggressive',bonus:0,foe:15,ai:2,deck:['127','127','074','074','074','043','072','072','072','088','3008','3008','060','106','682','682','682','096','096','096']},
 safe:{prof:'defensive',bonus:8,ai:1,deck:['127','127','127','043','043','043','088','088','138','138','138','054','054','054','007','007','074','074','158','119']},adm:{prof:'defensive',bonus:3,ai:2,deck:['158','158','072','072','119','119','106','049','049','3008','3008','054','054','138','138','127','127','007','682','096']},
 pes:{prof:'defensive',bonus:5,ai:2,deck:['127','127','007','007','043','043','049','049','074','074','119','119','054','054','138','138','3008','3008','158','096']},
 eng:{prof:'aggressive',bonus:7,ai:2,deck:['127','127','127','088','088','075','075','082','082','060','008','008','049','049','074','074','072','072','007','106']}};window.OPP_DECKS=OPP;
function setBoard(){BC=BCFG[CUR_NPC]||BCFG.pes;SLOT.e=BC.slots.e;SLOT.p=BC.slots.p;CW.e=BC.cw.e;CW.p=BC.cw.p;setPlane();
 const b=$('#boardImg');if(b.getAttribute('src')!==BC.img)b.src=BC.img;$('#sceneDuel').classList.toggle('b6',BC.cls==='b6');$('#sceneDuel').classList.toggle('b7',BC.fx==='b7');$('#sceneDuel').classList.toggle('b8',BC.fx==='b8');$('#sceneDuel').classList.toggle('b9',BC.fx==='b9');
 const fx=$('#dfx');fx.className=BC.fx||(BC.cls==='b6'?'b6':CUR_NPC==='eng'?'eng':'pes');DFX.place(fx.className);buildSlots();for(const k in RIGS)RIGS[k].show(false);SILR.show(false);b.style.filter=BC.tint||'';Campaign.board();PES=BC.sil?SILR:BC.cls==='b6'&&RIGS[CUR_NPC]||RIG_OFF;PES.show(true);DECKS.on(BC.cls==='b6');layoutP()}
/* fumaça das canecas, poeira na luz da luminária e bolhas nos tubos (telas pequenas; só rodam no duelo) */
const DFX=(function(){const root=$('#dfx');const L=[];let mode='pes',run=false,last=0;
 function cv(x,y,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;c.style.left=x+'px';c.style.top=y+'px';root.appendChild(c);return{c,g:c.getContext('2d'),x,y,w,h,P:[]}}
 const SPOTS={pes:{steam:[[130,182],[82,530]],tubes:[1488,150],dust:[150,90,70,40]},eng:{steam:[[78,322]],tubes:false,dust:[150,90,70,40]},b6:{steam:[[134,302]],tubes:[1466,302],dust:[1060,190,230,30]},b7:{steam:[[150,300]],tubes:false,dust:[1150,200,200,30]},b8:{steam:[[145,306]],tubes:false,dust:[1150,205,150,40]},b9:{steam:[[180,300]],tubes:false,dust:[1200,230,170,40]}};let DC=[70,40];
 const steam=[cv(0,0,90,150),cv(0,0,90,150)],dust=cv(150,90,300,230),tubes=cv(1488,150,120,100),bay=cv(1045,62,320,260);let nextWeld=0;
 function place(m){mode=m;bay.c.style.display=m==='b7'?'':'none';bay.P=[];const S=SPOTS[m]||SPOTS.pes;steam.forEach((s,i)=>{const p=S.steam[i];s.c.style.display=p?'':'none';if(p){s.c.style.left=(p[0]-45)+'px';s.c.style.top=(p[1]-145)+'px';s.on=true}else s.on=false;s.P=[]});tubes.c.style.display=S.tubes?'':'none';if(S.tubes){tubes.c.style.left=S.tubes[0]+'px';tubes.c.style.top=S.tubes[1]+'px'}dust.c.style.left=S.dust[0]+'px';dust.c.style.top=S.dust[1]+'px';DC=[S.dust[2],S.dust[3]]}
 function tick(now){if(scene!=='duel'||document.body.classList.contains('nofx')){run=false;return}requestAnimationFrame(tick);const dt=Math.min(.05,(now-last)/1000||.016);last=now;
  for(const s of steam){if(!s.on)continue;const g=s.g;g.clearRect(0,0,s.w,s.h);if(Math.random()<dt*9)s.P.push({x:45+(Math.random()-.5)*14,y:140,r:3+Math.random()*3,t:0,l:2+Math.random()*1,w:Math.random()*6.28});
   for(let i=s.P.length-1;i>=0;i--){const p=s.P[i];p.t+=dt;if(p.t>p.l){s.P.splice(i,1);continue}const k=p.t/p.l;p.y-=dt*(24-k*10);const x=p.x+Math.sin(p.w+p.t*2.2)*(4+k*9);
    g.globalAlpha=Math.sin(k*Math.PI)*.22;g.fillStyle='#f4ece4';g.beginPath();g.arc(x,p.y,p.r+k*9,0,6.283);g.fill()}}
  {const g=dust.g;g.clearRect(0,0,dust.w,dust.h);if(dust.P.length<26&&Math.random()<dt*6)dust.P.push({x:30+Math.random()*240,y:40+Math.random()*180,vx:(Math.random()-.5)*6,vy:-2-Math.random()*5,t:0,l:4+Math.random()*4});
   for(let i=dust.P.length-1;i>=0;i--){const p=dust.P[i];p.t+=dt;if(p.t>p.l){dust.P.splice(i,1);continue}p.x+=p.vx*dt+Math.sin(p.t*1.3+i)*.08;p.y+=p.vy*dt;
    // só aparece dentro do cone de luz
    const dx=(p.x-DC[0])/230,dy=(p.y-DC[1])/190,inC=Math.max(0,1-Math.hypot(dx,dy));g.globalAlpha=Math.sin(p.t/p.l*Math.PI)*inC*.85;g.fillStyle='#ffe2a8';g.fillRect(Math.round(p.x),Math.round(p.y),2,2)}}
  if(mode==='pes'||mode==='b6'){const g=tubes.g;g.clearRect(0,0,tubes.w,tubes.h);if(Math.random()<dt*7){const xs=[15,42,69,97];tubes.P.push({x:xs[Math.floor(Math.random()*4)]+(Math.random()-.5)*3,y:88,t:0,v:10+Math.random()*10})}
   for(let i=tubes.P.length-1;i>=0;i--){const p=tubes.P[i];p.t+=dt;p.y-=p.v*dt;if(p.y<28){tubes.P.splice(i,1);continue}g.globalAlpha=.75;g.fillStyle='#bfe8ff';g.fillRect(Math.round(p.x),Math.round(p.y),2,2)}}
  // Engenharia: brasas subindo no galpão do robô e faíscas de solda de vez em quando
  if(mode==='b7'){const g=bay.g;g.clearRect(0,0,bay.w,bay.h);
   if(bay.P.length<34&&Math.random()<dt*7)bay.P.push({x:10+Math.random()*300,y:150+Math.random()*100,vx:(Math.random()-.5)*5,vy:-6-Math.random()*8,t:0,l:3+Math.random()*3,e:1});
   if(now>nextWeld){nextWeld=now+2500+Math.random()*4500;const n=8+Math.floor(Math.random()*10);for(let i=0;i<n;i++){const a=-Math.PI*(.1+Math.random()*.8);const v=30+Math.random()*70;bay.P.push({x:240,y:210,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,l:.3+Math.random()*.45,s:1})}bay.P.push({x:240,y:210,t:0,l:.18,f:1})}
   for(let i=bay.P.length-1;i>=0;i--){const p=bay.P[i];p.t+=dt;if(p.t>p.l){bay.P.splice(i,1);continue}const k=p.t/p.l;
    if(p.f){g.globalAlpha=(1-k)*.9;const rg=g.createRadialGradient(p.x,p.y,0,p.x,p.y,22);rg.addColorStop(0,'#fffbe8');rg.addColorStop(.3,'rgba(255,200,110,.7)');rg.addColorStop(1,'rgba(255,150,60,0)');g.fillStyle=rg;g.fillRect(p.x-22,p.y-22,44,44);continue}
    if(p.s){p.vy+=160*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;g.globalAlpha=1-k;g.fillStyle=k<.35?'#fff6d0':'#ffae3a';g.fillRect(Math.round(p.x),Math.round(p.y),2,2);continue}
    p.x+=(p.vx+Math.sin(p.t*1.7+i)*3)*dt;p.y+=p.vy*dt;g.globalAlpha=Math.sin(k*Math.PI)*.8;g.fillStyle=Math.sin(p.t*9+i)>0?'#ffb84a':'#ff8a2a';g.fillRect(Math.round(p.x),Math.round(p.y),2,2)}}}
 function start(){if(run)return;run=true;last=performance.now();requestAnimationFrame(tick)}
 setInterval(()=>{if(scene==='duel')start()},500);place('pes');return{place,start}})();
function newGame(tut){setBoard();TUTG=false;layoutP();if(tut&&CUR_NPC==='pes'){newTutorial();return}T=null;G++;const TG=G,op=OPP[CUR_NPC],prof=op?op.prof:['defensive','aggressive','unstable'][Math.floor(Math.random()*3)];
 const first=Math.random()<.5?'p':'e',z=S001();S=E.create({seed:(Math.random()*4294967296)>>>0,first,scp001Available:z.unlocked&&!z.usedOp,scp001Force:z.test,scry:PERKS().scry?{p:true}:undefined,ai:op&&op.ai?{e:op.ai}:undefined,profiles:{p:'player',e:prof},decks:window.__DECKS||Object.assign({p:playerDeck()},op&&op.deck?{e:op.deck}:{}),hpBonus:op?{p:op.bonus||0,e:op.foe||0}:undefined});D={view:null,busy:true,mode:null,sel:null,tgt:null,pend:null,hint:''};
 $('#dResult').classList.remove('on');preview(null);D.view=E.snap(S);ui0();render();
 const evs=E.start(S);(async()=>{await banner(first==='p'?'VOCÊ COMEÇA':'OPONENTE COMEÇA',`Você começa com ${S.sides.p.hp} PV · `+(first==='p'?'você joga o 1º turno com 1 PC':'quem joga em segundo ganha +2 PV'),1100);if(TG!==G)return;
  await playEvents(evs,TG);if(TG!==G)return;if(!S.winner&&S.active==='e')await runAI(TG);if(TG!==G)return;D.busy=false;D.view=E.snap(S);render();scryAsk()})()}
function ui0(){$('#handL').innerHTML='';$('#fldE').innerHTML='';$('#fldP').innerHTML=''}


/* ---------- TUTORIAL com a pesquisadora ---------- */
const TSTEPS=[
 {x:1,t:'Antes de duelar de verdade, vou te mostrar como a gente faz aqui no Site-19. É rapidinho.'},
 {x:0,hi:'#pvP',t:'Esses são os seus <b>PONTOS DE VIDA</b>. Você começa com 30. Se chegar a zero, perdeu.'},
 {x:5,hi:'#pvE',t:'E esses são os meus. Seu objetivo é <b>zerar os meus PV</b>.'},
 {x:1,hi:'#pcBox',t:'<b>PC</b> são os Pontos de Contenção: a energia para usar SCPs. Começa em 2 e sobe 1 por turno, até 10. Os SCPs Keter mais perigosos custam de 7 a 10.'},
 {x:3,hi:'#handL',t:'Essa é a sua mão. O <b>número azul</b> no canto é o custo em PC. Passe o mouse numa carta para ler o que ela faz.'},
 {x:5,wait:'play',def:'127',slot:1,t:'Vamos lá: clique no <b>SCP-127</b> (custa 2) e depois no <b>espaço destacado</b>.'},
 {x:1,hi:()=>pUnit(1),t:'Carta recém-jogada fica com <b>Zz</b>: ela só ataca a partir do próximo turno.'},
 {x:3,hi:'#pvE',t:'Para <b>atacar</b>, arraste da sua carta até o alvo: qualquer carta minha, ou os meus PV quando a coluna à frente dela estiver vazia.'},
 {x:5,wait:'end',hi:'#btnEnd',t:'Seu PC acabou. Clique em <b>ENCERRAR TURNO</b>. Aí é a minha vez.'},
 {x:6,hi:()=>eUnit(2),t:'Coloquei um SCP-127 na terceira coluna. Na frente dele não tem nada seu... no meu próximo turno ele te acerta.'},
 {x:5,wait:'play',def:'007',slot:2,t:'Agora jogue o <b>SCP-007</b> (custa 3) no espaço destacado.'},
 {x:6,wait:'attack',hi:()=>pUnit(1),t:'Seu <b>SCP-127</b> já pode atacar. <b>Arraste dele até o meu SCP-127</b> (ou clique nele e depois no alvo).'},
 {x:3,hi:'#rrP',t:'Viu o <b>RR</b> subir? É o Risco de Ruptura. SCPs instáveis aumentam o risco quando entram em campo.'},
 {x:6,hi:'#rrP',t:'Se o RR chegar a <b>10</b>, acontece uma <b>RUPTURA</b>: algo foge do controle, você leva dano e o RR volta para 5.'},
 {x:5,wait:'end',hi:'#btnEnd',t:'Cada carta ataca <b>uma vez por turno</b>. Agora <b>encerre o turno</b>.'},
 {x:1,hi:()=>pUnit(2),t:'Esse é o SCP-007. Ele tem <b>Drenar</b>: quando causar dano em combate, recupera vida. Cada classe tem as suas palavras-chave: <b>Safe</b> protege e cura, <b>Euclid</b> enfraquece e envenena, <b>Keter</b> ataca forte.'},
 {x:3,hi:'#btnEmerg',t:'Esse é o <b>Protocolo de Contenção de Emergência</b>: custa 2 PC e baixa o seu RR em 2. Uma vez por turno.'},
 {x:5,wait:'protocol',hi:'#btnEmerg',t:'Use agora para <b>zerar o risco</b>.'},
 {x:6,t:'Por último: SCPs <b>Keter</b>, como o 106, são agressivos e instáveis: aumentam muito o RR. Use com cuidado.'},
 {x:5,t:'Pronto! Agora é pra valer: o duelo continua daqui. <b>Me vence se for capaz.</b>',last:1}];
const pUnit=i=>{const u=S.sides.p.field[i];return u&&unitEl(u.uid)},eUnit=i=>{const u=S.sides.e.field[i];return u&&unitEl(u.uid)};
let typeTm=null;
function tutShow(){if(!T)return;const st=T.step=TSTEPS[T.i];const pt=$('#coachPort');pt.style.backgroundPosition=`-${(st.x%6)*120}px -${Math.floor(st.x/6)*180}px`;
 $('#coachNext').style.display=st.wait?'none':'';$('#coachNext').textContent=st.last?'COMEÇAR ▶':'CONTINUAR ▶';
 const el=$('#coachText');clearInterval(typeTm);const html=st.t,plain=html.replace(/<[^>]+>/g,'');let k=0;el.textContent='';
 typeTm=setInterval(()=>{k+=2;if(k>=plain.length){clearInterval(typeTm);el.innerHTML=html}else{el.textContent=plain.slice(0,k);if(k%4===0)tone(640+Math.random()*200,.025,'square',.025)}},22);
 render()}
function tutTarget(){const st=T&&T.step;if(!st)return null;
 if(st.wait==='play'){if(D.sel)return $('#slotsP').querySelectorAll('.slotHit')[st.slot];const c=S.sides.p.hand.find(x=>x.def===st.def);return c&&document.querySelector(`#handL .dcard[data-uid="${c.uid}"]`)}
 if(!st.hi)return null;return typeof st.hi==='function'?st.hi():$(st.hi)}
function tutRing(){const r=$('#tutRing');const el=T&&!D.busy&&tutTarget();if(!el){r.style.display='none';return}
 const sc=$('#sceneDuel').getBoundingClientRect(),k=sc.width/1672,b=el.getBoundingClientRect(),pad=8;
 r.style.display='block';r.style.left=((b.left-sc.left)/k-pad)+'px';r.style.top=((b.top-sc.top)/k-pad)+'px';r.style.width=(b.width/k+pad*2)+'px';r.style.height=(b.height/k+pad*2)+'px';
 // o quadro da pesquisadora sobe quando o destaque fica no meio da mesa
 const cy=(b.top-sc.top)/k;$('#coach').classList.toggle('top',cy>300&&cy<560&&!(st=>st&&st.wait==='play'&&!D.sel)(T.step))}
function tutNext(){if(!T||T.step.wait)return;sClick();if(T.step.last){tutEnd();return}T.i++;tutShow()}
function tutAfter(a){if(!T||!T.step.wait)return;const st=T.step;
 const ok=(st.wait==='play'&&a.type==='PLAY'&&a.def===st.def)||(st.wait==='end'&&a.type==='END_TURN')||(st.wait==='attack'&&a.type==='ATTACK')||(st.wait==='protocol'&&a.type==='PROTOCOL');
 if(ok){T.i++;tutShow()}}
function tutDeny(){sDeny();pop(CX(),470,'SIGA A PESQUISADORA','#ffd36a',48)}
function tutEnd(){T=null;S.profiles.e='defensive';try{SAVE.tutDone=true;persist()}catch(e){}$('#coach').classList.add('hid');$('#tutRing').style.display='none';clearInterval(typeTm);render()}
function tutOpp(){const e=S.sides.e;if(e.turns===1&&!e.field[2]){const c=e.hand.find(x=>x.def==='127');if(c&&E.canPlay(S,'e',c.uid,2).ok)return{type:'PLAY',side:'e',uid:c.uid,slot:2}}return{type:'END_TURN',side:'e'}}
let TUTG=false;   // partida de tutorial não conta para a campanha
function newTutorial(){setBoard();TUTG=true;G++;const TG=G;
 const R0=E.RULES.FIRST_FIRST_PC;E.RULES.FIRST_FIRST_PC=0;
 S=E.create({seed:20261102,first:'p',profiles:{p:'player',e:'defensive'}});
 const mk=l=>l.map(d=>({uid:++S.uid,def:d}));
 S.sides.p.deck=mk(['127','007','043','049','106','127','007','127','043','049','074','127','007','106','043','049','127','074','049','043']);
 S.sides.e.deck=mk(['127','043','049','007','127','074','049','127','007','043','106','049','127','007','043','074','049','127','106','043']);
 D={view:null,busy:true,mode:null,sel:null,tgt:null,pend:null,hint:''};T={i:0,step:TSTEPS[0]};
 $('#dResult').classList.remove('on');preview(null);D.view=E.snap(S);ui0();render();
 const evs=E.start(S);E.RULES.FIRST_FIRST_PC=R0;
 (async()=>{await banner('TUTORIAL','A pesquisadora vai te guiar',1000);if(TG!==G)return;await playEvents(evs,TG);if(TG!==G)return;D.busy=false;D.view=E.snap(S);tutShow()})()}
$('#coachNext').addEventListener('click',e=>{e.stopPropagation();audio();tutNext()});
$('#coachSkip').addEventListener('click',e=>{e.stopPropagation();audio();if(T){sBack();tutEnd()}});
$('#coach').addEventListener('click',e=>e.stopPropagation());
addEventListener('resize',()=>{if(T)tutRing()});

/* ---------- ligação ---------- */
function buildSlots(){const sp=$('#slotsP');sp.innerHTML='';$('#cols').innerHTML='';cols.length=0;
 for(let i=0;i<NS;i++){const s=document.createElement('div');s.className='slotHit';const[x,y,w,h]=SLOT.p[i];s.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
  s.addEventListener('click',()=>{audio();onSlot(i)});sp.appendChild(s)}
 PLANE.querySelectorAll('.slotFrame').forEach(x=>x.remove());if(BC.frames)for(const sd of['e','p'])SLOT[sd].forEach(([x,y,w,h])=>{const f=document.createElement('div');f.className='slotFrame '+sd;f.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;PLANE.insertBefore(f,PLANE.firstChild)});
 for(let i=0;i<NS;i++){const c=document.createElement('div');c.className='colHi';const a=SLOT.e[i],b=SLOT.p[i],x0=Math.min(a[0],b[0])-8,x1=Math.max(a[0]+a[2],b[0]+b[2])+8;c.style.cssText=`left:${x0}px;top:${a[1]-8}px;width:${x1-x0}px;height:${b[1]+b[3]-a[1]+16}px`;$('#cols').appendChild(c);cols.push(c)}}
buildSlots();
$('#btnEmerg').addEventListener('click',()=>{audio();if(S)emergency()});
$('#btnEmerg').addEventListener('mouseenter',()=>{if(S&&live()){D.hint='Contenção de Emergência (2 PC, 1× por turno): reduz o seu RR em 2';render()}});
$('#btnEmerg').addEventListener('mouseleave',()=>{if(S&&D.mode===null){D.hint='';render()}});
$('#btnEnd').addEventListener('click',()=>{audio();clearForecast();if(S)endTurn()});
function clearForecast(){document.querySelectorAll('.fcast').forEach(x=>x.remove())}
function forecast(){clearForecast();return;const pv=E.previewCombat(S,'p'),agg={};
 for(const a of pv.attacks){if(a.target==null)continue;const k=a.target;agg[k]=agg[k]||{d:0,kill:false,prot:false};agg[k].d+=a.dmg;agg[k].kill=a.kills;agg[k].prot=agg[k].prot||a.prot}
 for(const uid in agg){const g=agg[uid],el=unitEl(+uid);if(!el)continue;const[x,y]=P2W(...center(el)),d=document.createElement('div');d.className='fcast';d.textContent=(g.kill?'☠ ':'')+'−'+g.d+(g.prot?' (fica 1)':'');d.style.left=x+'px';d.style.top=y+'px';WRAP.appendChild(d)}
 for(const a of pv.attacks){if(a.target!=null)continue;const d=document.createElement('div');d.className='fcast face';d.textContent='−'+a.dmg+' PV';{const[fx,fy]=P2W(SLOT.e[a.slot][0]+SLOT.e[a.slot][2]/2,SLOT.e[a.slot][1]+SLOT.e[a.slot][3]/2);d.style.left=fx+'px';d.style.top=fy+'px'}WRAP.appendChild(d)}}
$('#btnEnd').addEventListener('mouseenter',forecast);$('#btnEnd').addEventListener('mouseleave',clearForecast);
$('#sceneDuel').addEventListener('contextmenu',e=>{e.preventDefault();if(S&&(D.mode||D.sel))clearMode()});
function speedToggle(){SPD=SPD===1?2:1;try{localStorage.setItem('scp-duel-speed',SPD)}catch(e){}pop(CX(),470,'VELOCIDADE '+SPD+'×','#ffd36a',52)}
$('#sceneDuel').addEventListener('click',e=>{if(S&&(D.mode||D.sel)&&!e.target.closest('.dcard,.slotHit,.hot'))clearMode()});
function pause(){UI.open(`<h2>PAUSA</h2><div class="sub">// ${NPC_().name}</div><p class="dim" style="text-align:center">ENTER encerra o turno · Q contenção de emergência · F velocidade 1×/2×<br>ESC ou botão direito cancela a seleção</p><div class="act col"><button class="abtn" id="x">CONTINUAR</button><button class="abtn" id="dq">DESISTIR E SAIR</button></div>`,'dpause');
 $('#x').onclick=()=>UI.close(true);$('#dq').onclick=()=>{UI.close();G++;T=null;Campaign.leave()}}
function key(e){if(busy||!S)return;const k=e.key.toLowerCase();
 if($('#dResult').classList.contains('on')){if(k==='enter'||k===' '){e.preventDefault();$('#dExit').click()}return}
 if(k==='f'){speedToggle();return}
 if(e.key==='Escape'){if(AIM){aimEnd();render();return}if(D.mode||D.sel){clearMode();return}pause();return}
 if(k==='enter'||k===' '){e.preventDefault();if(T&&!T.step.wait&&!D.busy){tutNext();return}if(D.mode==='pest'){pestConfirm();return}endTurn();return}
 if(k==='q')emergency()}
return{setPrev(uid,r){PREV.set(String(uid),{rl:r.left,rt:r.top,rw:r.width,at:performance.now()})},enter(pre){newGame(pre==='tutorial')},leave(){G++;T=null;UI.close();preview(null);$('#coach').classList.add('hid');$('#tutRing').style.display='none'},key,_dbg:()=>({S,D,render,anim001,PES})}
})();
