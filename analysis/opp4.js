const E=require('../src/engine.js'),PL=require('./players.js');
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const PES=['127','127','007','007','043','043','049','049','074','074','119','119','054','054','138','138','3008','3008','158','096'];
const ENG=['127','127','127','088','088','075','075','082','082','060','008','008','049','049','074','074','072','072','007','106'];
function run(cfg,fn,N=1500){let w=0;for(let g=0;g<N;g++){const S=E.create({seed:810000+g,first:g%2?'p':'e',profiles:{p:'player',e:cfg.prof},decks:{e:cfg.deck},hpBonus:cfg.bonus?{p:cfg.bonus}:undefined});S.fast=true;E.start(S);const r=mul(g*13+5);let n=0;
 while(!S.winner&&n++<800){const a=S.active==='p'?fn(S,'p',r):E.aiChoose(S,'e');const res=E.dispatch(S,a);if(!res.ok)E.dispatch(S,{type:'END_TURN',side:S.active})}if(S.winner==='p')w++}return(w/N*100).toFixed(0)+'%'}
for(const b of [0,2,4]){console.log('bônus +'+b,'| Pesq: novato',run({prof:'defensive',deck:PES,bonus:b},PL.novice),'casual',run({prof:'defensive',deck:PES,bonus:b},PL.casual),'exp',run({prof:'defensive',deck:PES,bonus:b},PL.good),'| Eng: novato',run({prof:'aggressive',deck:ENG,bonus:b},PL.novice),'casual',run({prof:'aggressive',deck:ENG,bonus:b},PL.casual),'exp',run({prof:'aggressive',deck:ENG,bonus:b},PL.good))}
