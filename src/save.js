/* ====================== SISTEMA DE SAVE ======================
   3 espaços de jogo. O estado em uso continua em SAVE / 'scp-card-save'; cada espaço guarda uma cópia
   em 'scp-card-slot-N'. Salva sozinho (a cada mudança e a cada 20 s), guarda onde o agente estava e o tempo de jogo.
   Configurações (volume, CRT, efeitos, modo celular) valem para todos os espaços. */
const SaveSys=(function(){
const NS=3,VER=2,KEY=i=>'scp-card-slot-'+i,GLOBAL=['vol','crt','fx','mobile'],ROOMS={map:'Mapa do Site-19',lab:'Laboratório de Pesquisa',eng:'Engenharia',log:'Logística',adm:'Administração',safe:'Setor Safe'};
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let active=+ls.get('scp-card-active')||0,dirty=false,lastInd=0;
function read(i){try{const s=JSON.parse(ls.get(KEY(i))||'null');return s&&typeof s==='object'?migrate(s):null}catch(e){return null}}
function migrate(s){s.stats=Object.assign({runs:0,wins:0,losses:0,best:0,cards:0,rp:0},s.stats||{});s.progress=Object.assign({done:[]},s.progress||{});
 s.playTime=s.playTime||0;s.ver=VER;return s}
function blank(){const keep={};GLOBAL.forEach(k=>{if(k in SAVE)keep[k]=SAVE[k]});
 Object.keys(SAVE).forEach(k=>delete SAVE[k]);Object.assign(SAVE,{vol:60,crt:true,fx:true},keep,{stats:{runs:0,wins:0,losses:0,best:0,cards:0,rp:0},progress:{done:[]},playTime:0,ver:VER})}
function applyData(d){const keep={};GLOBAL.forEach(k=>{if(k in SAVE)keep[k]=SAVE[k]});Object.keys(SAVE).forEach(k=>delete SAVE[k]);Object.assign(SAVE,migrate(JSON.parse(JSON.stringify(d))),keep)}
function setActive(i){active=i;ls.set('scp-card-active',String(i))}
// grava o estado atual no espaço ativo
function write(show){if(!active)return false;SAVE.savedAt=Date.now();SAVE.ver=VER;const ok=ls.set(KEY(active),JSON.stringify(SAVE));dirty=false;
 if(ok&&(show||Date.now()-lastInd>6000)&&scene!=='menu'){lastInd=Date.now();indicator(show?'JOGO SALVO':'SALVANDO...')}return ok}
function indicator(t){const el=$('#saveInd');el.querySelector('b').textContent=t;el.classList.remove('on');void el.offsetWidth;el.classList.add('on')}
// primeira vez nesta versão: o progresso que já existia vira o espaço 1
(function first(){let any=false;for(let i=1;i<=NS;i++)if(ls.get(KEY(i)))any=true;if(any)return;
 const had=SAVE.progress.done.length||SAVE.coll||SAVE.tutDone||SAVE.met||SAVE.perks;if(had){setActive(1);write()}})();
// tempo de jogo + lugar onde o agente está
setInterval(()=>{if(document.hidden||!active||scene==='menu')return;SAVE.playTime=(SAVE.playTime||0)+1;if(ROOMS[scene]&&SAVE.loc!==scene){SAVE.loc=scene;dirty=true}
 if(SAVE.playTime%20===0||dirty)write()},1000);
function fmtTime(s){s=s|0;const h=Math.floor(s/3600),m=Math.floor(s/60)%60;return h?`${h}h${String(m).padStart(2,'0')}`:`${m} min`}
function fmtDate(t){if(!t)return'—';const d=new Date(t);return d.toLocaleDateString('pt-BR')+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}
function info(s){const owned=s.coll&&s.coll.owned?Object.keys(s.coll.owned).filter(k=>s.coll.owned[k]>0).length:9;
 return{done:s.progress.done.length,cards:owned,packs:(s.coll&&s.coll.packs)||0,time:fmtTime(s.playTime),at:fmtDate(s.savedAt),loc:ROOMS[s.loc]||'Mapa do Site-19',perk:!!(s.perks&&s.perks.scry),s001:!!(s.scp001&&s.scp001.unlocked)}}
/* ---------- tela de escolha do espaço ---------- */
let confirmDel=0;
function open(){confirmDel=0;render()}
function render(){let h='';
 for(let i=1;i<=NS;i++){const s=read(i);
  if(!s){h+=`<div class="sv empty"><div class="sn">ESPAÇO ${i}</div><div class="sd"><b>VAZIO</b><span>Comece uma nova operação aqui.</span></div><div class="sb"><button class="abtn alt" data-a="new" data-i="${i}">NOVO JOGO</button><button class="abtn" data-a="imp" data-i="${i}">IMPORTAR</button></div></div>`;continue}
  const m=info(s);
  h+=`<div class="sv${i===active?' cur':''}"><div class="sn">ESPAÇO ${i}${i===active?' <i>ÚLTIMO JOGADO</i>':''}</div>
   <div class="sd"><b>Operação ${m.done} / 6 · ${m.loc}</b><span>${m.cards} tipos de carta · ${m.packs} pacotes · ${m.time} de jogo${m.perk?' · Autorização de Arquivo':''}${m.s001?' · SCP-001':''}</span><small>Salvo em ${m.at}</small></div>
   <div class="sb"><button class="abtn alt" data-a="go" data-i="${i}">CONTINUAR</button>${m.done>=6?`<button class="abtn" data-a="op" data-i="${i}">NOVA OPERAÇÃO</button>`:''}<button class="abtn" data-a="exp" data-i="${i}">EXPORTAR</button><button class="abtn del" data-a="del" data-i="${i}">${confirmDel===i?'CONFIRMAR?':'APAGAR'}</button></div></div>`}
 UI.open(`<h2>ESCOLHA O SAVE</h2><div class="sub">// O JOGO SALVA SOZINHO A CADA MUDANÇA</div><div class="svl">${h}</div><p class="dim" style="text-align:center;margin:6px 0 0">Exporte o save para guardar um backup ou levar para outro computador.</p><div class="act"><button class="abtn" id="x">VOLTAR</button></div>`,'saves');
 $('#x').onclick=()=>UI.close(true);
 document.querySelectorAll('#win .sv [data-a]').forEach(b=>b.onclick=()=>{audio();act(b.dataset.a,+b.dataset.i)})}
function act(a,i){
 if(a==='new'){sClick();blank();setActive(i);persist();UI.close();window.__newRun&&window.__newRun();return}
 if(a==='go'){const s=read(i);if(!s)return;sClick();applyData(s);setActive(i);persist();UI.close();window.__startRun&&window.__startRun();return}
 if(a==='op'){const s=read(i);if(!s)return;sClick();applyData(s);setActive(i);persist();UI.close();window.__newRun&&window.__newRun();return}
 if(a==='del'){if(confirmDel!==i){confirmDel=i;sDeny();render();return}ls.del(KEY(i));if(active===i)setActive(0);confirmDel=0;sBack();render();return}
 if(a==='exp'){const s=read(i);if(!s)return;const blob=new Blob([JSON.stringify({jogo:'SCP Card Game',versao:typeof GAME_VERSION!=='undefined'?GAME_VERSION:'',save:s},null,1)],{type:'application/json'});
  const u=URL.createObjectURL(blob),el=document.createElement('a');el.href=u;el.download=`scp-card-game-save-${i}-${new Date().toISOString().slice(0,10)}.json`;document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);sClick();return}
 if(a==='imp'){const inp=document.createElement('input');inp.type='file';inp.accept='.json,application/json';inp.onchange=()=>{const f=inp.files&&inp.files[0];if(!f)return;const r=new FileReader();
  r.onload=()=>{try{const j=JSON.parse(r.result);const s=j&&j.save?j.save:j;if(!s||!s.progress||!Array.isArray(s.progress.done))throw 0;ls.set(KEY(i),JSON.stringify(migrate(s)));sWin();render()}catch(e){sDeny();UI.open(`<h2>ARQUIVO INVÁLIDO</h2><div class="sub">// NÃO É UM SAVE DO SCP CARD GAME</div><div class="act"><button class="abtn" id="x">VOLTAR</button></div>`,'saves');$('#x').onclick=()=>render()}};r.readAsText(f)};inp.click()}}
addEventListener('beforeunload',()=>{if(active)write()});
return{open,write,read,active:()=>active,_dbg:()=>({active,KEY})}})();
