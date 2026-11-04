const E=require('../src/engine.js'),PL=require('./players.js'),fs=require('fs');
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const ENG=['127','127','127','127','127','127','074','074','074','043','043','043','049','049','049','049','007','007','007','106'];
function run(cfg,fn,N=1500){let w=0;for(let g=0;g<N;g++){const S=E.create({seed:810000+g,first:g%2?'p':'e',profiles:{p:'player',e:cfg.prof==='random'?['defensive','aggressive','unstable'][g%3]:cfg.prof},decks:cfg.deck?{e:cfg.deck}:undefined,hpBonus:cfg.bonus?{p:cfg.bonus}:undefined});E.start(S);const r=mul(g*13+5);let n=0;
 while(!S.winner&&n++<800){const a=S.active==='p'?fn(S,'p',r):E.aiChoose(S,'e');const res=E.dispatch(S,a);if(!res.ok)E.dispatch(S,{type:'END_TURN',side:S.active})}if(S.winner==='p')w++}return+(w/N).toFixed(4)}
const rows=[];for(const[op,cfg]of Object.entries({'Pesquisadora (antes)':{prof:'random'},'Pesquisadora (agora)':{prof:'defensive',bonus:5},'Engenheiro (antes)':{prof:'aggressive',deck:ENG},'Engenheiro (agora)':{prof:'aggressive',deck:ENG,bonus:8}}))
 for(const[j,fn]of Object.entries({Novato:PL.novice,Casual:PL.casual,Experiente:PL.good}))rows.push({oponente:op,jogador:j,vitoria:run(cfg,fn)});
fs.writeFileSync('ds_oponentes.json',JSON.stringify(rows));console.log(rows.map(r=>r.oponente+' '+r.jogador+' '+(r.vitoria*100).toFixed(0)).join('\n'));
