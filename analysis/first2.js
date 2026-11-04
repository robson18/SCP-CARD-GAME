const E=require('../src/engine.js');
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const PROF=['defensive','aggressive','unstable'],NEW=['158','088','138','119','075','072','082','054','060','008'];
function deck(r,pool){const o=[];while(o.length<20){const c=pool[Math.floor(r()*pool.length)];if(o.filter(x=>x===c).length<3)o.push(c)}return o}
const N=3000;const b={ot:{f:0,n:0},no:{f:0,n:0}};const reason={};const T=[];
for(let g=0;g<N;g++){const r=mul(g*7+1);const S=E.create({seed:700000+g,first:g%2?'p':'e',profiles:{p:PROF[g%3],e:PROF[Math.floor(g/3)%3]},decks:{p:deck(r,NEW),e:deck(r,NEW)}});E.start(S);let n=0,last=null;
 while(!S.winner&&n++<900){const a=E.aiChoose(S,S.active);const res=E.dispatch(S,a);for(const ev of res.events)if(ev.type==='PLAYER_DAMAGED')last=ev.reason}
 const ot=S.log.some(x=>x.type==='OVERTIME');const k=ot?'ot':'no';b[k].n++;if(S.winner===S.first)b[k].f++;reason[last]=(reason[last]||0)+1;T.push(S.turn/2)}
T.sort((a,b)=>a-b);console.log(JSON.stringify(b),reason,'mediana',T[N>>1]);
