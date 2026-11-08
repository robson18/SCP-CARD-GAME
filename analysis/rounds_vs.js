// IA do modo rodadas contra estratégias simples de jogador (para achar jogadas que a IA não sabe enfrentar)
const E=require('../src/engine.js');const N=+process.argv[2]||1500;if(process.env.A)Object.assign(E.AIR,JSON.parse(process.env.A));
const DK=[['127','127','007','007','043','043','049','049','074','074','119','119','054','054','138','138','3008','3008','158','096'],['127','127','127','088','088','075','075','082','082','060','008','008','049','049','074','074','072','072','007','106'],['158','158','072','072','119','119','043','043','138','138','054','054','127','127','007','088','3008','074','049','106']];
const best=(S,side,key)=>{let b=null,bv=-1e9;for(const a of E.legalActions(S,side)){if(a.type!=='PLAY')continue;const pv=E.previewPlay(S,side,a);if(pv&&key(pv,a)>bv){bv=key(pv,a);b=a}}return b};
const ST={ia:(S,s)=>E.aiChoose(S,s),
 guloso:(S,s)=>best(S,s,pv=>pv.swing)||{type:'PASS',side:s},                                   // joga sempre a maior troca, nunca passa
 passa_r1:(S,s)=>S.round===1?{type:'PASS',side:s}:(best(S,s,pv=>pv.swing)||{type:'PASS',side:s}), // entrega a 1ª rodada e despeja nas outras
 sovina:(S,s)=>{const L=E.powerOf(S,s)-E.powerOf(S,s==='p'?'e':'p');if(L>0)return{type:'PASS',side:s};return best(S,s,(pv,a)=>pv.swing-3*E.DEFS[S.sides[s].hand.find(c=>c.uid===a.uid).def].cost)||{type:'PASS',side:s}}}; // passa assim que fica na frente
for(const [nm,fn] of Object.entries(ST)){let w=0;for(let g=0;g<N;g++){const S=E.create({seed:31+g,first:g%2?'p':'e',mode:'rounds',profiles:{p:'defensive',e:['defensive','aggressive','unstable'][(g/9|0)%3]},decks:{p:DK[g%3],e:DK[(g/3|0)%3]}});E.start(S);let k=0;
  while(!S.winner&&k++<400){const s=S.active;let a=S.phase==='mulligan'?E.aiChoose(S,s):s==='p'?fn(S,s):E.aiChoose(S,s);const r=E.dispatch(S,a);if(!r.ok)E.dispatch(S,{type:'PASS',side:s})}
  if(S.winner==='p')w++}console.log('jogador',nm.padEnd(9),'vence a IA em',(100*w/N).toFixed(0)+'%')}
