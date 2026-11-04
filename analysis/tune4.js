const E=require('../src/engine.js');
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const C=E.COLLECTIBLE,PROF=['defensive','aggressive','unstable'];
function rdeck(r){const o=[];while(o.length<20){const c=C[Math.floor(r()*C.length)];if(o.filter(x=>x===c).length<3)o.push(c)}return o}
function meta(N){const inc={};let f=0;for(let g=0;g<N;g++){const r=mul(g*7+1),dp=rdeck(r),de=rdeck(r);const S=E.create({seed:500000+g,first:g%2?'p':'e',profiles:{p:PROF[g%3],e:PROF[Math.floor(g/3)%3]},decks:{p:dp,e:de}});E.start(S);let n=0;
 while(!S.winner&&n++<900){const a=E.aiChoose(S,S.active);const res=E.dispatch(S,a);if(!res.ok)E.dispatch(S,{type:'END_TURN',side:S.active})}if(S.winner===S.first)f++;
 for(const s of['p','e']){const dk=s==='p'?dp:de;for(const d of new Set(dk)){inc[d]=inc[d]||{w:0,n:0};inc[d].n++;if(S.winner===s)inc[d].w++}}}
 const v=Object.fromEntries(C.map(d=>[d,inc[d].w/inc[d].n]));const xs=Object.values(v);return{v,min:Math.min(...xs),max:Math.max(...xs),first:f/N}}
const variants={depois:{}};
for(const[k,ch]of Object.entries(variants)){const bak={};for(const id in ch){bak[id]=Object.assign({},E.DEFS[id]);Object.assign(E.DEFS[id],ch[id])}
 const m=meta(8000);console.log(k.padEnd(36),'faixa',(m.min*100).toFixed(1),'-',(m.max*100).toFixed(1),'| 158',(m.v['158']*100).toFixed(1),'106',(m.v['106']*100).toFixed(1),'049',(m.v['049']*100).toFixed(1),'1º',(m.first*100).toFixed(1));
 for(const id in bak)Object.assign(E.DEFS[id],bak[id])}
