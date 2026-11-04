// Balanceamento do lote 3: IA×IA com baralhos aleatórios de todas as 19 cartas + dificuldade dos oponentes com os baralhos novos
const E=require('../src/engine.js'),PL=require('./players.js'),fs=require('fs');
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const C=E.COLLECTIBLE,PROF=['defensive','aggressive','unstable'];
function deck(r){const o=[];while(o.length<20){const c=C[Math.floor(r()*C.length)];if(o.filter(x=>x===c).length<3)o.push(c)}return o}
const N=+process.argv[2]||8000;const card={},inc={};let first=0,len=[],br=0;
for(let g=0;g<N;g++){const r=mul(g*7+1),dp=deck(r),de=deck(r);const S=E.create({seed:500000+g,first:g%2?'p':'e',profiles:{p:PROF[g%3],e:PROF[Math.floor(g/3)%3]},decks:{p:dp,e:de}});E.start(S);
 const plays={p:{},e:{}};let n=0;
 while(!S.winner&&n++<900){const side=S.active,a=E.aiChoose(S,side);if(a.type==='PLAY'){const d=S.sides[side].hand.find(c=>c.uid===a.uid).def;plays[side][d]=(plays[side][d]||0)+1}const res=E.dispatch(S,a);if(!res.ok)E.dispatch(S,{type:'END_TURN',side});for(const ev of res.events||[])if(ev.type==='BREACH_TRIGGERED')br++}
 len.push(S.turn/2);if(S.winner===S.first)first++;
 for(const s of['p','e']){const won=S.winner===s,dk=s==='p'?dp:de;for(const d of new Set(dk)){inc[d]=inc[d]||{w:0,n:0};inc[d].n++;if(won)inc[d].w++;const k=plays[s][d]||0;card[d]=card[d]||{w:0,n:0,pl:0};if(k){card[d].n++;card[d].pl+=k;if(won)card[d].w++}}}}
len.sort((a,b)=>a-b);
const rows=C.map(d=>({d,cost:E.DEFS[d].cost,atk:E.DEFS[d].atk,hp:E.DEFS[d].hp,wrPlayed:+(card[d].w/card[d].n).toFixed(3),wrInDeck:+(inc[d].w/inc[d].n).toFixed(3),playRate:+(card[d].n/inc[d].n).toFixed(2)})).sort((a,b)=>b.wrPlayed-a.wrPlayed);
console.log('jogos',N,'1º vence',(first/N*100).toFixed(1)+'%','mediana',len[N>>1],'p90',len[Math.floor(N*.9)],'rupturas/jogo',(br/N).toFixed(2));
for(const r of rows)console.log(r.d.padEnd(5),String(r.cost),`${r.atk}/${r.hp}`.padEnd(6),'WR jogada',(r.wrPlayed*100).toFixed(1).padStart(5),'WR no baralho',(r.wrInDeck*100).toFixed(1).padStart(5),'jogada em',(r.playRate*100).toFixed(0)+'%');
fs.writeFileSync('bal3.json',JSON.stringify({rows,first:first/N,median:len[N>>1]}));
