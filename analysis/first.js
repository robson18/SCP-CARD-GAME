const E=require('../src/engine.js');
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const C=E.COLLECTIBLE,PROF=['defensive','aggressive','unstable'];
function deck(r,pool){const o=[];while(o.length<20){const c=pool[Math.floor(r()*pool.length)];if(o.filter(x=>x===c).length<3)o.push(c)}return o}
function run(label,N,mk,tweak){const save=Object.assign({},E.RULES);Object.assign(E.RULES,tweak||{});let f=0;
 for(let g=0;g<N;g++){const r=mul(g*7+1);const S=E.create({seed:700000+g,first:g%2?'p':'e',profiles:{p:PROF[g%3],e:PROF[Math.floor(g/3)%3]},decks:mk(r)});E.start(S);let n=0;
  while(!S.winner&&n++<900){const a=E.aiChoose(S,S.active);const res=E.dispatch(S,a);if(!res.ok)E.dispatch(S,{type:'END_TURN',side:S.active})}if(S.winner===S.first)f++}
 Object.assign(E.RULES,save);console.log(label.padEnd(40),(f/N*100).toFixed(1)+'%')}
const N=3000,OLD=['127','007','106','074','043','049','682','3008','096'],NEW=['158','088','138','119','075','072','082','054','060','008'];
run('DECK_TEST',N,()=>undefined);
run("mistos (19)",N,r=>({p:deck(r,C),e:deck(r,C)}));
//run('mistos só antigas',N,r=>({p:deck(r,OLD),e:deck(r,OLD)}));
run('mistos só novas',N,r=>({p:deck(r,NEW),e:deck(r,NEW)}));
//run('mistos (19) + 2º compra 1 extra',N,r=>({p:deck(r,C),e:deck(r,C)}),{SECOND_EXTRA_CARDS:1});
//run('mistos (19) 1º sem compra extra e PC-1',N,r=>({p:deck(r,C),e:deck(r,C)}),{});
//for(const x of NEW)run('novas sem '+x,1500,r=>({p:deck(r,NEW.filter(k=>k!==x)),e:deck(r,NEW.filter(k=>k!==x))}));
//for(const x of NEW)run('antigas + '+x,1500,r=>({p:deck(r,OLD.concat([x])),e:deck(r,OLD.concat([x]))}));
