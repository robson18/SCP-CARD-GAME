// Bateria completa de balanceamento (19 cartas). Uso: node bal4.js [escala]
const E=require('../src/engine.js'),PL=require('./players.js'),fs=require('fs');
const K=+process.argv[2]||1;
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const C=E.COLLECTIBLE,PROF=['defensive','aggressive','unstable'];
const OLD=['127','007','106','074','043','049','682','3008','096'],NEW=C.filter(k=>!OLD.includes(k));
function rdeck(r,pool){pool=pool||C;const o=[];while(o.length<20){const c=pool[Math.floor(r()*pool.length)];if(o.filter(x=>x===c).length<3)o.push(c)}return o}
function game(o){const S=E.create(o.create);E.start(S);const r=mul((o.seed||1)*31+7);let n=0;const plays={p:{},e:{}},ev={breach:0,ot:false};
 while(!S.winner&&n++<900){const s=S.active;let a=(s==='p'&&o.p)?o.p(S,s,r):E.aiChoose(S,s);
  if(a.type==='PLAY'){const c=S.sides[s].hand.find(c=>c.uid===a.uid);if(c)plays[s][c.def]=(plays[s][c.def]||0)+1}
  let res=E.dispatch(S,a);if(!res.ok)res=E.dispatch(S,{type:'END_TURN',side:s});for(const x of res.events){if(x.type==='BREACH_TRIGGERED')ev.breach++;if(x.type==='OVERTIME')ev.ot=true}}
 return{S,plays,ev,turns:S.turn/2}}
const out={};const T0=Date.now();const log=(...a)=>console.error(((Date.now()-T0)/1000).toFixed(0)+'s',...a);
// 1. meta geral com baralhos aleatórios
{const N=12000*K;let first=0,br=0,ot=0;const len=[],card={},inc={},cnt={},prof={};
 for(let g=0;g<N;g++){const r=mul(g*7+1),dp=rdeck(r),de=rdeck(r),pp=PROF[g%3],pe=PROF[Math.floor(g/3)%3];
  const {S,plays,ev,turns}=game({seed:g,create:{seed:500000+g,first:g%2?'p':'e',profiles:{p:pp,e:pe},decks:{p:dp,e:de}}});
  len.push(turns);if(S.winner===S.first)first++;br+=ev.breach;if(ev.ot)ot++;const pk=pp+'×'+pe;prof[pk]=prof[pk]||{w:0,n:0};prof[pk].n++;if(S.winner==='p')prof[pk].w++;
  for(const s of['p','e']){const won=S.winner===s,dk=s==='p'?dp:de;for(const d of new Set(dk)){const copies=dk.filter(x=>x===d).length;
   inc[d]=inc[d]||{w:0,n:0};inc[d].n++;if(won)inc[d].w++;cnt[d]=cnt[d]||{1:{w:0,n:0},2:{w:0,n:0},3:{w:0,n:0}};cnt[d][copies].n++;if(won)cnt[d][copies].w++;
   const k=plays[s][d]||0;card[d]=card[d]||{w:0,n:0,pl:0};if(k){card[d].n++;card[d].pl+=k;if(won)card[d].w++}}}}
 len.sort((a,b)=>a-b);const hist={};len.forEach(t=>{const k=Math.floor(t);hist[k]=(hist[k]||0)+1});
 out.meta={N,first:first/N,median:len[N>>1],p10:len[Math.floor(N*.1)],p90:len[Math.floor(N*.9)],breach:br/N,overtime:ot/N,hist,
  profiles:Object.fromEntries(Object.entries(prof).map(([k,v])=>[k,v.w/v.n])),
  cards:C.map(d=>({id:d,set:OLD.includes(d)?'antiga':'nova',rar:E.DEFS[d].rar,cost:E.DEFS[d].cost,atk:E.DEFS[d].atk,hp:E.DEFS[d].hp,risk:E.DEFS[d].risk,
   wrDeck:inc[d].w/inc[d].n,wrPlayed:card[d].w/card[d].n,playRate:card[d].n/inc[d].n,
   byCopies:[1,2,3].map(c=>cnt[d][c].n?cnt[d][c].w/cnt[d][c].n:null)}))};log('1 meta',(first/N*100).toFixed(1))}
// 2. lado que começa por conjunto de cartas
{const N=3000*K,res={};const pools={'Baralho inicial (fixo)':null,'Só cartas antigas':OLD,'Só cartas novas':NEW,'Todas as 19':C};
 for(const[k,pool]of Object.entries(pools)){let f=0;for(let g=0;g<N;g++){const r=mul(g*7+3);const d=pool?{p:rdeck(r,pool),e:rdeck(r,pool)}:undefined;
  const {S}=game({seed:g,create:{seed:700000+g,first:g%2?'p':'e',profiles:{p:PROF[g%3],e:PROF[Math.floor(g/3)%3]},decks:d}});if(S.winner===S.first)f++}res[k]=f/N}
 out.first=res;log('2 first',JSON.stringify(res))}
// 3. busca de deck dominante (escalada): parte de baralhos aleatórios e troca cartas enquanto melhora contra um campo de 40 baralhos aleatórios
{const r0=mul(99);const field=[];for(let i=0;i<40;i++)field.push(rdeck(r0));
 const score=(dk,n)=>{let w=0;for(let g=0;g<n;g++){const {S}=game({seed:g,create:{seed:900000+g,first:g%2?'p':'e',profiles:{p:'aggressive',e:PROF[g%3]},decks:{p:dk,e:field[g%field.length]}}});if(S.winner==='p')w++}return w/n};
 const best=[];for(let run=0;run<4;run++){const r=mul(1000+run);let dk=rdeck(r),sc=score(dk,240);
  for(let it=0;it<60*K;it++){const nd=dk.slice();nd[Math.floor(r()*20)]=C[Math.floor(r()*C.length)];if(nd.filter(x=>x===nd[0]).length>3)continue;const cnts={};if(nd.some(x=>(cnts[x]=(cnts[x]||0)+1)>3))continue;
   const s2=score(nd,240);if(s2>sc){dk=nd;sc=s2}}
  const fin=score(dk,1200);const comp={};dk.forEach(x=>comp[x]=(comp[x]||0)+1);best.push({wr:fin,deck:comp});log('3 busca',run,fin.toFixed(3),JSON.stringify(comp))}
 out.search=best;
 // baralho inicial no mesmo campo, para comparação
 out.searchBase=score(E.DECK_TEST,1200)}
// 4. dificuldade: jogador com baralho inicial e com baralho "melhorado" por pacotes
{const PES=['127','127','007','007','043','043','049','049','074','074','119','119','054','054','138','138','3008','3008','158','096'];
 const ENG=['127','127','127','088','088','075','075','082','082','060','008','008','049','049','074','074','072','072','007','106'];
 // simula abrir N pacotes e montar o deck "guloso": 3 cópias das melhores cartas (pelo WR no baralho medido acima) que o jogador tiver
 const wr=Object.fromEntries(out.meta.cards.map(c=>[c.id,c.wrDeck]));
 const W=[['c',58],['u',24],['r',13],['e',4],['l',1]],W5=[['r',75],['e',20],['l',5]];
 const roll=(w,r)=>{let t=r()*100;for(const[k,x]of w){if((t-=x)<0)return k}return w[0][0]};
 const packs=(n,r)=>{const o={};E.DECK_TEST.forEach(k=>o[k]=(o[k]||0)+1);for(let i=0;i<n;i++)for(let j=0;j<5;j++){const ra=roll(j<4?W:W5,r),p=C.filter(k=>E.DEFS[k].rar===ra);const k=p[Math.floor(r()*p.length)];o[k]=(o[k]||0)+1}return o};
 const build=o=>{const d=[];Object.keys(o).sort((a,b)=>wr[b]-wr[a]).forEach(k=>{for(let i=0;i<Math.min(3,o[k])&&d.length<20;i++)d.push(k)});return d};
 const run=(op,fn,deckFn,N)=>{let w=0;for(let g=0;g<N;g++){const r=mul(g*13+5);const dp=deckFn(r);const {S}=game({seed:g,p:fn,create:{seed:810000+g,first:g%2?'p':'e',profiles:{p:'player',e:op.prof},decks:{p:dp,e:op.deck},hpBonus:{p:op.bonus}}});if(S.winner==='p')w++}return w/N};
 const rows=[];const N=1500*K;
 for(const[on,op]of Object.entries({Pesquisadora:{prof:'defensive',deck:PES,bonus:2},Engenheiro:{prof:'aggressive',deck:ENG,bonus:2}}))
  for(const[dn,df]of Object.entries({'baralho inicial':()=>E.DECK_TEST,'após 5 pacotes':r=>build(packs(5,r)),'após 20 pacotes':r=>build(packs(20,r))}))
   for(const[jn,fn]of Object.entries({Novato:PL.novice,Casual:PL.casual,Experiente:PL.good}))rows.push({oponente:on,deck:dn,jogador:jn,wr:run(op,fn,df,N)});
 out.difficulty=rows;log('4 dificuldade')
 // 5. economia de pacotes: quantos pacotes até completar a coleção / até o primeiro lendário
 const M=4000;const done=[],leg=[],newPer=[];for(let s=0;s<M;s++){const r=mul(s+77);const have=new Set(E.DECK_TEST);let i=0,fl=null;while(have.size<C.length&&i<2000){i++;for(let j=0;j<5;j++){const ra=roll(j<4?W:W5,r),p=C.filter(k=>E.DEFS[k].rar===ra);const k=p[Math.floor(r()*p.length)];if(ra==='l'&&fl==null)fl=i;have.add(k)}if(s<1000&&i<=30)newPer[i]=(newPer[i]||0)+have.size}done.push(i);leg.push(fl==null?i:fl)}
 done.sort((a,b)=>a-b);leg.sort((a,b)=>a-b);
 out.economy={complete:{median:done[M>>1],p10:done[Math.floor(M*.1)],p90:done[Math.floor(M*.9)]},legendary:{median:leg[M>>1],p90:leg[Math.floor(M*.9)]},curve:newPer.slice(1).map((v,i)=>({packs:i+1,have:v/1000}))};log('5 economia')}
// 6. SCP-001 (inalterado, conferência)
{const N=8000*K;let seen=0;for(let g=0;g<N;g++){const r=mul(g);const {S}=game({seed:g,create:{seed:300000+g,first:g%2?'p':'e',scp001Available:true,profiles:{p:'aggressive',e:PROF[g%3]},decks:{p:rdeck(r),e:rdeck(r)}}});if(S.scp001.manifested)seen++}
 out.scp001={perDuel:seen/N,perOperation:1-Math.pow(1-seen/N,6)};log('6 001')}
fs.writeFileSync('bal4.json',JSON.stringify(out,null,1));log('fim');
