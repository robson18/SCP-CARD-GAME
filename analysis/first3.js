const E=require('../src/engine.js');
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const PROF=['defensive','aggressive','unstable'],NEW=['158','088','138','119','075','072','082','054','060','008'];
function deck(r,pool){const o=[];while(o.length<20){const c=pool[Math.floor(r()*pool.length)];if(o.filter(x=>x===c).length<3)o.push(c)}return o}
const N=2000;const pl={first:{},second:{}};let f=0;
for(let g=0;g<N;g++){const r=mul(g*7+1);const S=E.create({seed:700000+g,first:g%2?'p':'e',profiles:{p:PROF[g%3],e:PROF[Math.floor(g/3)%3]},decks:{p:deck(r,NEW),e:deck(r,NEW)}});E.start(S);let n=0;
 const tl=[];while(!S.winner&&n++<900){const s=S.active,a=E.aiChoose(S,s);if(a.type==='PLAY'){const d=S.sides[s].hand.find(c=>c.uid===a.uid).def;const k=s===S.first?'first':'second';const t=S.sides[s].turns;pl[k][t]=pl[k][t]||{n:0,pc:0};pl[k][t].n++;pl[k][t].pc+=E.DEFS[d].cost}E.dispatch(S,a)}
 if(S.winner===S.first)f++}
console.log((f/N*100).toFixed(1));for(const k of['first','second'])console.log(k,Object.entries(pl[k]).slice(0,8).map(([t,v])=>t+':'+(v.n/N).toFixed(2)+'c/'+(v.pc/N).toFixed(1)+'pc').join(' '));
