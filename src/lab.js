/* ====================== LABORATÓRIO (movimento livre) ====================== */
SC.lab=(function(){
const W=1448,H=1086,S=1672/W,VH=941,CAMMAX=H*S-VH,FW=735/8,FH=984/8,HW=20;
const BL=[[545,395,900,626],[572,560,662,662],[92,488,442,760],[1040,575,1345,760],[1165,495,1352,580],[1092,390,1232,494],[1312,395,1402,548],[50,395,132,425],[100,792,382,915],[1012,798,1342,915]];
const NPC={x:725,y:648,rx:230,ry:115};
const L={x:727,y:1030,face:'up',moving:false,anim:null,animT:0,shift:false};
const K={up:0,down:0,left:0,right:0};
const KM={ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down',ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right'};
const ROW={right:0,left:1,down:2,up:3};
let camY=0,last=performance.now(),lastFr=-1,near=false,leaving=false;
const inside=(x,y)=>(x>=100&&x<=1348&&y>=408&&y<=896)||(x>=692&&x<=762&&y>896&&y<=1080);
const free=(x,y)=>{if(!inside(x,y))return false;for(const b of BL)if(x+HW>b[0]&&x-HW<b[2]&&y>b[1]&&y<b[3])return false;return true};
function step(dt){
 if(L.anim){L.moving=false;return}
 const ix=K.right-K.left,iy=K.down-K.up;
 if(!ix&&!iy){L.moving=false;return}
 const m=Math.hypot(ix,iy),sp=(L.shift?400:250)*dt,dx=ix/m*sp,dy=iy/m*sp,ox=L.x,oy=L.y;
 if(free(L.x+dx,L.y))L.x+=dx;
 if(free(L.x,L.y+dy))L.y+=dy;
 L.moving=Math.abs(L.x-ox)+Math.abs(L.y-oy)>.05;
 if(ix||iy)L.face=Math.abs(ix)>=Math.abs(iy)&&ix?(ix>0?'right':'left'):(iy>0?'down':'up');
 if(L.y>1068&&!leaving)exit()}
function draw(t){
 let row,n,fps,flip=false,off=0;
 if(L.anim==='interact'){row=5;n=4;fps=8;flip=L.face==='left'}
 else if(L.moving){if(L.shift&&(L.face==='left'||L.face==='right')){row=6;n=8;fps=14;flip=L.face==='left'}else{row=ROW[L.face];n=7;fps=L.shift?13:9}}
 else if(L.face==='down'){row=4;n=4;fps=3}
 else{row=4;n=1;fps=1;off={right:4,left:5,up:6}[L.face]}
 const fr=L.anim?Math.min(n-1,Math.floor(L.animT*fps)):Math.floor(t/1000*fps)%n;
 if(L.moving&&fr!==lastFr&&(fr%4===0||(row===6&&fr%3===0)))sStep();lastFr=fr;
 const el=$('#lpl');el.style.backgroundPosition=`-${(fr+off)*FW}px -${row*FH}px`;
 el.style.transform=`translate(${L.x-46}px,${L.y-120}px)${flip?' scaleX(-1)':''}`;
 $('#lshadow').style.transform=`translate(${L.x-23}px,${L.y-8}px)`}
function cam(snap){const want=Math.max(0,Math.min(CAMMAX,L.y*S-VH*.58));camY=snap?want:camY+(want-camY)*.14;$('#labWorld').style.transform=`translate(0px,${-camY.toFixed(1)}px) scale(${S})`}
function loop(t){const dt=Math.min(.05,(t-last)/1000);last=t;
 if(scene==='lab'){
  if(L.anim)L.animT+=dt;
  step(dt);
  near=!L.anim&&!leaving&&(((L.x-NPC.x)/NPC.rx)**2+((L.y-NPC.y)/NPC.ry)**2<1);
  const pr=$('#labPrompt');
  if(near){pr.innerHTML='<b>E</b> Falar com a Pesquisadora';pr.style.display='block';pr.style.left=L.x+'px';pr.style.top=(L.y+52)+'px'}else pr.style.display='none';
  draw(t);cam(false)}
 requestAnimationFrame(loop)}
function interact(){if(!near||L.anim||UI.cur)return;K.up=K.down=K.left=K.right=0;L.shift=false;L.face=L.y>NPC.y-30?'up':'down';L.anim='interact';L.animT=0;sClick();
 setTimeout(()=>{L.anim=null;go('dlg')},520)}
function exit(){if(leaving)return;leaving=true;K.up=K.down=K.left=K.right=0;go('map','fromLab')}
function key(e){
 if(busy)return;
 if(e.key==='Shift'){L.shift=true;return}
 if(KM[e.key]){e.preventDefault();K[KM[e.key]]=1;$('#labHelp').style.opacity=0;return}
 const k=e.key.toLowerCase();
 if(k==='e'||k==='enter'||k===' '){e.preventDefault();interact();return}
 if(e.key==='Escape')exit()}
function keyup(e){if(e.key==='Shift')L.shift=false;if(KM[e.key])K[KM[e.key]]=0}
function blur(){K.up=K.down=K.left=K.right=0;L.shift=false}
function enter(pre){leaving=false;blur();L.anim=null;L.moving=false;
 if(pre!=='back'){L.x=727;L.y=1032;L.face='up'}
 const h=$('#labHelp');h.style.opacity=1;clearTimeout(enter.t);enter.t=setTimeout(()=>{h.style.opacity=0},8000);cam(true);draw(performance.now())}
function npcFx(){const img=$('#labImg');if(!img.complete||!img.naturalWidth){img.addEventListener('load',npcFx,{once:true});return}
 for(const[id,x,y]of[['handA',699,489],['handB',739,489]]){const c=$('#'+id).getContext('2d');c.drawImage(img,x,y,14,14,0,0,14,14)}}
npcFx();
// clique no balão "..." abre a conversa direto
$('#bubHit').addEventListener('click',e=>{e.stopPropagation();audio();if(scene!=='lab'||busy||L.anim||UI.cur||leaving)return;
 K.up=K.down=K.left=K.right=0;L.shift=false;L.face=L.y>NPC.y-30?'up':'down';L.anim='interact';L.animT=0;sClick();setTimeout(()=>{L.anim=null;go('dlg')},420)});
// poeira flutuando na luz (pixels a 1/4 da resolução)
(function(){const c=$('#ldust'),x=c.getContext('2d'),P=[];for(let i=0;i<46;i++)P.push({x:Math.random()*362,y:20+Math.random()*240,v:.6+Math.random()*1.4,p:Math.random()*6.28,a:.25+Math.random()*.5});
 let last=0;(function tick(ms){requestAnimationFrame(tick);if(scene!=='lab'||ms-last<50)return;const dt=(ms-last)/1000;last=ms;x.clearRect(0,0,362,272);
  for(const d of P){d.y-=d.v*dt*2;d.x+=Math.sin(ms/1300+d.p)*.08;if(d.y<16){d.y=262;d.x=Math.random()*362}
   const tw=.5+.5*Math.sin(ms/700+d.p);x.fillStyle=`rgba(255,235,200,${(d.a*tw).toFixed(2)})`;x.fillRect(Math.round(d.x),Math.round(d.y),1,1)}})(0)})();
requestAnimationFrame(loop);
return{enter,leave(){blur()},key,keyup,blur,_dbg:()=>({L,ok:free(L.x,L.y),free})}
})();
