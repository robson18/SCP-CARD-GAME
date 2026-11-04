const E=require('../src/engine.js'),PL=require('./players.js');
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const PES=['127','127','007','007','043','043','049','049','074','074','119','119','054','054','138','138','3008','3008','158','096'];
const ENG=['127','127','127','088','088','075','075','082','082','060','008','008','049','049','074','074','072','072','007','106'];
const OLDENG=['127','127','127','127','127','127','074','074','074','043','043','043','049','049','049','049','007','007','007','106'];
function run(cfg,fn,N=1500){let w=0;for(let g=0;g<N;g++){const S=E.create({seed:810000+g,first:g%2?'p':'e',profiles:{p:'player',e:cfg.prof},decks:cfg.deck?{e:cfg.deck}:undefined,hpBonus:cfg.bonus?{p:cfg.bonus}:undefined});E.start(S);const r=mul(g*13+5);let n=0;
 while(!S.winner&&n++<800){const a=S.active==='p'?fn(S,'p',r):E.aiChoose(S,'e');const res=E.dispatch(S,a);if(!res.ok)E.dispatch(S,{type:'END_TURN',side:S.active})}if(S.winner==='p')w++}return(w/N*100).toFixed(0)+'%'}
const cfgs={'Pesquisadora antiga (DECK_TEST,+5)':{prof:'defensive',bonus:5},'Pesquisadora nova (+5)':{prof:'defensive',bonus:5,deck:PES},'Engenheiro antigo (+8)':{prof:'aggressive',bonus:8,deck:OLDENG},'Engenheiro novo (+8)':{prof:'aggressive',bonus:8,deck:ENG}};
//for(const[k,c]of Object.entries(cfgs))console.log(k.padEnd(36),'novato',run(c,PL.novice),'casual',run(c,PL.casual),'experiente',run(c,PL.good));
for(const b of[0,2,3])console.log('Pesq nova +'+b,'casual',run({prof:'defensive',bonus:b,deck:PES},PL.casual,1200),'novato',run({prof:'defensive',bonus:b,deck:PES},PL.novice,1200));
for(const b of[0,2,4])console.log('Eng novo +'+b,'casual',run({prof:'aggressive',bonus:b,deck:ENG},PL.casual,1200),'novato',run({prof:'aggressive',bonus:b,deck:ENG},PL.novice,1200));
