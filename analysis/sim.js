const E=require('../src/engine.js'),PL=require('./players.js'),fs=require('fs');
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const PROF=['defensive','aggressive','unstable'];
function play(opts){const S=E.create(opts.create);E.start(S);const r=mul(opts.seed*31+7);let g=0;const log={plays:{p:{},e:{}},breach:{p:0,e:0},seen001:false,turn001:null,used001:false};
 while(!S.winner&&g++<800){const side=S.active;let a;
  if(side==='p'&&opts.p)a=opts.p(S,side,r);else a=E.aiChoose(S,side);
  if(a.type==='PLAY'){const d=S.sides[side].hand.find(c=>c.uid===a.uid).def;log.plays[side][d]=(log.plays[side][d]||0)+1}
  const res=E.dispatch(S,a);if(!res.ok){a={type:'END_TURN',side};E.dispatch(S,a)}
  for(const ev of res.events||[]){if(ev.type==='BREACH_TRIGGERED')log.breach[ev.side]++;if(ev.type==='SCP001_MANIFEST'&&!log.seen001){log.seen001=true;log.turn001=S.sides.p.turns}if(ev.type==='SCP001_USED')log.used001=true}}
 return{S,log,turns:S.turn/2}}
const out={};
// ---------- 1. equilíbrio atual (IA×IA) ----------
{const N=6000;let first=0;const len=[],card={},cnt={},prof={};let breaches=0,overtime=0;
 for(let g=0;g<N;g++){const pp=PROF[g%3],pe=PROF[Math.floor(g/3)%3];const {S,log,turns}=play({seed:g,create:{seed:100000+g,first:g%2?'p':'e',profiles:{p:pp,e:pe}}});
  len.push(turns);if(S.winner===S.first)first++;breaches+=log.breach.p+log.breach.e;if(S.log.some(x=>x.type==='OVERTIME'))overtime++;
  const k=pp+'|'+pe;prof[k]=prof[k]||{w:0,n:0};prof[k].n++;if(S.winner==='p')prof[k].w++;
  for(const s of['p','e']){const won=S.winner===s;const all=new Set(E.DECK_TEST);
   for(const d of all){const n=log.plays[s][d]||0;const b=Math.min(n,3);cnt[d]=cnt[d]||[{w:0,n:0},{w:0,n:0},{w:0,n:0},{w:0,n:0}];cnt[d][b].n++;if(won)cnt[d][b].w++;
    card[d]=card[d]||{w:0,n:0,plays:0};if(n){card[d].n++;card[d].plays+=n;if(won)card[d].w++}}}}
 len.sort((a,b)=>a-b);const hist={};for(const t of len){const k=Math.floor(t);hist[k]=(hist[k]||0)+1}
 out.balance={N,firstWin:first/N,median:len[N>>1],p10:len[Math.floor(N*.1)],p90:len[Math.floor(N*.9)],hist,breachPerGame:breaches/N,overtimeRate:overtime/N,
  cards:Object.fromEntries(Object.entries(card).map(([d,v])=>[d,{wr:v.w/v.n,playedIn:v.n/(2*N),avgPlays:v.plays/v.n,cost:E.DEFS[d].cost,atk:E.DEFS[d].atk,hp:E.DEFS[d].hp,risk:E.DEFS[d].risk}])),
  byCount:Object.fromEntries(Object.entries(cnt).map(([d,a])=>[d,a.map(x=>({wr:x.n?x.w/x.n:null,n:x.n}))])),
  profiles:Object.fromEntries(Object.entries(prof).map(([k,v])=>[k,v.w/v.n]))}}
console.error('1 ok');
// ---------- 2. SCP-001 ----------
{const N=20000;let seen=0,used=0;const turnsTo=[];const lens=[];
 for(let g=0;g<N;g++){const {log,turns}=play({seed:g,create:{seed:300000+g,first:g%2?'p':'e',scp001Available:true,profiles:{p:'aggressive',e:PROF[g%3]}}});
  if(log.seen001){seen++;turnsTo.push(log.turn001)}if(log.used001)used++;lens.push(turns)}
 // operação = 6 duelos; 001 some depois de usado. Monte Carlo com a taxa por duelo observada + uso imediato
 const pDuel=seen/N;let ops=200000,opSeen=0;const which=[0,0,0,0,0,0];const r=mul(9);
 for(let i=0;i<ops;i++){for(let d=0;d<6;d++){if(r()<pDuel){opSeen++;which[d]++;break}}}
 // duelos até ver pela 1ª vez (geométrica)
 out.scp001={N,pDuel,usedRate:used/N,turnsTo:turnsTo.reduce((a,b)=>(a[b]=(a[b]||0)+1,a),{}),pOperation:opSeen/ops,expectedDuels:1/pDuel,
  pAnalytic:1-Math.pow(.99,lens.reduce((a,b)=>a+b,0)/N)}}
console.error('2 ok');
// ---------- 3. dificuldade (jogador × IA) ----------
{const N=1500;out.difficulty={};
 for(const [name,fn] of Object.entries({novato:PL.novice,casual:PL.casual,bom:PL.good}))for(const pe of PROF){let w=0,t=0;
  for(let g=0;g<N;g++){const {S,turns}=play({seed:g+7,p:fn,create:{seed:500000+g,first:g%2?'p':'e',profiles:{p:'player',e:pe}}});if(S.winner==='p')w++;t+=turns}
  out.difficulty[name+'|'+pe]={wr:w/N,turns:t/N}}}
console.error('3 ok');
fs.writeFileSync('results.json',JSON.stringify(out,null,1));
