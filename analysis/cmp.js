const E=require('../src/engine.js'),{smart,smart2}=require('./smart.js');
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const C=E.COLLECTIBLE;function rdeck(r){const o=[];while(o.length<20){const c=C[Math.floor(r()*C.length)];if(o.filter(x=>x===c).length<3)o.push(c)}return o}
function vs(A,B,N){let w=0,t0=Date.now();for(let g=0;g<N;g++){const r=mul(g+1);const d=rdeck(r);const S=E.create({seed:3e6+g,first:g%2?'p':'e',profiles:{p:'aggressive',e:'aggressive'},decks:{p:d,e:d}});S.fast=true;E.start(S);let n=0;
 while(!S.winner&&n++<600){const a=S.active==='p'?A(S,'p'):B(S,'e');const res=E.dispatch(S,a);if(!res.ok)E.dispatch(S,{type:'END_TURN',side:S.active})}if(S.winner==='p')w++}return[(w/N*100).toFixed(1)+'%',((Date.now()-t0)/N).toFixed(0)+'ms']}
console.log('smart2 × IA comum',vs(smart2,E.aiChoose,300));console.log('smart2 × smart',vs(smart2,smart,300));
