/* ====================== MODO CELULAR (controles na tela) ====================== */
const Mobile=(function(){
const root=document.createElement('div');root.id='mpad';
root.innerHTML=`<div id="mstick"><div id="mknob"></div></div>
 <button class="mbtn" id="mA" data-k="e">E</button><button class="mbtn" id="mB" data-k="Escape">ESC</button><button class="mbtn" id="mI" data-k="i">I</button>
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
function apply(){document.body.classList.toggle('mobile',on());release();fit()}
function sceneTick(){document.body.dataset.scene=scene;requestAnimationFrame(sceneTick)}
function toggle(){SAVE.mobile=!SAVE.mobile;persist();apply();
 if(SAVE.mobile){try{document.documentElement.requestFullscreen().then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})).catch(()=>{})}catch(e){}}}
apply();sceneTick();addEventListener('blur',release);
return{toggle,apply,on}
})();
