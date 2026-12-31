/* ====================== CAMPANHA: progresso, créditos e recompensas ======================
   Vencer um duelo de verdade marca o setor como concluído, dá créditos e deixa escolher 2 cartas do baralho do oponente.
   Créditos compram pacotes na máquina da Logística (PACK_PRICE em cards_ui.js). */
const Campaign=window.Campaign=(function(){
const{DUELS,isDone,nextDuel,openWin,closeWin,back}=window.MAPX;
const PAY={first:120,win:40,lose:15},NODE={rec:'fromRec',eu:'fromEu',keter:'fromKeter'};
const cred=()=>{if(typeof SAVE.cred!=='number')SAVE.cred=100;return SAVE.cred};
function pay(n){SAVE.cred=Math.max(0,cred()+n);return SAVE.cred}
const duelOf=npc=>DUELS.find(d=>d.npc===npc);
const TIPS=['Encerrar o turno com colunas vazias deixa o oponente bater direto nos seus PV.','Cartas que entram agora só atacam no próximo turno: ocupe a mesa cedo.','Concentre os ataques para destruir uma carta por vez, em vez de ferir várias.','Se o seu RR chegar a 10 acontece uma ruptura. A Contenção de Emergência reduz 2.','Troque cartas caras por baratas no baralho se a sua mão trava no começo.'];
/* 4 cartas do baralho do oponente, dando preferência às que você tem menos */
function offer(npc){const C=COLL(),pool=[...new Set(OPP_DECKS[npc].deck)].filter(k=>CD[k]&&CE.COLLECTIBLE.includes(k));
 return pool.map(k=>({k,v:Math.min(3,C.owned[k]||0)+Math.random()*1.5})).sort((a,b)=>a.v-b.v).slice(0,4).map(x=>x.k)}
/* registra o resultado (grava antes de mostrar qualquer coisa) */
function record(npc,win){const s=SAVE.stats;SAVE.beat=SAVE.beat||{};const first=win&&!SAVE.beat[npc],d=duelOf(npc);let ended=false;
 if(win){s.duelW=(s.duelW||0)+1;SAVE.beat[npc]=1;
  if(d&&!isDone(d.n)){SAVE.progress.done.push(d.n);s.best=Math.max(s.best,SAVE.progress.done.length);if(SAVE.progress.done.length===6){s.wins++;ended=true}}}
 else s.losses++;
 const got=first?PAY.first:win?PAY.win:PAY.lose;pay(got);persist();return{npc,win,first,got,ended,offer:first?offer(npc):[]}}
function show(R,S){return new Promise(res=>{const r=$('#dResult'),lg=S.log,sum=side=>lg.filter(e=>e.type==='PLAYER_DAMAGED'&&e.side===side).reduce((a,e)=>a+(e.amount||0),0),kill=side=>lg.filter(e=>e.type==='UNIT_DESTROYED'&&e.side===side).length;
 const nx=nextDuel(),d=duelOf(R.npc),pick=[];
 r.innerHTML=`<h1 class="${R.win?'':'lose'}">${R.win?'VITÓRIA':'DERROTA'}</h1><div class="rsub">${NPC_().name}${R.win&&d&&R.first?` · DUELO ${d.n} DE 6 CONCLUÍDO`:''}</div>
  <div class="rst"><div><b>${Math.ceil(S.turn/2)}</b>turnos</div><div><b>${sum('e')}</b>dano causado</div><div><b>${kill('e')}</b>cartas destruídas</div><div><b>${kill('p')}</b>cartas perdidas</div><div class="cr"><b>+${R.got}</b>créditos (total ${cred()})</div></div>
  ${R.offer.length?`<div class="rh">ESCOLHA 2 CARTAS DO BARALHO DO OPONENTE</div><div class="rcards">${R.offer.map(k=>cardHTML(k,176,owns(k)?'':'rnew')).join('')}</div>`:R.win?'':`<p class="rtip">${TIPS[Math.floor(Math.random()*TIPS.length)]}</p>`}
  ${R.ended?'<p class="rtip gold">Operação de Contenção concluída. Há um item anômalo esperando na máquina da Logística.</p>':R.win&&R.first&&d&&nx?`<p class="rtip">Próximo: ${DUELS[nx-1].place}</p>`:''}
  <div class="rbt"><button class="abtn alt" id="dAgain">REVANCHE</button><button class="abtn" id="dExit">CONTINUAR</button></div>`;
 r.classList.add('on');const ex=$('#dExit'),need=Math.min(2,R.offer.length);if(need){$('#dAgain').style.display='none';ex.disabled=true;ex.textContent=`ESCOLHA ${need}`}
 r.querySelectorAll('.ccard').forEach((c,i)=>{c.onclick=()=>{const j=pick.indexOf(i);if(j>=0)pick.splice(j,1);else{if(pick.length>=need)pick.shift();pick.push(i)}sClick();
  r.querySelectorAll('.ccard').forEach((x,q)=>x.classList.toggle('pick',pick.includes(q)));ex.disabled=pick.length<need;ex.textContent=ex.disabled?`ESCOLHA ${need-pick.length}`:'PEGAR CARTAS'}});
 const out=a=>{if(need&&pick.length<need){sDeny();return}const C=COLL();pick.forEach(i=>{const k=R.offer[i];if(!(C.owned[k]>0))C.fresh[k]=1;C.owned[k]=(C.owned[k]||0)+1});if(pick.length){persist();sWin()}else sClick();r.classList.remove('on');res(a)};
 $('#dAgain').onclick=()=>out('again');ex.onclick=()=>out('exit')})}
/* sair do duelo: volta para a sala do oponente ou, se ele não tem sala, para o mapa em frente ao prédio */
function leave(pre){const rm=NPC_().room;rm==='map'?go('map',NODE[CUR_NPC]):go(rm,pre||'back')}
const BRIEF={rec:'“Pode sentar. Ninguém mais usa essa mesa mesmo. Só não derruba café nas cartas.”',eu:'“Euclid quer dizer que ninguém sabe o que vem depois. Nem eu.”',keter:'“Você chegou longe demais para um novato. Vamos descobrir por quê.”'};
function brief(d){const done=isDone(d.n);openWin(`<h2>DUELO ${d.n} / 6</h2><div class="sub">// ${d.place.toUpperCase()}${done?' — CONCLUÍDO':''}</div>
  <p style="text-align:center">${BRIEF[d.npc]||''}</p>
  <div class="row"><span>Oponente</span><b>${d.who}</b></div><div class="row"><span>Baralho</span><b>${d.deck}</b></div>
  <div class="row"><span>Recompensa</span><b>${(SAVE.beat||{})[d.npc]?PAY.win+' créditos':PAY.first+' créditos + 2 cartas'}</b></div>
  <div class="act"><button class="abtn alt" id="godu">${done?'REVANCHE':'INICIAR DUELO'}</button><button class="abtn" id="x">VOLTAR</button></div>`,'duel');
 back();$('#godu').onclick=()=>{sClick();closeWin();CUR_NPC=d.npc;go('duel')};$('#godu').focus()}
/* retratos e nome no painel do duelo */
const hudE=document.createElement('div'),hudP=document.createElement('div');hudE.id='hudE';hudP.id='hudP';hudE.innerHTML='<i></i><b></b>';hudP.innerHTML='<i></i>';$('#sceneDuel').append(hudE,hudP);
function board(){const lk=NPC_LOOK[CUR_NPC],n=NPC_().name;{const b=hudE.querySelector('b');b.textContent=n;b.style.fontSize=n.length>12?'20px':''}$('#pvE').dataset.n=n+' · PV';hudE.firstChild.style.cssText=`background-image:${lk.img};background-size:${lk.size}`}
return{cred,pay,record,show,leave,brief,board,PAY}})();
