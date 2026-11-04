const E=require('../src/engine.js'),{smart2}=require('./smart.js');
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const C=E.COLLECTIBLE;function rdeck(r){const o=[];while(o.length<20){const c=C[Math.floor(r()*C.length)];if(o.filter(x=>x===c).length<3)o.push(c)}return o}
const rules=JSON.parse(process.argv[2]),label=process.argv[3],N=2500;Object.assign(E.RULES,rules);
let f=0,fm=0;for(let g=0;g<N;g++){const r=mul(g*3+1);const S=E.create({seed:9e6+g,first:g%2?'p':'e',profiles:{p:'aggressive',e:'aggressive'},decks:{p:rdeck(r),e:rdeck(r)}});S.fast=true;E.start(S);let n=0;
 while(!S.winner&&n++<800){const res=E.dispatch(S,smart2(S,S.active));if(!res.ok)E.dispatch(S,{type:'END_TURN',side:S.active})}if(S.winner===S.first)f++}
for(let g=0;g<1200;g++){const S=E.create({seed:9.5e6+g,first:g%2?'p':'e',profiles:{p:'aggressive',e:'aggressive'}});S.fast=true;E.start(S);let n=0;
 while(!S.winner&&n++<800){const res=E.dispatch(S,smart2(S,S.active));if(!res.ok)E.dispatch(S,{type:'END_TURN',side:S.active})}if(S.winner===S.first)fm++}
console.log(label.padEnd(34),'variados',(f/N*100).toFixed(1)+'%','espelho inicial',(fm/1200*100).toFixed(1)+'%');
