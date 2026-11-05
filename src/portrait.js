/* ====================== CELULAR EM PÉ (modo retrato) ======================
   O palco passa a ter 941×1672. Cada cena tem a parte "mundo" (arte de fundo) dentro de um .pw que é ampliado
   e segue o agente; os controles e caixas de texto ficam fixos na tela, arrumados pelo CSS body.portrait. */
const Portrait=(function(){
const PW=941;
// junta os filhos de uma cena (menos os que são da interface) num contêiner .pw
function wrap(sceneSel,keep){const sc=$(sceneSel);if(!sc)return null;const w=document.createElement('div');w.className='pw';
 [...sc.children].forEach(ch=>{if(!keep.some(k=>ch.matches(k)))w.appendChild(ch)});sc.insertBefore(w,sc.firstChild);return w}
const W={
 menu:{el:wrap('#sceneMenu',[]),Z:1.43,cx:422},
 map:{el:wrap('#sceneMap',['#mini','#duelhud','#help','#toast']),Z:'fill',follow:()=>window.MAP_P?MAP_P.x:836},
 dlg:{el:wrap('#sceneDlg',['#dlgBox','#dlgBack']),Z:'fill',cx:836},
 intro:{el:wrap('#sceneIntro',['#inBox','#inSkip']),Z:'fill',cx:900}};
const cam={};
function apply(snap){const P=!!window.PORTRAIT;
 for(const k in W){const s=W[k];if(!s.el)continue;
  if(!P){if(s.el.style.transform){s.el.style.transform=''}continue}
  if(scene!==k&&!snap)continue;
  const PH=window.PH||1672,Z=s.Z==='fill'?PH/941:s.Z,vis=PW/Z;let x=s.follow?s.follow():s.cx;let cx=Math.max(0,Math.min(1672-vis,x-vis/2));
  if(!snap&&cam[k]!=null)cx=cam[k]+(cx-cam[k])*.14;cam[k]=cx;
  const oy=Math.max(0,(PH-941*Z)/2);s.el.style.transform=`translate(${(-cx*Z).toFixed(1)}px,${oy}px) scale(${Z})`;if(k==='map')window.MAP_VIEW={x:cx,w:vis}}}
(function loop(){apply(false);requestAnimationFrame(loop)})();
addEventListener('layout',()=>apply(true));
return{apply,PW}})();
