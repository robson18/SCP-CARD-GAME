/* ====================== SENSAÇÃO DO DUELO (fluidez, no estilo dos jogos de cartas digitais) ======================
   - mão em leque: as cartas flutuam de leve, a carta sob o mouse sobe e inclina na direção do cursor e as vizinhas abrem espaço;
   - no computador dá para arrastar a carta até a mesa: ela segue o mouse com inércia e inclina conforme a velocidade;
   - soltando num espaço livre, a carta desliza do ponto onde foi solta até o espaço (sem voltar para a mão). */
const Feel=(function(){
 const hand=()=>$('#handL'),mob=()=>window.Mobile&&Mobile.on(),k=()=>$('#stage').getBoundingClientRect().width/(window.PORTRAIT?941:1672);
 // vizinhas abrem espaço e a carta inclina para o cursor
 let hov=null;
 function spread(c){const cs=[...hand().querySelectorAll('.dcard')],i=cs.indexOf(c);cs.forEach((e,j)=>{const d=j-i;e.style.setProperty('--px',(!c||!d?0:Math.sign(d)*Math.max(0,46-Math.abs(d)*10))+'px')})}
 document.addEventListener('mouseover',e=>{if(mob()||drag)return;const c=e.target.closest&&e.target.closest('#handL .dcard');if(c===hov)return;hov=c;spread(c)});
 document.addEventListener('mousemove',e=>{if(!hov||drag||mob())return;if(!hov.isConnected){hov=null;return}const r=hov.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
  hov.style.setProperty('--ty',(Math.max(-.5,Math.min(.5,x))*18).toFixed(1)+'deg');hov.style.setProperty('--tx',(-Math.max(-.5,Math.min(.5,y))*14).toFixed(1)+'deg')});
 // arrastar para jogar (computador; no celular o mobile.js já faz)
 let drag=null;
 document.addEventListener('pointerdown',e=>{if(mob()||scene!=='duel'||e.button!==0)return;const c=e.target.closest&&e.target.closest('#handL .dcard');if(!c||c.classList.contains('nope')||c.classList.contains('gold'))return;
  drag={c,x0:e.clientX,y0:e.clientY,on:false,pid:e.pointerId,tx:e.clientX,ty:e.clientY}},true);
 document.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pid)return;drag.tx=e.clientX;drag.ty=e.clientY;
  if(!drag.on&&Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)>9)start();if(drag&&drag.on){const hit=slotAt(e.clientX,e.clientY);document.querySelectorAll('#slotsP .slotHit').forEach(s=>s.classList.toggle('hov',s===hit))}},true);
 function start(){const d=drag,uid=d.c.dataset.uid,find=()=>hand().querySelector(`.dcard[data-uid="${uid}"]`);if(!d.c.classList.contains('selc'))d.c.click();
  // a mão é redesenhada ao selecionar: pega o elemento novo
  const c=d.c=find();if(!c||!c.classList.contains('selc')){drag=null;return}
  d.on=true;d.uid=uid;const r=c.getBoundingClientRect(),cw=parseFloat(c.style.getPropertyValue('--w'))||140;d.cw=cw;
  const g=c.cloneNode(true);g.className=g.className.replace(/\b(selc|draw|glide|hd)\b/g,'')+' fdrag';g.style.cssText='';g.style.setProperty('--w',cw+'px');g.style.setProperty('--c',c.style.getPropertyValue('--c'));
  document.body.appendChild(g);d.g=g;d.gx=r.left+r.width/2;d.gy=r.top+r.height/2;d.vx=0;d.vy=0;d.rot=0;d.s=1.12;c.classList.add('dragging');c.dataset.noprev='1';hov=null;spread(null);
  requestAnimationFrame(step)}
 function step(){const d=drag;if(!d||!d.on||!d.g)return;const K=k();
  // mola criticamente amortecida: segue o cursor com um pequeno atraso
  const ax=(d.tx-d.gx)*.32,ay=(d.ty-d.gy)*.32;d.vx=d.vx*.55+ax;d.vy=d.vy*.55+ay;d.gx+=d.vx;d.gy+=d.vy;
  d.rot+=((Math.max(-20,Math.min(20,d.vx*1.1)))-d.rot)*.25;const w=d.cw*K;
  d.g.style.transform=`translate(${d.gx-w/2}px,${d.gy-w*.66}px) scale(${K*d.s}) perspective(700px) rotateZ(${d.rot.toFixed(2)}deg) rotateX(${Math.max(-18,Math.min(18,-d.vy*.9)).toFixed(1)}deg)`;
  requestAnimationFrame(step)}
 function slotAt(x,y){let best=null;document.querySelectorAll('#slotsP .slotHit.ok').forEach(s=>{const r=s.getBoundingClientRect();if(x>=r.left-14&&x<=r.right+14&&y>=r.top-40&&y<=r.bottom+40)best=s});return best}
 function end(e){if(!drag||e.pointerId!==drag.pid)return;const d=drag;drag=null;if(!d.on)return;
  document.querySelectorAll('#slotsP .slotHit.hov').forEach(s=>s.classList.remove('hov'));
  const hit=e.type==='pointerup'?slotAt(e.clientX,e.clientY):null,K=k(),w=d.cw*K*d.s;
  if(hit){SC.duel.setPrev(d.uid,{left:d.gx-w/2,top:d.gy-w*.66*1.0,width:w});hit.click();
   // a carta arrastada fica parada até a carta da mesa aparecer (sem piscar entre soltar e pousar)
   const g=d.g,t0=performance.now();(function wait(){if(document.querySelector(`#fldP .dcard[data-uid="${d.uid}"]`)||performance.now()-t0>1500)g.remove();else requestAnimationFrame(wait)})()}
  else{// volta para a mão
   if(!d.c.isConnected)d.c=hand().querySelector(`.dcard[data-uid="${d.uid}"]`)||d.c;const r=d.c.getBoundingClientRect();d.g.style.transition='transform .28s cubic-bezier(.2,.8,.3,1)';d.g.style.transform=`translate(${r.left}px,${r.top}px) scale(${K})`;
   setTimeout(()=>{d.g.remove();d.c.classList.remove('dragging');delete d.c.dataset.noprev},280);if(d.c.isConnected&&d.c.classList.contains('selc'))d.c.click()}
  const stop=ev=>{ev.stopPropagation();ev.preventDefault()};document.addEventListener('click',stop,{capture:true,once:true});setTimeout(()=>document.removeEventListener('click',stop,true),60)}
 document.addEventListener('pointerup',end,true);document.addEventListener('pointercancel',end,true);
 return{spread}})();
/* ====================== ANIMAÇÃO ORGÂNICA DOS RECORTES (Setor Safe e mesa do Safe) ======================
   Em vez de esticar/encolher a imagem inteira (escala do CSS), cada recorte é redesenhado linha a linha num canvas,
   com ondas suaves e subpixel: o 999 ondula como gelatina, os 131 balançam a ponta, as pessoas respiram pelo peito
   (os pés e a mesa ficam parados) e quem digita mexe só os braços. */
const Wob=(function(){const L=[];
 function add(img){const kind=['blob','hop','cat','read','type','breath'].find(k=>img.classList.contains(k))||(img.classList.contains('bType')?'type':'breath'),board=img.classList.contains('x9'),room=img.closest('#gacts')?'log':img.closest('#eacts')?'eng':img.closest('#aacts')?'adm':'safe';
  const go=()=>{const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;c.className='wb'+(board?' x9':'');c.style.cssText=img.style.cssText+';position:absolute;pointer-events:none';
   img.parentNode.insertBefore(c,img);img.style.display='none';const g=c.getContext('2d');g.imageSmoothingEnabled=true;L.push({c,g,img,kind,board,room,ph:Math.random()*6.28,K:c.width/(parseFloat(img.style.width)||c.width)})};
  if(img.complete&&img.naturalWidth)go();else img.addEventListener('load',go,{once:true})}
 document.querySelectorAll('img.sa,#eacts img.ea,#aacts img.ea,#gacts img.ea').forEach(add);
 const bell=(v,m,s)=>Math.exp(-((v-m)*(v-m))/(2*s*s));
 let last=0,avg=16,slow=false;/* aparelho fraco: cai sozinho para 30 fps */(function tick(ms){requestAnimationFrame(tick);if(ms-last<(slow?30:14))return;const gap=ms-last;last=ms;if(gap<200){avg+=(gap-avg)*.04;if(avg>24)slow=true}const onBoard=scene==='duel'&&$('#dfx').classList.contains('b9');if(!onBoard&&scene!=='safe'&&scene!=='eng'&&scene!=='adm'&&scene!=='log')return;
  if(document.body.classList.contains('nofx'))return;const t=ms/1000;
  for(const o of L){if(o.board?!onBoard:scene!==o.room)continue;const{c,g,img,K,ph}=o,w=c.width,h=c.height;g.clearRect(0,0,w,h);
   const br=.5+.5*Math.sin(t*1.7+ph);
   const st=h>150?4:3;for(let y=0;y<h;y+=st){const v=y/h,up=1-v;let dx=0,dy=0;
    if(o.kind==='blob'){dx=Math.sin(t*2.3+v*6+ph)*2.2*K*Math.sin(Math.PI*v);dy=-(.5+.5*Math.sin(t*1.5+ph))*2.4*K*up}
    else if(o.kind==='hop'){const j=Math.abs(Math.sin(t*2.2+ph));dx=Math.sin(t*3.1+ph)*1.8*K*up*up;dy=-j*2.6*K*up}
    else if(o.kind==='cat'){dy=-br*1.5*K*bell(v,.55,.2)}
    else{dy=-br*1.3*K*Math.pow(up,.8);if(o.kind==='type')dx=Math.sin(t*13+ph)*.6*K*bell(v,.62,.1);if(o.kind==='read')dx=Math.sin(t*.7+ph)*.8*K*bell(v,.15,.12)}
    const sh=Math.min(st,h-y);g.drawImage(img,0,y,w,sh,dx,y+dy,w,sh+.8)}}})(0);
 return{n:()=>L.length}})();
/* o palco nunca rola: foco ou clique em algo na borda deslocava a cena inteira */
document.addEventListener('scroll',e=>{const t=e.target===document?document.scrollingElement:e.target;if(t&&(t===document.scrollingElement||t===document.body||t.id==='stage'||t.id==='dWrap'||(t.classList&&t.classList.contains('scene')))){if(t.scrollLeft)t.scrollLeft=0;if(t.scrollTop)t.scrollTop=0}},true);
