/* ====================== MODO CELULAR (controles na tela) ====================== */
const Mobile=(function(){
const root=document.createElement('div');root.id='mpad';
root.innerHTML=`<div id="mstick"><div id="mknob"></div></div>
 <button class="mbtn" id="mA" data-k="e"><b>✋</b><span>AÇÃO</span></button><button class="mbtn" id="mB" data-k="Escape"><b>☰</b><span>MENU</span></button><button class="mbtn" id="mI" data-k="i"><b>▤</b><span>ITENS</span></button>
 <div id="mrot"><b>↻</b><span>Gire o celular para a horizontal</span></div>`;
document.body.appendChild(root);
const send=(type,key)=>dispatchEvent(new KeyboardEvent(type,{key,bubbles:true}));
const held={ArrowUp:0,ArrowDown:0,ArrowLeft:0,ArrowRight:0,Shift:0};
function setKey(k,on){if(held[k]===on)return;held[k]=on;send(on?'keydown':'keyup',k)}
function release(){for(const k in held)setKey(k,0);$('#mknob').style.transform=''}
// joystick: direção pelo ângulo; empurrar até a borda = correr
const st=$('#mstick');let pid=null;
function move(e){const r=st.getBoundingClientRect(),R=r.width/2;let dx=e.clientX-(r.left+R),dy=e.clientY-(r.top+R);const m=Math.hypot(dx,dy),c=Math.min(1,m/R);
 if(m>R){dx*=R/m;dy*=R/m}$('#mknob').style.transform=`translate(${dx*.6}px,${dy*.6}px)`;
 const nx=m?dx/m:0,ny=m?dy/m:0,on=c>.28;
 setKey('ArrowLeft',on&&nx<-.38);setKey('ArrowRight',on&&nx>.38);setKey('ArrowUp',on&&ny<-.38);setKey('ArrowDown',on&&ny>.38);setKey('Shift',c>.92)}
st.addEventListener('pointerdown',e=>{e.preventDefault();audio();pid=e.pointerId;st.setPointerCapture(pid);move(e)});
st.addEventListener('pointermove',e=>{if(e.pointerId===pid)move(e)});
['pointerup','pointercancel','lostpointercapture'].forEach(t=>st.addEventListener(t,e=>{if(e.pointerId===pid){pid=null;release()}}));
root.querySelectorAll('.mbtn').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();audio();b.classList.add('on');send('keydown',b.dataset.k);setTimeout(()=>{send('keyup',b.dataset.k);b.classList.remove('on')},90)}));
// segurar uma carta = ver a carta ampliada (não existe "passar o mouse" no celular)
let lp=null,lpEl=null,lpDone=false;
document.addEventListener('pointerdown',e=>{if(!on())return;const c=e.target.closest&&e.target.closest('#sceneDuel .dcard');if(!c)return;lpDone=false;clearTimeout(lp);
 lp=setTimeout(()=>{lpDone=true;lpEl=c;c.dispatchEvent(new MouseEvent('mouseenter'))},380)},true);
const endLp=()=>{clearTimeout(lp);if(lpEl){lpEl.dispatchEvent(new MouseEvent('mouseleave'));lpEl=null}};
document.addEventListener('pointerup',endLp,true);document.addEventListener('pointercancel',endLp,true);
document.addEventListener('click',e=>{if(lpDone){lpDone=false;e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('contextmenu',e=>{if(on())e.preventDefault()},true);
const on=()=>!!SAVE.mobile;
// aplicativo Android (APK): sempre no modo celular. No navegador de celular, liga sozinho na primeira vez.
const APP=!!(window.Capacitor||/SCPCardGameApp/.test(navigator.userAgent));
if(APP)SAVE.mobile=true;else if(SAVE.mobile==null&&matchMedia('(pointer:coarse)').matches){SAVE.mobile=true;persist()}
if(APP)document.body.classList.add('app');
/* vibração curta nos impactos (como nos jogos de celular) */
function buzz(ms){if(on()&&navigator.vibrate)try{navigator.vibrate(ms)}catch(e){}}
/* botão AÇÃO acende quando há algo para interagir por perto */
setInterval(()=>{if(!on())return;const near=['#prompt','#labPrompt','#engPrompt','#logPrompt','#admPrompt','#safePrompt'].some(q=>{const e=$(q);return e&&e.offsetParent!==null&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).opacity>.3});$('#mA').classList.toggle('ready',near)},150);
/* DUELO: arrastar a carta da mão até a mesa (soltar num espaço livre joga a carta); tocar = ver a carta */
let drag=null;
document.addEventListener('pointerdown',e=>{if(!on()||scene!=='duel')return;const c=e.target.closest&&e.target.closest('#handL .dcard');if(!c||c.classList.contains('nope'))return;
 drag={c,x0:e.clientX,y0:e.clientY,on:false,ghost:null,pid:e.pointerId}},true);
document.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pid)return;const d=Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0);
 if(!drag.on&&d>14){drag.on=true;clearTimeout(lp);if(lpEl){lpEl.dispatchEvent(new MouseEvent('mouseleave'));lpEl=null}
  if(!drag.c.classList.contains('selc'))drag.c.click();   // seleciona a carta (mostra os espaços livres)
  const g=drag.c.cloneNode(true);g.classList.add('mdrag');g.classList.remove('selc','draw','glide');document.body.appendChild(g);drag.ghost=g;drag.c.style.opacity='.25';buzz(8)}
 if(drag.on){const k=$('#stage').getBoundingClientRect().width/(window.PORTRAIT?941:1672),cw=parseFloat(drag.c.style.getPropertyValue('--w'))||150,w=cw*k;drag.ghost.style.setProperty('--w',cw+'px');drag.ghost.style.transform=`translate(${e.clientX-w/2}px,${e.clientY-w*1.1}px) scale(${k*1.05}) rotate(${Math.max(-8,Math.min(8,(e.clientX-drag.x0)/40))}deg)`;
  const hit=slotAt(e.clientX,e.clientY);document.querySelectorAll('#slotsP .slotHit').forEach(s=>s.classList.toggle('hov',s===hit))}},true);
function slotAt(x,y){let best=null;document.querySelectorAll('#slotsP .slotHit.ok').forEach(s=>{const r=s.getBoundingClientRect();if(x>=r.left-10&&x<=r.right+10&&y>=r.top-30&&y<=r.bottom+30)best=s});return best}
function endDrag(e){if(!drag||e.pointerId!==drag.pid)return;const d=drag;drag=null;if(!d.on)return;
 d.c.style.opacity='';if(d.ghost)d.ghost.remove();document.querySelectorAll('#slotsP .slotHit.hov').forEach(s=>s.classList.remove('hov'));
 const hit=e.type==='pointerup'?slotAt(e.clientX,e.clientY):null;if(hit){hit.click();buzz(15)}else if(d.c.isConnected&&d.c.classList.contains('selc'))d.c.click();
 const stop=ev=>{ev.stopPropagation();ev.preventDefault()};document.addEventListener('click',stop,{capture:true,once:true});setTimeout(()=>document.removeEventListener('click',stop,true),60)}
document.addEventListener('pointerup',endDrag,true);document.addEventListener('pointercancel',endDrag,true);
function apply(){document.body.classList.toggle('mobile',on());release();fit()}
function sceneTick(){document.body.dataset.scene=scene;requestAnimationFrame(sceneTick)}
function toggle(){SAVE.mobile=!SAVE.mobile;persist();apply();
 if(SAVE.mobile){try{document.documentElement.requestFullscreen().then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})).catch(()=>{})}catch(e){}}}
apply();sceneTick();addEventListener('blur',release);
const mb=document.createElement('div');mb.id='mobBtn';$('#sceneMenu').appendChild(mb);
function mbTxt(){mb.innerHTML=`<b>VERSÃO MOBILE</b><span>${on()?'LIGADA':'DESLIGADA'}</span>`;mb.classList.toggle('on',on())}
mb.addEventListener('click',e=>{e.stopPropagation();if(UI.cur||(window.OV&&OV.cur))return;audio();sClick();toggle();mbTxt()});mbTxt();if(APP)mb.style.display='none';
return{toggle,apply,on,buzz,APP}
})();
