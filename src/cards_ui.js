/* ====================== COLEÇÃO · LOJA · PACOTES · INVENTÁRIO · ÁLBUM ====================== */
const CE=CombatEngine,CD=CE.DEFS;
const RARN={c:'Comum',u:'Incomum',r:'Rara',e:'Épica',l:'Lendária'},RARC={c:'#c3ccd0',u:'#c4b0f2',r:'#4dff88',e:'#ff5a4a',l:'#ffd34a'};
const numOf=k=>parseInt(CD[k].name.replace('SCP-',''),10);
const ALBUM=CE.COLLECTIBLE.concat(['001']).sort((a,b)=>numOf(a)-numOf(b));
// Créditos (CC BY-SA 3.0). Preencha "autor" com o nome que aparece na página original de cada SCP.
const CREDITS={};ALBUM.forEach(k=>CREDITS[k]={autor:'',url:'scp-wiki.wikidot.com/'+CD[k].name.toLowerCase()});
const MAXCOPY=3,DECKN=20;
function COLL(){if(!SAVE.coll||!SAVE.coll.owned){const o={};CE.DECK_TEST.forEach(k=>o[k]=(o[k]||0)+1);SAVE.coll={owned:o,deck:CE.DECK_TEST.slice(),packs:0,fresh:{}};persist()}
 const C=SAVE.coll;C.fresh=C.fresh||{};C.packs=C.packs||0;C.deck=C.deck||[];return C}
const owns=k=>k==='001'?!!(SAVE.scp001&&SAVE.scp001.unlocked):(COLL().owned[k]||0)>0;
function deckCount(k){return COLL().deck.filter(x=>x===k).length}
// baralho usado nos duelos: o montado no inventário; se estiver incompleto, completa com as cartas mais baratas da coleção
function playerDeck(){const C=COLL(),cnt={};let d=C.deck.filter(k=>CD[k]&&!CD[k].token&&!CD[k].special&&(cnt[k]=(cnt[k]||0)+1)<=Math.min(MAXCOPY,C.owned[k]||0));
 d=d.slice(0,DECKN);if(d.length<DECKN){const pool=[];Object.keys(C.owned).forEach(k=>{if(!CD[k]||CD[k].special)return;for(let i=deckCountIn(d,k);i<Math.min(MAXCOPY,C.owned[k]);i++)pool.push(k)});
  pool.sort((a,b)=>CD[a].cost-CD[b].cost||numOf(a)-numOf(b));while(d.length<DECKN&&pool.length)d.push(pool.shift())}
 while(d.length<DECKN)d.push(CE.DECK_TEST[d.length]);return d}
// missões: pagam créditos uma única vez
const MISSIONS=[
 {id:'tut',t:'TREINAMENTO',d:'Complete o tutorial com a Pesquisadora',r:50,max:1,val:()=>SAVE.tutDone?1:0},
 {id:'pack',t:'SUPRIMENTOS',d:'Abra 5 pacotes na máquina da Logística',r:50,max:5,val:()=>COLL().packs},
 {id:'win10',t:'VETERANO',d:'Vença 10 duelos',r:100,max:10,val:()=>SAVE.stats.duelW||0},
 {id:'op',t:'OPERAÇÃO DE CONTENÇÃO',d:'Vença os 6 duelos do Site-19',r:200,max:6,val:()=>SAVE.progress.done.length},
 {id:'arq',t:'ARQUIVISTA',d:'Descubra todas as cartas do álbum',r:300,max:ALBUM.length,val:()=>ALBUM.filter(owns).length}];
const deckCountIn=(d,k)=>d.filter(x=>x===k).length;
// ---------- pacotes ----------
const PACK_W=[['c',58],['u',24],['r',13],['e',4],['l',1]],PACK_W5=[['r',75],['e',20],['l',5]];
function rollRar(w,rnd){let t=rnd()*w.reduce((a,b)=>a+b[1],0);for(const[r,x]of w){if((t-=x)<0)return r}return w[w.length-1][0]}
function rollPack(rnd){rnd=rnd||Math.random;const out=[];for(let i=0;i<5;i++){const r=rollRar(i<4?PACK_W:PACK_W5,rnd),p=CE.COLLECTIBLE.filter(k=>CD[k].rar===r);out.push(p[Math.floor(rnd()*p.length)])}return out}

/* ---------- camadas (sobrepõem a cena, recebem o teclado) ---------- */
const OV={cur:null,stack:[],
 open(id,api){if(OV.cur&&OV.cur.id!==id)OV.stack.push(OV.cur);OV.cur={id,api};document.body.classList.add('ov-open');Object.values(SC).forEach(s=>s&&s.blur&&s.blur())},
 close(id){if(!OV.cur||OV.cur.id!==id)return;OV.cur=OV.stack.pop()||null;if(!OV.cur)document.body.classList.remove('ov-open')},
 key(e){if(OV.cur&&OV.cur.api.key)OV.cur.api.key(e)}};
function layer(id,html){const d=document.createElement('div');d.id=id;d.className='ovl';d.innerHTML=html;$('#stage').insertBefore(d,$('#crt'));return d}
function cardHTML(k,w,extra){const d=CD[k],col=(window.CARD_COL&&CARD_COL[k])||'#aab8bc';return `<div class="ccard ${extra||''}" style="--w:${w}px;--rc:${RARC[d.rar]||'#888'};--c:${col}" data-k="${k}"><div class="art s${k}"></div>${window.kwBox?kwBox(k,w):''}${d.special?'':`<div class="ccost">${d.cost}</div><div class="st a"><b>${d.atk}</b></div><div class="st h"><b>${d.hp}</b></div>`}</div>`}
function infoHTML(k){const d=CD[k];let h=`<h3>${d.name}</h3><div class="nk">“${d.nick}”</div><div class="tg"><span style="color:${RARC[d.rar]}">${RARN[d.rar]}</span> · ${window.CLSN?CLSN[d.cls]:d.cls}${d.special?' · sem custo':` · ${d.cost} PC · RR +${d.risk}`}</div>`;
 if(!d.special)h+=`<div class="sts"><b>ATQ ${d.atk}</b><b>VIDA ${d.hp}</b></div>`;
 if(d.desc)h+=kwGloss(k);return h}
function burst(cv,x,y,col,n){const c=cv.getContext('2d'),P=[];for(let i=0;i<n;i++){const a=Math.random()*6.283,v=80+Math.random()*260;P.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,t:0,l:.5+Math.random()*.7,s:Math.random()<.3?3:2})}
 let last=performance.now();cv._p=(cv._p||[]).concat(P);if(cv._run)return;cv._run=1;
 (function tick(now){const dt=Math.min(.05,(now-last)/1000);last=now;c.clearRect(0,0,cv.width,cv.height);const Q=cv._p;
  for(let i=Q.length-1;i>=0;i--){const p=Q[i];p.t+=dt;if(p.t>p.l){Q.splice(i,1);continue}p.vy+=300*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;c.globalAlpha=1-p.t/p.l;c.fillStyle=p.c||col;c.fillRect(Math.round(p.x),Math.round(p.y),p.s,p.s)}
  c.globalAlpha=1;if(Q.length)requestAnimationFrame(tick);else cv._run=0})(last)}

/* ====================== MÁQUINA DE VENDAS ====================== */
const Shop=(function(){
const RECT=[[97,220,474,279],[595,220,479,279],[1100,220,489,279],[93,518,478,279],[595,518,479,279],[1100,518,489,279]];
const PACK_PRICE=50;
const ITEMS=[{name:'Pacote Padrão',price:PACK_PRICE,desc:'5 cartas aleatórias de todo o arquivo. A 5ª carta é <b style="color:#4dff88">Rara</b> ou melhor.',odds:'Chances por carta: Comum 58% · Incomum 24% · Rara 13% · Épica 4% · Lendária 1%'}];
const el=layer('shopOv',`<img class="bg" alt="" src="@@A:shop.webp@@"><div class="slots"></div><div class="sinfo"></div><div class="tag">50 ¢</div><div class="keyhit e" title="Comprar"></div><div class="keyhit x" title="Voltar"></div>`);
const sl=el.querySelector('.slots');let sel=0,hov=-1;
RECT.forEach((r,i)=>{const d=document.createElement('div');d.className='sslot'+(ITEMS[i]?' item':' lock');d.style.cssText=`left:${r[0]}px;top:${r[1]}px;width:${r[2]}px;height:${r[3]}px`;
 if(!ITEMS[i])d.innerHTML='<span>EM BREVE</span>';
 d.addEventListener('mouseenter',()=>{hov=i;if(ITEMS[i]&&sel!==i){sel=i;sHover()}info()});d.addEventListener('mouseleave',()=>{hov=-1;info()});
 d.addEventListener('click',e=>{e.stopPropagation();audio();if(!ITEMS[i]){sDeny();return}sel=i;buy()});sl.appendChild(d)});
el.querySelector('.keyhit.e').addEventListener('click',()=>{audio();buy()});el.querySelector('.keyhit.x').addEventListener('click',()=>{audio();close()});
function info(){const C=COLL(),it=ITEMS[hov>=0?hov:sel],got=CE.COLLECTIBLE.filter(owns).length;
 el.querySelector('.sinfo').innerHTML=it&&(hov<0||ITEMS[hov])?`<b>${it.name.toUpperCase()}</b> <i class="${it.price>Campaign.cred()?'no':''}">PREÇO: ${it.price?it.price+' CRÉDITOS':'GRÁTIS'} · VOCÊ TEM ${Campaign.cred()}</i><br>${it.desc}<small>${it.odds}<br>Pacotes abertos: ${C.packs} · Coleção: ${got}/${CE.COLLECTIBLE.length}</small>`:`<b>COMPARTIMENTO VAZIO</b><br>Novos itens chegam à Logística em breve.<small>Pacotes abertos: ${C.packs} · Coleção: ${got}/${CE.COLLECTIBLE.length}</small>`;
 sl.querySelectorAll('.sslot').forEach((d,i)=>d.classList.toggle('sel',i===sel))}
function sync001(){const ok=SAVE.progress&&SAVE.progress.done.length>=6&&!(SAVE.scp001&&SAVE.scp001.unlocked);
 ITEMS[1]=ok?{name:'SCP-001 — O Primeiro',price:0,special:'001',desc:'Item anômalo de acesso nível 5. Pode se manifestar nos duelos (1% por turno) e só pode ser usado uma vez por Operação de Contenção.',odds:'Disponível depois dos 6 duelos da campanha.'}:undefined;
 const d=sl.children[1];d.className='sslot'+(ITEMS[1]?' item':' lock');d.innerHTML=ITEMS[1]?`<div style="position:absolute;inset:30px;background:url(@@A:card_001.webp@@) center/contain no-repeat;filter:drop-shadow(0 0 12px rgba(229,172,48,.6))"></div>`:'<span>EM BREVE</span>'}
function open(){if(OV.cur&&OV.cur.id==='shop')return;sync001();OV.open('shop',api);el.classList.add('on');sel=0;hov=-1;info();tone(330,.08,'square',.06);setTimeout(()=>tone(660,.1,'square',.06),80)}
function close(){if(Pack.active())return;el.classList.remove('on');OV.close('shop');sBack()}
function buy(){if(Pack.active()||!ITEMS[sel])return;if(ITEMS[sel].special==='001'){S001().unlocked=true;persist();sWin();sync001();sel=0;info();return}
 if(Campaign.cred()<ITEMS[sel].price){sDeny();const n=el.querySelector('.sinfo i');n.classList.remove('shk');void n.offsetWidth;n.classList.add('shk');el.querySelector('.sinfo small').innerHTML='Créditos insuficientes. Vença duelos ou resgate missões no inventário para ganhar mais.';return}
 Campaign.pay(-ITEMS[sel].price);info();const C=COLL();const cards=rollPack();C.packs++;
 // grava a coleção ANTES da animação (nada se perde se a aba fechar)
 const fresh=[];cards.forEach(k=>{const isNew=!(C.owned[k]>0)&&!fresh.includes(k);fresh.push(isNew?k:null);C.owned[k]=(C.owned[k]||0)+1;if(isNew)C.fresh[k]=1});persist();
 tone(180,.12,'square',.08);setTimeout(()=>tone(120,.25,'sawtooth',.06,60),90);
 const s=sl.children[sel];s.classList.add('vend');setTimeout(()=>s.classList.remove('vend'),500);
 setTimeout(()=>Pack.open(cards,fresh.map(Boolean),()=>info()),380)}
function key(e){const k=e.key.toLowerCase();
 if(k==='escape'){close();return}
 if(k==='e'||k==='enter'||k===' '){e.preventDefault();buy();return}
 if(['arrowleft','arrowright','arrowup','arrowdown','a','d','w','s'].includes(k)){e.preventDefault();sDeny()}}
const api={key};
return{open,close,_dbg:()=>({sel,ITEMS})}})();

/* ====================== ABERTURA DO PACOTE ====================== */
const Pack=(function(){
const el=layer('packOv',`<div class="pdim"></div><div class="prays"></div><div class="pbag"><div class="fr"></div></div><canvas class="pfx" width="1672" height="941"></canvas><div class="pflash"></div>
 <div class="prow"></div><div class="phint"></div><div class="pbig"></div><div class="pbtns"><button class="abtn" id="pkAll">REVELAR TODAS</button><button class="abtn alt" id="pkOk">CONTINUAR</button></div>`);
const fr=el.querySelector('.fr'),pk=el.querySelector('.pbag'),row=el.querySelector('.prow'),hint=el.querySelector('.phint'),big=el.querySelector('.pbig'),cv=el.querySelector('.pfx');
let st=null,tms=[];const at=(ms,f)=>tms.push(setTimeout(f,ms));
const RSND={c:[520],u:[520,660],r:[520,660,880],e:[440,660,880,1100],l:[392,523,659,784,1046]};
function frame(i){fr.style.backgroundPosition=`-${i*443}px 0`}
function open(cards,isNew,done){st={cards,isNew,done,phase:'pack',rev:cards.map(()=>false)};OV.open('pack',api);
 el.className='ovl on';row.innerHTML='';big.classList.remove('on');tms.forEach(clearTimeout);tms=[];pk.className='pbag';pk.style.cssText='';void pk.offsetWidth;frame(0);cv._p=[];hint.textContent='CLIQUE NO PACOTE PARA ABRIR';hint.style.visibility='visible';
 el.querySelector('.pbtns').classList.remove('on');tone(240,.3,'sine',.05,480)}
function tear(){if(!st||st.phase!=='pack')return;st.phase='tear';hint.style.visibility='hidden';el.classList.add('tearing');
 const seq=[[0,1],[260,2],[480,3],[660,4],[820,5],[980,6],[1150,7]];
 seq.forEach(([ms,i])=>at(ms,()=>{frame(i);pk.classList.remove('jolt');void pk.offsetWidth;pk.classList.add('jolt');
  tone(1800-i*120+Math.random()*200,.06,'square',.04);tone(160+i*30,.09,'sawtooth',.05,90);if(i>=5)burst(cv,836,300,'#ffe7a8',10+i*4)}));
 at(1180,()=>{el.classList.add('rays');[262,330,392,523].forEach((f,k)=>setTimeout(()=>tone(f,.9,'sine',.05),k*70))});
 at(1650,()=>{el.classList.add('flash');tone(1046,.6,'sine',.06,1568);burst(cv,836,420,'#fff3c8',70)});
 at(1800,()=>{pk.classList.add('gone');deal()});
 at(2150,()=>el.classList.remove('flash'))}
function deal(){st.phase='reveal';const n=st.cards.length,W=200,gap=56,x0=(1672-(n*W+(n-1)*gap))/2;
 st.cards.forEach((k,i)=>{const d=document.createElement('div');d.className='pcard';d.style.setProperty('--rc',RARC[CD[k].rar]);d.dataset.r=CD[k].rar;
  d.innerHTML=`<div class="pin"><div class="pback"><i></i></div><div class="pfront">${cardHTML(k,W)}${st.isNew[i]?'<b class="pnew">NOVA!</b>':''}</div></div>`;
  d.style.left=(836-W/2)+'px';d.style.top='360px';d.style.transform='scale(.3) rotate(-20deg)';d.style.opacity=0;row.appendChild(d);
  setTimeout(()=>{d.style.left=(x0+i*(W+gap))+'px';d.style.top='470px';d.style.transform='';d.style.opacity=1;tone(700+i*60,.05,'triangle',.05)},60+i*110);
  d.addEventListener('click',e=>{e.stopPropagation();audio();flip(i)});
  d.addEventListener('mouseenter',()=>{if(st&&st.rev[i])showBig(k)});d.addEventListener('mouseleave',()=>big.classList.remove('on'))});
 at(60+n*110+300,()=>{hint.textContent='CLIQUE NAS CARTAS PARA REVELAR';hint.style.visibility='visible';el.querySelector('.pbtns').classList.add('on');upd()})}
function flip(i){if(!st||st.phase!=='reveal'||st.rev[i])return;st.rev[i]=true;const d=row.children[i],k=st.cards[i],r=CD[k].rar;
 d.classList.add('flip');const b=d.getBoundingClientRect(),sc=$('#stage').getBoundingClientRect(),s=sc.width/1672;
 setTimeout(()=>{const cx=(b.left-sc.left)/s+100,cy=(b.top-sc.top)/s+130;
  if(r!=='c')burst(cv,cx,cy,RARC[r],{u:18,r:40,e:80,l:140}[r]);if(r==='e'||r==='l'){el.classList.remove('shk');void el.offsetWidth;el.classList.add('shk')}
  RSND[r].forEach((f,j)=>setTimeout(()=>tone(f,r==='c'?.12:.22,'square',.05),j*70));if(st.isNew[i])setTimeout(()=>tone(1320,.18,'sine',.06,1760),RSND[r].length*70)},230);
 upd()}
function upd(){if(!st)return;const all=st.rev.every(Boolean);$('#pkAll').style.display=all?'none':'';$('#pkOk').style.display=all?'':'none';if(all){hint.textContent=st.isNew.some(Boolean)?'CARTAS NOVAS FORAM PARA O ÁLBUM E O INVENTÁRIO':'CARTAS ADICIONADAS AO INVENTÁRIO'}}
function revealAll(){if(!st||st.phase!=='reveal')return;st.rev.forEach((v,i)=>{if(!v)setTimeout(()=>flip(i),i*160)})}
function showBig(k){big.innerHTML=cardHTML(k,250)+`<div class="pinfo">${infoHTML(k)}</div>`;big.classList.add('on')}
function close(){if(!st)return;if(st.phase!=='reveal'||!st.rev.every(Boolean))return;tms.forEach(clearTimeout);tms=[];const done=st.done;st=null;el.className='ovl';OV.close('pack');sClick();if(done)done()}
function key(e){const k=e.key.toLowerCase();if(!st)return;
 if(k==='e'||k==='enter'||k===' '){e.preventDefault();if(st.phase==='pack')tear();else if(st.phase==='reveal'){const j=st.rev.indexOf(false);if(j>=0)flip(j);else close()}return}
 if(k==='escape'){if(st.phase==='pack')tear();else if(st.phase==='reveal'){if(st.rev.every(Boolean))close();else revealAll()}}}
pk.addEventListener('click',e=>{e.stopPropagation();audio();tear()});
$('#pkAll').addEventListener('click',e=>{e.stopPropagation();audio();revealAll()});$('#pkOk').addEventListener('click',e=>{e.stopPropagation();audio();close()});
const api={key};
return{open,active:()=>!!st,_dbg:()=>st}})();

/* ====================== INVENTÁRIO (tecla I) — abas DECK · COLEÇÃO · INVENTÁRIO · MISSÕES ====================== */
function creditHTML(k){const d=CD[k],cr=CREDITS[k];return `<div class="acred"><b>CRÉDITOS</b><span>Baseado no artigo <u>${d.name}</u> da Fundação SCP</span><span>${cr.autor?'Autor(es) do artigo: <u>'+cr.autor+'</u>':'Autor(es) do artigo: veja a página original'}</span><span>${cr.url}</span><span>Licença: CC BY-SA 3.0</span></div>`}
const Inv=(function(){
const TABS=['deck','col','inv','mis'],TABX={deck:[505,757],col:[756,1015],inv:[1019,1307],mis:[1312,1598]};
const SLOTX=[565,782,998,1212,1428],SLOTY=[252,536],SW=190,SH=262,ROWS=9,ROWY=252,ROWH=63;
const el=layer('invOv',`<img class="bg" alt="" src="@@A:inv_base.webp@@">
 ${TABS.map(t=>`<div class="itab2" data-t="${t}" style="left:${TABX[t][0]}px;width:${TABX[t][1]-TABX[t][0]}px"><img alt="" src="${{deck:'@@A:tab_deck.png@@',col:'@@A:tab_col.png@@',inv:'@@A:tab_inv.png@@',mis:'@@A:tab_mis.png@@'}[t]}"></div>`).join('')}
 <div class="ikey q" title="Aba anterior (Q)"></div><div class="ikey e" title="Próxima aba (E)"></div>
 <div class="idn"></div>
 <div class="ilist"></div><div class="igrid2"></div><div class="iscroll"><i></i></div><div class="ipage"></div>
 <select class="ifilt"><option value="all">Todos</option><option value="deck">No deck</option><option value="new">Novas</option><option value="c">Comum</option><option value="u">Incomum</option><option value="r">Rara</option><option value="e">Épica</option><option value="l">Lendária</option><option value="safe">Safe</option><option value="euclid">Euclídeo</option><option value="keter">Keter</option></select>
 <div class="isort" title="Ordenar"></div><div class="isortl"></div>
 <input class="isearch" type="text" placeholder="Buscar..." spellcheck="false">
 <div class="iedit" title="Editar deck"></div><div class="ieditl"></div>
 <div class="iesc" title="Voltar"></div>
 <div class="ipane"></div>
 <div class="iprevw"><div class="ipbox"></div></div><div class="imsg2"></div>`);
let tab='deck',sel=null,scroll=0,lscroll=0,edit=false,sortI=0,filt='all',q='';
const SORTS=[['num','NÚMERO'],['cost','CUSTO'],['rar','RARIDADE'],['qty','QUANTIDADE']],RORD={l:0,e:1,r:2,u:3,c:4};
const search=el.querySelector('.isearch'),fsel=el.querySelector('.ifilt');
function owned(){const C=COLL();return Object.keys(C.owned).filter(k=>C.owned[k]>0&&CD[k]&&!CD[k].special)}
function avail(){const C=COLL();let L=owned().filter(k=>{const d=CD[k];
  if(filt==='deck'&&!deckCount(k))return false;if(filt==='new'&&!C.fresh[k])return false;if('cuerl'.includes(filt)&&filt.length===1&&d.rar!==filt)return false;if(['safe','euclid','keter'].includes(filt)&&d.cls!==filt)return false;
  if(q){const s=(d.name+' '+d.nick+' '+(d.lines||[]).join(' ')).toLowerCase();if(!s.includes(q))return false}return true});
 const s=SORTS[sortI][0];L.sort((a,b)=>s==='cost'?CD[a].cost-CD[b].cost||numOf(a)-numOf(b):s==='rar'?RORD[CD[a].rar]-RORD[CD[b].rar]||numOf(a)-numOf(b):s==='qty'?C.owned[b]-C.owned[a]||numOf(a)-numOf(b):numOf(a)-numOf(b));return L}
function deckTypes(){const C=COLL(),t=[...new Set(C.deck)];return t.sort((a,b)=>CD[a].cost-CD[b].cost||numOf(a)-numOf(b))}
function render(){el.dataset.tab=tab;el.querySelectorAll('.itab2').forEach(x=>x.classList.toggle('on',x.dataset.t===tab));
 const C=COLL();el.querySelector('.ieditl').classList.toggle('on',edit);el.querySelector('.iedit').classList.toggle('on',edit);
 if(tab==='deck')renderDeck();else renderPane()}
function renderDeck(){const C=COLL(),dn=C.deck.length,dv=el.querySelector('.idn');dv.innerHTML=`${dn} / ${DECKN}`;dv.classList.toggle('bad',dn!==DECKN);
 // lista do deck
 const types=deckTypes(),ls=el.querySelector('.ilist');lscroll=Math.max(0,Math.min(lscroll,types.length-ROWS));ls.innerHTML='';
 types.slice(lscroll,lscroll+ROWS).forEach((k,i)=>{const d=CD[k],r=document.createElement('div');r.className='irow'+(sel&&sel.k===k&&sel.from==='deck'?' sel':'');r.style.top=(ROWY+i*ROWH)+'px';r.style.setProperty('--rc',RARC[d.rar]);
  r.innerHTML=`<i class="rc"></i><b class="cst">${d.cost}</b><div class="th art s${k}"></div><div class="nm">${d.name}<small>${d.nick}</small></div><b class="qt">×${deckCount(k)}</b>${edit?'<b class="mi">−</b>':''}`;
  r.addEventListener('click',e=>{e.stopPropagation();audio();if(edit){rem(k);return}sel={k,from:'deck'};render();preview(k,false,'deck')});r.addEventListener('dblclick',e=>{e.stopPropagation();rem(k)});
  r.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();audio();preview(k)});ls.appendChild(r)});
 if(!types.length)ls.innerHTML=`<p class="iempty2" style="top:${ROWY+20}px">Deck vazio. Clique em EDITAR DECK<br>e escolha cartas à direita.</p>`;
 // grade de cartas disponíveis
 const L=avail(),rows=Math.ceil(L.length/5),g=el.querySelector('.igrid2');scroll=Math.max(0,Math.min(scroll,rows-2));g.innerHTML='';
 L.slice(scroll*5,scroll*5+10).forEach((k,i)=>{const x=SLOTX[i%5],y=SLOTY[Math.floor(i/5)],n=C.owned[k],inD=deckCount(k),c=document.createElement('div');
  c.className='islot'+(sel&&sel.k===k&&sel.from==='grid'?' sel':'')+(inD?' ind':'');c.style.cssText=`left:${x}px;top:${y}px;width:${SW}px;height:${SH}px`;
  c.innerHTML=cardHTML(k,176)+`<b class="iq">×${n}</b>${inD?`<b class="idk">${inD} NO DECK</b>`:''}${C.fresh[k]?'<b class="inw">NOVA</b>':''}${edit?`<b class="pl ${inD>=Math.min(MAXCOPY,n)||C.deck.length>=DECKN?'off':''}">+</b>`:''}`;
  c.addEventListener('click',e=>{e.stopPropagation();audio();if(C.fresh[k]){delete C.fresh[k];persist()}if(edit){add(k);return}sel={k,from:'grid'};render();preview(k,false,'grid')});
  c.addEventListener('dblclick',e=>{e.stopPropagation();add(k)});
  c.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();audio();if(C.fresh[k]){delete C.fresh[k];persist()}preview(k)});g.appendChild(c)});
 if(!L.length)g.innerHTML=`<p class="iempty2" style="left:565px;width:1053px;top:380px">${q||filt!=='all'?'Nenhuma carta com esse filtro.':'Nenhuma carta. Abra pacotes na Logística!'}</p>`;
 const sb=el.querySelector('.iscroll i'),tot=Math.max(1,rows-1);sb.style.height=(rows<=2?100:200/rows*100/2)+'%';sb.style.top=(rows<=2?0:scroll/(rows-2)*(100-parseFloat(sb.style.height)))+'%';
 el.querySelector('.iscroll').style.display=rows>2?'block':'none';
 el.querySelector('.ipage').textContent=L.length?`${Math.min(L.length,scroll*5+1)}–${Math.min(L.length,scroll*5+10)} de ${L.length}`:'';
 el.querySelector('.isortl').textContent='ORDEM: '+SORTS[sortI][1]}
function renderPane(){const p=el.querySelector('.ipane'),C=COLL();
 if(tab==='col'){const got=ALBUM.filter(owns).length;let h=`<div class="ph"><b>COLEÇÃO</b><span>${got} / ${ALBUM.length} cartas descobertas</span><span class="rrx">${['c','u','r','e','l'].map(r=>{const a=ALBUM.filter(k=>CD[k].rar===r);return `<i style="color:${RARC[r]}">${RARN[r].toUpperCase()} ${a.filter(owns).length}/${a.length}</i>`}).join('')}</span></div><div class="cgrid">`;
  ALBUM.forEach((k,i)=>{const ok=owns(k);h+=ok?`<div class="cc" data-k="${k}">${cardHTML(k,138)}${k!=='001'&&C.owned[k]>1?`<b class="iq">×${C.owned[k]}</b>`:''}</div>`:`<div class="cc lock"><div class="asil"><i></i><b>?</b><span>Nº ${String(i+1).padStart(2,'0')}</span></div></div>`});
  p.innerHTML=h+`</div><p class="pfoot">Botão direito ou clique numa carta para ver detalhes e créditos · o álbum completo fica no menu inicial (COLEÇÃO)</p>`;
  p.querySelectorAll('.cc[data-k]').forEach(c=>{const f=e=>{e.preventDefault();e.stopPropagation();audio();preview(c.dataset.k,true)};c.addEventListener('click',f);c.addEventListener('contextmenu',f)});
  p.querySelectorAll('.cc.lock').forEach(c=>c.addEventListener('click',()=>sDeny()))}
 else if(tab==='inv'){const z=SAVE.scp001||{};p.innerHTML=`<div class="ph"><b>INVENTÁRIO</b><span>Itens de uso único e passivos</span></div>
  <div class="items">${z.unlocked?`<div class="it gold"><div class="ii">${cardHTML('001',96)}</div><div><b>SCP-001 — O Primeiro</b><span>Item anômalo. Pode se manifestar nos duelos (1% por turno). ${z.usedOp?'<em>Já usado nesta Operação.</em>':'Disponível nesta Operação.'}</span></div></div>`:''}
  ${(SAVE.perks&&SAVE.perks.scry)?'<div class="it gold"><div class="ii" style="font:42px PS2P,monospace;color:#f2c84b;display:flex;align-items:center;justify-content:center">2↑</div><div><b>Autorização de Arquivo</b><span>Dada por Rebeca (Administração). No começo de cada turno, veja as 2 cartas do topo e escolha qual comprar.</span></div></div>':''}
  <div class="it"><div class="ii crd">¢</div><div><b>${Campaign.cred()} créditos</b><span>Ganhos em duelos e missões. Compram pacotes na Logística.</span></div></div>
  <div class="it"><div class="ii pkic"></div><div><b>Pacotes abertos</b><span>${C.packs} pacote${C.packs===1?'':'s'} · ${Object.values(C.owned).reduce((a,b)=>a+b,0)} cartas no total</span></div></div>
  ${[1,2,3].map(()=>'<div class="it empty"><div class="ii"></div><div><b>Compartimento vazio</b><span>Itens chegarão pelas máquinas de vendas.</span></div></div>').join('')}</div>`}
 else{p.innerHTML=`<div class="ph"><b>MISSÕES</b><span>Ordens da Fundação</span></div><div class="ms">
  ${MISSIONS.map(m=>{const v=Math.min(m.max,m.val()),ok=v>=m.max,got=(SAVE.mis||{})[m.id];return `<div class="m ${ok?'ok':''}"><b>${m.t}</b><span>${m.d}</span><div class="bar"><i style="width:${v/m.max*100}%"></i></div>${got?'<em>RESGATADO</em>':ok?`<button class="mcl" data-m="${m.id}">RESGATAR +${m.r}</button>`:`<em>${v} / ${m.max} · +${m.r}</em>`}</div>`}).join('')}
  </div>`;
  p.querySelectorAll('.mcl').forEach(b=>b.onclick=()=>{const m=MISSIONS.find(x=>x.id===b.dataset.m);SAVE.mis=SAVE.mis||{};if(SAVE.mis[m.id]||m.val()<m.max)return;SAVE.mis[m.id]=1;Campaign.pay(m.r);persist();sWin();msg('+'+m.r+' CRÉDITOS');render()})}}
function select(k,from){sel={k,from};sClick();render()}
function act(){if(!sel){sDeny();msg('SELECIONE UMA CARTA');return}if(sel.from==='grid')add(sel.k);else rem(sel.k)}
function add(k){const C=COLL(),n=deckCount(k);if(C.deck.length>=DECKN){sDeny();msg('O DECK JÁ TEM '+DECKN+' CARTAS');return}
 if(n>=Math.min(MAXCOPY,C.owned[k])){sDeny();msg(n>=MAXCOPY?'MÁXIMO DE '+MAXCOPY+' CÓPIAS':'VOCÊ NÃO TEM MAIS CÓPIAS');return}
 C.deck.push(k);persist();tone(660,.06,'square',.05);bump();render()}
function rem(k){const C=COLL(),i=C.deck.lastIndexOf(k);if(i<0){sDeny();return}C.deck.splice(i,1);persist();tone(330,.06,'square',.05);if(!deckCount(k)&&sel&&sel.k===k&&sel.from==='deck')sel=null;bump();render()}
function bump(){const d=el.querySelector('.idn');d.classList.remove('bmp');void d.offsetWidth;d.classList.add('bmp')}
function msg(t){const m=el.querySelector('.imsg2');m.textContent=t;m.classList.remove('on');void m.offsetWidth;m.classList.add('on')}
// carta inteira em tamanho grande, com as ações do deck
let pvK=null,pvCred=false;
function preview(k,cred){pvK=k;pvCred=!!cred;const d=CD[k],C=COLL(),pv=el.querySelector('.iprevw'),inD=deckCount(k),canAdd=!d.special&&C.deck.length<DECKN&&inD<Math.min(MAXCOPY,C.owned[k]||0);
 pv.querySelector('.ipbox').innerHTML=`<div class="pvcard">${cardHTML(k,410)}</div><div class="pinfo">${infoHTML(k)}${d.special?'':`<p class="iown">Você tem <b>${C.owned[k]||0}</b> · no deck <b>${inD}</b> · deck ${C.deck.length}/${DECKN}</p>`}${cred?creditHTML(k):''}
  ${d.special?'':`<div class="pvbtn"><button class="abtn alt" data-a="add" ${canAdd?'':'disabled'}>+ COLOCAR NO DECK (F)</button><button class="abtn" data-a="rem" ${inD?'':'disabled'}>− TIRAR DO DECK</button></div>`}<p class="pclose">ESC ou clique fora para fechar</p></div>`;
 pv.querySelectorAll('.pvbtn button').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();audio();if(b.dataset.a==='add')add(k);else rem(k);preview(k,pvCred)}));
 pv.classList.add('on');tone(520,.06,'square',.05)}
function closePrev(){el.querySelector('.iprevw').classList.remove('on');pvK=null}
function setTab(t){if(t===tab)return;tab=t;sel=null;closePrev();search.blur();tone(440,.05,'square',.05);setTimeout(()=>tone(660,.06,'square',.05),50);render()}
function step(d){setTab(TABS[(TABS.indexOf(tab)+d+TABS.length)%TABS.length])}
function open(t){if(OV.cur)return;COLL();OV.open('inv',api);tab=t||'deck';sel=null;scroll=0;lscroll=0;edit=false;closePrev();el.classList.add('on');render();tone(500,.06,'square',.05);setTimeout(()=>tone(750,.08,'square',.05),70)}
function close(){search.blur();closePrev();el.classList.remove('on');OV.close('inv');const C=COLL();if(C.deck.length!==DECKN&&scene==='map'&&typeof toast==='function')toast('DECK INCOMPLETO','Nos duelos ele será completado com cartas da coleção');sBack()}
el.querySelectorAll('.itab2').forEach(x=>x.addEventListener('click',e=>{e.stopPropagation();audio();setTab(x.dataset.t)}));
el.querySelector('.ikey.q').addEventListener('click',()=>{audio();step(-1)});el.querySelector('.ikey.e').addEventListener('click',()=>{audio();step(1)});
el.querySelector('.iedit').addEventListener('click',e=>{e.stopPropagation();audio();if(tab!=='deck')setTab('deck');edit=!edit;sClick();msg(edit?'MODO EDIÇÃO: clique adiciona / remove':'EDIÇÃO ENCERRADA');render()});
el.querySelector('.iesc').addEventListener('click',()=>{audio();close()});
el.querySelector('.isort').addEventListener('click',e=>{e.stopPropagation();audio();sortI=(sortI+1)%SORTS.length;scroll=0;sClick();render()});
fsel.addEventListener('change',()=>{filt=fsel.value;scroll=0;render();fsel.blur()});
search.addEventListener('input',()=>{q=search.value.trim().toLowerCase();scroll=0;render()});
el.querySelector('.iprevw').addEventListener('click',e=>{e.stopPropagation();if(!e.target.closest('.ipbox'))closePrev()});
el.addEventListener('wheel',e=>{if(tab!=='deck')return;e.preventDefault();const d=e.deltaY>0?1:-1;if(e.clientX<(el.getBoundingClientRect().left+520*el.getBoundingClientRect().width/1672)){lscroll+=d}else scroll+=d;render()},{passive:false});
el.addEventListener('contextmenu',e=>e.preventDefault());
el.addEventListener('click',()=>{if(sel){sel=null;render()}});
function key(e){const k=e.key.toLowerCase();
 if(document.activeElement===search){if(k==='escape'||k==='enter'){e.preventDefault();search.blur()}return}
 if(pvK){if(k==='escape'||k===' '||k==='enter'||k==='i'){e.preventDefault();closePrev();return}if(k==='f'&&!CD[pvK].special){add(pvK);preview(pvK,pvCred);return}return}
 if(k==='i'||k==='escape'){e.preventDefault();close();return}
 if(k==='q'){step(-1);return}if(k==='e'){step(1);return}
 if(k==='f'&&tab==='deck'){act();return}
 if(tab==='deck'&&(k==='arrowdown'||k==='s')){scroll++;render();return}if(tab==='deck'&&(k==='arrowup'||k==='w')){scroll--;render();return}
 if(k==='/'){e.preventDefault();if(tab==='deck')search.focus()}}
const api={key};
return{open,close,_dbg:()=>({tab,sel,scroll,edit,render,add,rem})}})();

/* ====================== ÁLBUM (menu inicial) ====================== */
const Album=(function(){
const PER=9;
const el=layer('albOv',`<div class="abook"><div class="aspine"></div><div class="apage l"><div class="apock"></div><div class="apno"></div></div><div class="apage r"><div class="apock"></div><div class="apno"></div></div></div>
 <div class="ahead"><b>ÁLBUM DE CARTAS</b><span class="aprog"></span></div><div class="arar"></div>
 <button class="anav p" title="Página anterior">◀</button><button class="anav n" title="Próxima página">▶</button>
 <div class="afoot">◀ ▶ virar página &nbsp;·&nbsp; clique numa carta para ver detalhes e créditos &nbsp;·&nbsp; ESC fechar</div>
 <div class="adet"><div class="adbox"><div class="adcard"></div><div class="adinfo"></div><button class="abtn" id="adX">VOLTAR</button></div></div>`);
let sp=0,det=null;const spreads=()=>Math.ceil(ALBUM.length/(PER*2));
function pocket(k,i){const ok=owns(k),n=k==='001'?(ok?1:0):(COLL().owned[k]||0),d=document.createElement('div');d.className='apk'+(ok?' own':' lock');d.style.setProperty('--rc',RARC[CD[k].rar]);
 d.innerHTML=ok?cardHTML(k,150)+(n>1?`<div class="aqty">×${n}</div>`:'')+(COLL().fresh[k]?'<b class="anew">NOVA</b>':''):`<div class="asil"><i></i><b>?</b><span>Nº ${String(i+1).padStart(2,'0')}</span></div>`;
 d.addEventListener('click',e=>{e.stopPropagation();audio();if(ok)detail(k);else{sDeny()}});return d}
function render(){const s0=sp*PER*2,pages=el.querySelectorAll('.apage');
 pages.forEach((p,j)=>{const box=p.querySelector('.apock');box.innerHTML='';for(let i=0;i<PER;i++){const idx=s0+j*PER+i;if(idx<ALBUM.length)box.appendChild(pocket(ALBUM[idx],idx));else{const e=document.createElement('div');e.className='apk empty';box.appendChild(e)}}
  p.querySelector('.apno').textContent=`— ${sp*2+j+1} —`});
 const got=ALBUM.filter(owns).length;el.querySelector('.aprog').innerHTML=`${got} / ${ALBUM.length} <i style="width:${got/ALBUM.length*100}%"></i>`;
 el.querySelector('.arar').innerHTML=['c','u','r','e','l'].map(r=>{const all=ALBUM.filter(k=>CD[k].rar===r);return `<span style="color:${RARC[r]}">${RARN[r].toUpperCase()} ${all.filter(owns).length}/${all.length}</span>`}).join('');
 el.querySelector('.anav.p').classList.toggle('dis',sp===0);el.querySelector('.anav.n').classList.toggle('dis',sp>=spreads()-1)}
function turn(d){const t=sp+d;if(t<0||t>=spreads()){sDeny();return}sp=t;const b=el.querySelector('.abook');b.classList.remove('tl','tr');void b.offsetWidth;b.classList.add(d>0?'tr':'tl');
 tone(260,.12,'triangle',.05,520);setTimeout(render,160)}
function detail(k){det=k;const d=CD[k],cr=CREDITS[k],C=COLL(),n=k==='001'?1:(C.owned[k]||0);if(C.fresh[k]){delete C.fresh[k];persist()}
 el.querySelector('.adcard').innerHTML=cardHTML(k,330);
 el.querySelector('.adinfo').innerHTML=infoHTML(k)+`<p class="aown">Cópias na coleção: <b>${n}</b>${k!=='001'?` · no baralho: <b>${deckCount(k)}</b>`:''}</p>
  <div class="acred"><b>CRÉDITOS</b>
  <span>Baseado no artigo <u>${d.name}</u> da Fundação SCP</span>
  <span>${cr.autor?'Autor(es) do artigo: <u>'+cr.autor+'</u>':'Autor(es) do artigo: veja a página original'}</span>
  <span>${cr.url}</span>
  <span>Licença: Creative Commons Attribution-ShareAlike 3.0 (CC BY-SA 3.0)</span>
  <span class="dim">Arte e texto da carta adaptados para este jogo, distribuídos sob a mesma licença.</span></div>`;
 el.querySelector('.adet').classList.add('on');tone(520,.08,'square',.05);render()}
function closeDet(){det=null;el.querySelector('.adet').classList.remove('on');sBack()}
function open(){if(OV.cur)return;OV.open('album',api);sp=0;det=null;el.querySelector('.adet').classList.remove('on');el.classList.add('on');render();tone(220,.2,'triangle',.06,440)}
function close(){el.classList.remove('on');OV.close('album');sBack()}
el.querySelector('.anav.p').addEventListener('click',e=>{e.stopPropagation();audio();turn(-1)});el.querySelector('.anav.n').addEventListener('click',e=>{e.stopPropagation();audio();turn(1)});
$('#adX').addEventListener('click',e=>{e.stopPropagation();audio();closeDet()});el.querySelector('.adet').addEventListener('click',e=>{if(e.target.classList.contains('adet')){audio();closeDet()}});
function key(e){const k=e.key.toLowerCase();
 if(det){if(k==='escape'||k==='e'||k==='enter'||k===' '){e.preventDefault();closeDet()}return}
 if(k==='escape'){close();return}if(k==='arrowleft'||k==='a'){turn(-1);return}if(k==='arrowright'||k==='d'){turn(1);return}}
const api={key};
return{open,close,_dbg:()=>({sp,det})}})();
