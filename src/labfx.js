/* ====================== LABORATÓRIO VIVO (Setor de Pesquisa) ======================
   A pesquisadora é redesenhada por código a cada quadro, em camadas recortadas da arte (tools/lab_new.py):
   corpo que respira, cabeça que inclina e balança o coque, pálpebras que piscam e mãos desenhadas em pixel art que digitam
   em rajadas, com pausas em que ela olha o monitor. Chegando perto, ela para de digitar e olha para o agente.
   Também ganham vida: a planta (as folhas balançam), a fumaça do café, o eletro do monitor do fundo, vapor da ventilação,
   bolhas nos frascos e a lâmpada da bancada. */
const LabFX=(function(){
const J=@@LABJSON@@,K=J.k,R=J.rects,SK=J.skin,[WX,WY]=J.win,WW=J.win[2]-J.win[0],WH=J.win[3]-J.win[1],NK=J.neck;
const img=new Image();img.src='@@A:lab_res.webp@@';
const $c=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const rc=$c('resC'),g=rc.getContext('2d');rc.width=WW*K;rc.height=WH*K;
const sizeC=(id,w,h)=>{const c=$c(id);c.width=w*K;c.height=h*K;return c.getContext('2d')};
const pg=sizeC('plantC',R.leaf.w/K,R.leaf.h/K),sg=sizeC('steamC',36,50),eg=sizeC('ecgC',78,40),vg=sizeC('ventC',110,70),fg=sizeC('flaskC',60,50);
const scrG=$c('scrGlow');
const S={mode:'type',until:2500,thx:0,thy:0,trot:0,hx:0,hy:0,rot:0,blink:0,blinkAt:1800,hand:[{p:0,next:300},{p:0,next:500}],nod:0,beat:0,last:0,steam:[],vent:[],flask:[],nextVent:3000};
const SKS=`rgb(${SK[0]},${SK[1]},${SK[2]})`,SKD=`rgb(${SK[0]*.8|0},${SK[1]*.74|0},${SK[2]*.72|0})`,OUT='#2a1510';
// pulso do eletro (um batimento a cada 78 px)
const ECG=(()=>{const a=[];for(let x=0;x<78;x++){let y=26;const d=x-20;if(d>=0&&d<6)y-=Math.sin(d/6*Math.PI)*3;else if(d>=8&&d<10)y+=(d-8)*3;else if(d>=10&&d<13)y=32-(d-10)*14;else if(d>=13&&d<16)y=-10+(d-13)*12;else if(d>=26&&d<36)y-=Math.sin((d-26)/10*Math.PI)*4;a.push(y)}return a})();
function hand(cx,cy,p,typing){
 const rows=[[-3,2],[-4,3],[-4,3],[-4,3],[-3,2]],y0=Math.round((cy-1.5+(typing?p*1.4-.5:0))*2)/2,x0=Math.round(cx*2)/2;
 g.save();g.scale(K,K);g.translate(-WX,-WY);
 g.fillStyle=OUT;rows.forEach(([a,b],i)=>g.fillRect(x0+a-1,y0-1+i,b-a+3,1));g.fillRect(x0-3,y0-2,6,1);g.fillRect(x0-3,y0+4,6,1);
 g.fillStyle=SKS;rows.forEach(([a,b],i)=>g.fillRect(x0+a,y0-1+i,b-a+1,1));
 g.fillStyle=SKD;g.fillRect(x0-3,y0+3,6,1);
 if(typing&&p>.4){g.fillStyle=SKD;g.fillRect(x0-1.5,y0,.5,2);g.fillRect(x0+1,y0,.5,2)}
 g.restore()}
function researcher(ms,dt){
 const L=SC.lab._dbg().L,near=Math.hypot(L.x-724,L.y-520)<340;
 // modo: digitando em rajadas, olhando o monitor, ou olhando o agente
 if(near){S.mode='look';S.thx=cl((L.x-724)/110,-1,1)*1.3;S.thy=L.y>560?.6:0;S.trot=S.thx*2.6*Math.PI/180}
 else{if(S.mode==='look'){S.mode='type';S.until=ms+rnd(1500,3000)}
  if(ms>S.until){if(S.mode==='type'){S.mode=Math.random()<.5?'monitor':'down';S.until=ms+rnd(1300,2600)}else{S.mode='type';S.until=ms+rnd(2500,5200)}}
  if(S.mode==='type'){S.thx=0;S.thy=0;S.trot=0}else if(S.mode==='monitor'){S.thx=1.7;S.thy=-.2;S.trot=3.2*Math.PI/180}else{S.thx=-.7;S.thy=.9;S.trot=-1.5*Math.PI/180}}
 const k=1-Math.pow(.001,dt);S.hx+=(S.thx-S.hx)*k*.7;S.hy+=(S.thy-S.hy)*k*.7;S.rot+=(S.trot-S.rot)*k*.7;
 // teclas
 const typing=S.mode==='type';S.beat=Math.max(0,S.beat-dt*4);S.nod=Math.max(0,S.nod-dt*6);
 S.hand.forEach(h=>{h.p=Math.max(0,h.p-dt*7);if(typing&&ms>h.next){h.p=1;h.next=ms+rnd(70,200);S.beat=1;if(Math.random()<.35)S.nod=1}});
 scrG.style.filter=`brightness(${1+S.beat*.7})`;
 // piscar
 if(ms>S.blinkAt){S.blink=ms;S.blinkAt=ms+rnd(2200,5600)+(Math.random()<.15?-1500:0)}
 const u=(ms-S.blink)/160,lid=u>0&&u<1?Math.sin(u*Math.PI):0;
 const br=Math.sin(ms/1000*1.9)*.5+.5;
 g.clearRect(0,0,rc.width,rc.height);g.imageSmoothingEnabled=true;
 const B=R.body,H=R.head;
 g.drawImage(img,B.x,B.y,B.w,B.h,(B.ox-WX)*K,(B.oy-WY-br*.35+S.nod*.25)*K,B.w,B.h);
 g.save();g.translate((NK[0]-WX)*K,(NK[1]-WY)*K);g.translate(S.hx*K,(S.hy-br*.7+S.nod*.5)*K);g.rotate(S.rot);g.translate(-(NK[0]-WX)*K,-(NK[1]-WY)*K);
 const hx0=(H.ox-WX)*K,hy0=(H.oy-WY)*K,split=82,sway=Math.sin(ms/1000*1.3);
 for(let sy=0;sy<split;sy+=2){const v=sy/split;g.drawImage(img,H.x,H.y+sy,H.w,2,hx0+sway*(1-v)*(1-v)*.9*K*.5,hy0+sy,H.w,2)}
 g.drawImage(img,H.x,H.y+split,H.w,H.h-split,hx0,hy0+split,H.w,H.h-split);
 if(lid>.05)for(const[x0,y0,x1,y1]of J.lens){const w=(x1-x0-2)*K,hh=(y1-y0-2)*K*lid;g.fillStyle=SKS;g.fillRect((x0+1-WX)*K,(y0+1-WY)*K,w,hh);
  if(lid>.4){g.fillStyle=OUT;g.fillRect((x0+1-WX)*K,(y0+1-WY)*K+hh-K*.6,w,K*.9)}}
 g.restore();
 J.hand.forEach((h,i)=>hand(h[0]+(typing?(i?-.6:.6)+Math.sin(ms/260+i)*.3:0),h[1],S.hand[i].p,typing))}
function plant(ms){const r=R.leaf,w=r.w,h=r.h;pg.clearRect(0,0,w,h);
 for(let sy=0;sy<h;sy+=2){const v=sy/h,a=Math.pow(1-v,1.5);pg.drawImage(img,r.x,r.y+sy,w,2,(Math.sin(ms/1000*1.25+v*3)*1.1+Math.sin(ms/1000*.55+v*5)*.5)*a*K,sy+Math.sin(ms/1000*1.8+v*4)*.3*a*K,w,2)}}
function steam(dt){const g2=sg;g2.clearRect(0,0,72,100);
 if(Math.random()<dt*7)S.steam.push({x:16+rnd(-2,2),y:44,r:1.2,t:0,l:rnd(2,3.4),w:rnd(0,6)});
 for(let i=S.steam.length-1;i>=0;i--){const p=S.steam[i];p.t+=dt;if(p.t>p.l){S.steam.splice(i,1);continue}const q=p.t/p.l;p.y-=dt*(10+q*6);
  g2.globalAlpha=Math.sin(q*Math.PI)*.3;g2.fillStyle='#fff';g2.beginPath();g2.arc((p.x+Math.sin(p.w+p.t*2.2)*(2+q*4))*K,p.y*K,(p.r+q*3.2)*K,0,6.283);g2.fill()}g2.globalAlpha=1}
function ecg(ms){const x=(ms/1000*34)%78|0;eg.clearRect(0,0,156,80);eg.lineWidth=K*.9;eg.lineJoin='round';
 for(let pass=0;pass<2;pass++){eg.beginPath();for(let i=pass?x-34:x-78;i<=x;i++){const j=(i+156)%78,px=j*K,py=ECG[j]*K;if(i===(pass?x-34:x-78)||j===0)eg.moveTo(px,py);else eg.lineTo(px,py)}
  eg.strokeStyle=pass?'rgba(170,255,200,.95)':'rgba(90,230,150,.35)';eg.stroke()}}
function vent(dt,ms){vg.clearRect(0,0,220,140);
 if(ms>S.nextVent){S.nextVent=ms+rnd(5000,9000);for(let i=0;i<7;i++)S.vent.push({x:rnd(20,90),y:2,vy:rnd(8,15),vx:rnd(-4,4),r:rnd(2,4),t:-i*.12,l:rnd(2.2,3.4)})}
 for(let i=S.vent.length-1;i>=0;i--){const p=S.vent[i];p.t+=dt;if(p.t<0)continue;if(p.t>p.l){S.vent.splice(i,1);continue}const q=p.t/p.l;p.x+=p.vx*dt;p.y+=p.vy*dt*(1-q*.5);
  vg.globalAlpha=Math.sin(q*Math.PI)*.22;vg.fillStyle='#cfe3ee';vg.beginPath();vg.arc(p.x*K,p.y*K,(p.r+q*8)*K,0,6.283);vg.fill()}vg.globalAlpha=1}
function flask(dt){fg.clearRect(0,0,120,100);
 if(Math.random()<dt*5)S.flask.push({x:rnd(10,46),y:44,v:rnd(14,24),t:0,l:rnd(1,1.8),s:Math.random()<.4?2:1});
 for(let i=S.flask.length-1;i>=0;i--){const p=S.flask[i];p.t+=dt;if(p.t>p.l){S.flask.splice(i,1);continue}p.y-=p.v*dt;const q=p.t/p.l;
  fg.globalAlpha=1-q;fg.fillStyle=p.s>1?'#ffe9ff':'#d9a0ff';fg.fillRect(Math.round((p.x+Math.sin(p.t*6+p.x)*1.2)*K/2)*2,Math.round(p.y*K/2)*2,p.s*K,p.s*K)}fg.globalAlpha=1}
let last=0;(function tick(ms){requestAnimationFrame(tick);if(scene!=='lab'||document.body.classList.contains('nofx')||!img.complete||!img.naturalWidth||ms-last<33)return;
 const dt=Math.min(.08,(ms-(last||ms))/1000);last=ms;
 researcher(ms,dt);plant(ms);steam(dt);ecg(ms);vent(dt,ms);flask(dt)})(0);
return{S}})();
