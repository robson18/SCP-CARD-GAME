const E=require('../src/engine.js'),PL=require('./players.js');
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const ENG=['127','127','127','127','127','127','074','074','074','043','043','043','049','049','049','049','007','007','007','106'];
const ENG2=['127','127','127','127','127','074','074','074','043','043','043','049','049','049','007','007','007','682','096','3008'];
function run(cfg,fn,N=1500){let w=0;for(let g=0;g<N;g++){const S=E.create({seed:800000+g,first:g%2?'p':'e',profiles:{p:'player',e:cfg.prof},decks:cfg.deck?{e:cfg.deck}:undefined,hpBonus:cfg.bonus?{p:cfg.bonus}:undefined});E.start(S);const r=mul(g*13+5);let n=0;
 while(!S.winner&&n++<800){const a=S.active==='p'?fn(S,'p',r):E.aiChoose(S,'e');const res=E.dispatch(S,a);if(!res.ok)E.dispatch(S,{type:'END_TURN',side:S.active})}if(S.winner==='p')w++}return(w/N*100).toFixed(0)+'%'}
const C0={
 'Pesq: def':{prof:'defensive'},
 'Pesq: def +5PV':{prof:'defensive',bonus:5},
 'Pesq: def +10PV':{prof:'defensive',bonus:10},
 'Eng: agr (atual)':{prof:'aggressive',deck:ENG},
 'Eng: agr +5PV':{prof:'aggressive',deck:ENG,bonus:5},
 'Eng: def':{prof:'defensive',deck:ENG},
 'Eng: def +3PV':{prof:'defensive',deck:ENG,bonus:3},
 'Eng: agr deck2 +5':{prof:'aggressive',deck:ENG2,bonus:5},
};
const C={'Eng: agr +7PV':{prof:'aggressive',deck:ENG,bonus:7},'Eng: agr +8PV':{prof:'aggressive',deck:ENG,bonus:8}};
for(const[n,c]of Object.entries(C))console.log(n.padEnd(20),'novato',run(c,PL.novice),'casual',run(c,PL.casual),'experiente',run(c,PL.good));
