// Simulação do modo RODADAS (estilo Gwent): IA × IA. Uso: node analysis/rounds.js [N]
const E=require('../src/engine.js');const T=process.env.T?JSON.parse(process.env.T):{};Object.assign(E.RROUND,T);const PROF=['defensive','aggressive','unstable'];const N=+process.argv[2]||2000;
const OPP={adm:['158','158','072','072','119','119','043','043','138','138','054','054','127','127','007','088','3008','074','049','106'],
 eng:['127','127','127','088','088','075','075','082','082','060','008','008','049','049','074','074','072','072','007','106'],
 pes:['127','127','007','007','043','043','049','049','074','074','119','119','054','054','138','138','3008','3008','158','096']};
const DK=Object.values(OPP);
let first=0,three=0,comeback=0,lostR1=0,turns=0,rounds=0,cards=0,pcLeft=0,breach=0,ties=0,bad=0,margin=[],sweep=0;const pr={};
for(let g=0;g<N;g++){const pp=PROF[g%3],pe=PROF[(g/3|0)%3];
 const S=E.create({seed:777+g,first:g%2?'p':'e',mode:'rounds',profiles:{p:pp,e:pe},decks:{p:DK[g%3],e:DK[(g/3|0)%3]}});E.start(S);let k=0,r1=null,lastRound=0,tr=0;
 while(!S.winner&&k++<400){const side=S.active;const a=E.aiChoose(S,side);const r=E.dispatch(S,a);if(!r.ok){bad++;E.dispatch(S,{type:'PASS',side})}
  for(const ev of r.events||[]){if(ev.type==='ROUND_ENDED'){rounds++;if(!ev.winner)ties++;margin.push(Math.abs(ev.power.p-ev.power.e));if(ev.round===1)r1=ev.winner;pcLeft+=ev.snap.sides.p.pc+ev.snap.sides.e.pc}
   if(ev.type==='CARD_PLAYED')cards++;if(ev.type==='TURN_STARTED')turns++;if(ev.type==='BREACH_TRIGGERED')breach++}}
 if(!S.winner){bad++;continue}
 if(S.winner===S.first)first++;if(S.round>=3)three++;else sweep++;if(r1&&r1!==S.winner)comeback++;if(r1)lostR1++;
 const key=pp+'×'+pe;pr[key]=pr[key]||[0,0];pr[key][1]++;if(S.winner==='p')pr[key][0]++}
margin.sort((a,b)=>a-b);
const f=x=>(100*x).toFixed(0)+'%';
console.log('duelos',N,'| erros',bad);
console.log('quem começa vence',f(first/N),'| vão à 3ª rodada',f(three/N),'| quem perde a 1ª rodada e vira',f(comeback/lostR1),'| empates de rodada',f(ties/rounds));
console.log('por rodada: turnos',(turns/rounds).toFixed(1),'cartas',(cards/rounds).toFixed(1),'PC sobrando (2 lados)',(pcLeft/rounds).toFixed(1),'| diferença de poder: mediana',margin[margin.length>>1],'p90',margin[margin.length*.9|0],'| rupturas por duelo',(breach/N).toFixed(2));
console.log('perfil p×e (vitórias de p):',Object.entries(pr).map(([k,v])=>k+' '+f(v[0]/v[1])).join(' · '));
