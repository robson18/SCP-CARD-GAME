// Bateria de balanceamento para multiplayer: os dois lados usam o robô esperto (smart2), sem PV bônus, sem SCP-001.
// Uso: node pvp.js <parte> [escala]   partes: cards | ablate | meta | arch | first
const E=require('../src/engine.js'),{smart2}=require('./smart.js'),fs=require('fs');
const PART=process.argv[2],K=+process.argv[3]||1,VAR=process.argv[4]||'';require('./variant.js')(VAR);
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const C=E.COLLECTIBLE;
function rdeck(r,pool,force){pool=pool||C;const o=(force||[]).slice();while(o.length<20){const c=pool[Math.floor(r()*pool.length)];if(o.filter(x=>x===c).length<3)o.push(c)}return o}
function play(dp,de,seed,first,opts){opts=opts||{};const S=E.create({seed,first,profiles:{p:'aggressive',e:'aggressive'},decks:{p:dp,e:de}});S.fast=true;E.start(S);let n=0;const plays={p:{},e:{}};
 while(!S.winner&&n++<700){const s=S.active;const a=(opts[s]||smart2)(S,s);if(a.type==='PLAY'){const c=S.sides[s].hand.find(c=>c.uid===a.uid);if(c)plays[s][c.def]=(plays[s][c.def]||0)+1}
  const res=E.dispatch(S,a);if(!res.ok)E.dispatch(S,{type:'END_TURN',side:s})}
 return{S,plays}}
const log=(...a)=>console.error(new Date().toISOString().slice(11,19),...a);
const out={};
if(PART==='cards'){const N=Math.round(8000*K),inc={},pl={},cop={};let first=0;const len=[];
 for(let g=0;g<N;g++){const r=mul(g*11+3),dp=rdeck(r),de=rdeck(r);const {S,plays}=play(dp,de,4e6+g,g%2?'p':'e');if(S.winner===S.first)first++;len.push(S.turn/2);
  for(const s of['p','e']){const dk=s==='p'?dp:de,won=S.winner===s;for(const d of new Set(dk)){const k=dk.filter(x=>x===d).length;inc[d]=inc[d]||{w:0,n:0};inc[d].n++;if(won)inc[d].w++;
   cop[d]=cop[d]||[{w:0,n:0},{w:0,n:0},{w:0,n:0}];cop[d][k-1].n++;if(won)cop[d][k-1].w++;pl[d]=pl[d]||{w:0,n:0};if(plays[s][d]){pl[d].n++;if(won)pl[d].w++}}}
  if(g%1000===999)log('cards',g+1)}
 len.sort((a,b)=>a-b);
 out.cards={N,first:first/N,median:len[N>>1],rows:C.map(d=>({id:d,wrDeck:inc[d].w/inc[d].n,wrPlayed:pl[d].w/pl[d].n,playRate:pl[d].n/inc[d].n,cop:cop[d].map(x=>x.n?x.w/x.n:null),n:inc[d].n}))}}
if(PART==='ablate'){ // cada carta: lado A com a habilidade, lado B com a mesma carta sem habilidade (mesmos atributos), mesmo baralho
 const N=Math.round(600*K),rows=[];
 for(const id of C){const vid='V'+id;E.DEFS[vid]=Object.assign({},E.DEFS[id],{id:vid,ability:null});let w=0;
  for(let g=0;g<N;g++){const r=mul(g*13+7+id.length);const base=rdeck(r,C.filter(x=>x!==id),[id,id,id]);const dv=base.map(x=>x===id?vid:x);
   const pSide=g%2?'p':'e';const dp=pSide==='p'?base:dv,de=pSide==='p'?dv:base;const {S}=play(dp,de,5e6+g,g%4<2?'p':'e');if(S.winner===pSide)w++}
  rows.push({id,abilityWin:w/N});delete E.DEFS[vid];log('ablate',id,(w/N).toFixed(3))}
 out.ablate=rows}
if(PART==='meta'){ // evolução de baralhos: população de 24, 18 gerações, cada baralho joga 40 partidas por geração
 const P=24,G=Math.round(18*K),GAMES=40,r=mul(77);let pop=[];for(let i=0;i<P;i++)pop.push(rdeck(r));const hist=[];
 const mutate=d=>{const n=d.slice(),k=1+Math.floor(r()*3);for(let i=0;i<k;i++){for(let t=0;t<20;t++){const j=Math.floor(r()*20),c=C[Math.floor(r()*C.length)];const tmp=n.slice();tmp[j]=c;if(tmp.filter(x=>x===c).length<=3){n[j]=c;break}}}return n};
 let seed=6e6;
 for(let gen=0;gen<G;gen++){const sc=pop.map(()=>({w:0,n:0}));
  for(let i=0;i<P;i++)for(let k=0;k<GAMES/2;k++){let j=Math.floor(r()*P);if(j===i)j=(j+1)%P;const {S}=play(pop[i],pop[j],seed++,k%2?'p':'e');sc[i].n++;sc[j].n++;if(S.winner==='p')sc[i].w++;else sc[j].w++}
  const order=pop.map((d,i)=>({d,wr:sc[i].w/sc[i].n})).sort((a,b)=>b.wr-a.wr);hist.push({gen,best:order[0].wr,avg:order.reduce((a,b)=>a+b.wr,0)/P});
  log('meta gen',gen,order[0].wr.toFixed(2));
  pop=order.slice(0,P/2).map(x=>x.d);while(pop.length<P)pop.push(mutate(pop[Math.floor(r()*(P/2))]))}
 const freq={};pop.forEach(d=>d.forEach(c=>freq[c]=(freq[c]||0)+1));
 // força dos 6 melhores contra baralhos aleatórios e contra o inicial
 const final=pop.slice(0,6).map(d=>{let w=0,wb=0;const n=200;for(let g=0;g<n;g++){const rr=mul(g+500);const {S}=play(d,rdeck(rr),7e6+g,g%2?'p':'e');if(S.winner==='p')w++;const {S:S2}=play(d,E.DECK_TEST,7.5e6+g,g%2?'p':'e');if(S2.winner==='p')wb++}
  const comp={};d.forEach(c=>comp[c]=(comp[c]||0)+1);return{deck:comp,vsRandom:w/n,vsStarter:wb/n}});
 out.meta={hist,freq:Object.fromEntries(C.map(c=>[c,(freq[c]||0)/(P*20)])),final,pop}}
if(PART==='arch'){ // arquétipos montados à mão
 const A={
  'Agressivo':['127','127','127','008','008','008','088','088','096','096','082','082','075','075','049','049','049','072','072','158'],
  'Muralha':['054','054','054','3008','3008','3008','138','138','138','007','007','007','119','119','043','043','158','158','682','682'],
  'Keter':['106','106','106','060','060','060','682','682','682','096','096','127','127','049','049','007','007','054','054','119'],
  'Fichas':['074','074','074','088','088','088','008','008','008','3008','3008','043','043','127','127','007','007','049','049','158'],
  'Controle':['158','158','072','072','072','119','119','119','106','106','049','049','049','054','054','3008','3008','127','127','682'],
  'Inicial':E.DECK_TEST.slice()};
 const names=Object.keys(A),N=Math.round(300*K),mat=[];
 for(let i=0;i<names.length;i++)for(let j=0;j<names.length;j++){if(i===j)continue;if(j<i){const m=mat.find(x=>x.a===names[j]&&x.b===names[i]);mat.push({a:names[i],b:names[j],wr:1-m.wr});continue}
  let w=0;for(let g=0;g<N;g++){const {S}=play(A[names[i]],A[names[j]],8e6+g+i*1000+j*10,g%2?'p':'e');if(S.winner==='p')w++}mat.push({a:names[i],b:names[j],wr:w/N});log('arch',names[i],names[j],(w/N).toFixed(2))}
 out.arch={names,mat,decks:A}}
if(PART==='first'){ // vantagem de quem começa em espelho, com regras alternativas para o 2º jogador
 const N=Math.round(3000*K),rules={'atual (1º joga o turno 1 com 1 PC)':{},'2º compra +1 carta':{SECOND_EXTRA_CARDS:1},'2º começa com +2 PV':{SECOND_HP:2},'1º joga turno 1 com 0 PC':{FIRST_FIRST_PC:-2}},res={};
 for(const[k,t]of Object.entries(rules)){const bak=Object.assign({},E.RULES);Object.assign(E.RULES,t);let f=0;for(let g=0;g<N;g++){const r=mul(g*3+1),d=rdeck(r);const {S}=play(d,d,9e6+g,g%2?'p':'e');if(S.winner===S.first)f++}Object.assign(E.RULES,bak);res[k]=f/N;log('first',k,(f/N).toFixed(3))}
 out.first=res}
fs.writeFileSync('pvp_'+PART+(VAR?'_'+VAR:'')+'.json',JSON.stringify(out,null,1));log('fim',PART);
