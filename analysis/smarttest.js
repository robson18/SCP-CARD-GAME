const E=require('../src/engine.js'),{smart}=require('./smart.js');
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const C=E.COLLECTIBLE;function rdeck(r){const o=[];while(o.length<20){const c=C[Math.floor(r()*C.length)];if(o.filter(x=>x===c).length<3)o.push(c)}return o}
const N=+process.argv[2]||300;let w=0,t0=Date.now(),first=0;
for(let g=0;g<N;g++){const r=mul(g+1);const d1=rdeck(r);const S=E.create({seed:1e6+g,first:g%2?'p':'e',profiles:{p:'aggressive',e:'aggressive'},decks:{p:d1,e:d1}});S.fast=true;E.start(S);let n=0;
 while(!S.winner&&n++<600){const a=S.active==='p'?smart(S,'p'):E.aiChoose(S,'e');const res=E.dispatch(S,a);if(!res.ok)E.dispatch(S,{type:'END_TURN',side:S.active})}if(S.winner==='p')w++}
console.log('esperto × IA comum (mesmo baralho):',(w/N*100).toFixed(1)+'%','ms/partida',((Date.now()-t0)/N).toFixed(0));
w=0;t0=Date.now();for(let g=0;g<N;g++){const r=mul(g+9);const S=E.create({seed:2e6+g,first:g%2?'p':'e',profiles:{p:'aggressive',e:'aggressive'},decks:{p:rdeck(r),e:rdeck(r)}});S.fast=true;E.start(S);let n=0;
 while(!S.winner&&n++<600){const a=smart(S,S.active);const res=E.dispatch(S,a);if(!res.ok)E.dispatch(S,{type:'END_TURN',side:S.active})}if(S.winner===S.first)first++}
console.log('esperto × esperto: quem começa vence',(first/N*100).toFixed(1)+'%','ms/partida',((Date.now()-t0)/N).toFixed(0));
