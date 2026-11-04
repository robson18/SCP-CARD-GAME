// Fuzz do motor: IA×IA + jogador aleatório, checando invariantes a cada ação.
const E=require('../src/engine.js');const R=E.RULES;
const N=+process.argv[2]||3000,HEAVY=process.argv[3]==='heavy',MIX=process.argv[3]==='mix';
function mixDeck(sd){let a=sd>>>0||1;const r=()=>{a=(a*1664525+1013904223)>>>0;return a/4294967296};const C=E.COLLECTIBLE,out=[];while(out.length<20){const c=C[Math.floor(r()*C.length)];if(out.filter(x=>x===c).length<3)out.push(c)}return out}
const HD=['682','682','682','3008','3008','3008','096','096','096','106','106','049','049','043','043','127','127','007','074','074'];let fails=[],stats={games:0,actions:0,breaches:0,pocket:0,tokens:0,fatigue:0,turns:[],winP:0,stalls:0};
function rndPick(arr,r){return arr[Math.floor(r()*arr.length)]}
function check(S,prev,ctx){const errs=[];const ids=new Map();
 for(const s of['p','e']){const x=S.sides[s];
  if(x.hp<0||x.hp>R.HP+((S.hpBonus&&S.hpBonus[s])||0)+(s!==S.first?R.SECOND_HP:0))errs.push(`${s} hp fora: ${x.hp}`);
  if(x.pc<0||x.pc>x.pcMax)errs.push(`${s} pc ${x.pc}/${x.pcMax}`);
  if(x.pcMax>R.PC_CAP)errs.push(`${s} pcMax>${R.PC_CAP}`);
  if(x.rr<0||x.rr>R.RR_MAX)errs.push(`${s} rr ${x.rr}`);
  if(E.handCount(x)>R.HAND_MAX)errs.push(`${s} mão ${x.hand.length}`);
  if(x.field.length!==R.SLOTS)errs.push(`${s} field len`);
  const reg=(uid,where)=>{if(ids.has(uid))errs.push(`uid ${uid} duplicado: ${ids.get(uid)} e ${where}`);ids.set(uid,where)};
  x.deck.forEach(c=>reg(c.uid,s+'.deck'));x.hand.forEach(c=>reg(c.uid,s+'.hand'));x.discard.forEach(c=>reg(c.uid,s+'.discard'));
  x.field.forEach((u,i)=>{if(!u)return;reg(u.uid,s+'.field'+i);if(u.owner!==s)errs.push('owner errado');if(u.hp<=0)errs.push(`unidade morta em campo ${u.def} hp ${u.hp}`);if(u.hp>u.maxHp)errs.push(`hp>max ${u.def}`);if(u.atk<0)errs.push('atk<0');
   if(u.copied&&S.active!==s&&S.phase==='plan')errs.push('cópia do 043 vazou para o turno inimigo');});
  x.pocket.forEach(p=>reg(p.unit.uid,s+'.pocket'));
  x.field.forEach(u=>{if(!u)return;if(u.statuses.some(t=>t.type==='fury')&&u.def!=='096')errs.push('fúria fora do 096');
   if(u.statuses.filter(t=>t.type==='fury').length>1)errs.push('fúria duplicada');if(E.silenced(u)&&(u.copied||u.statuses.some(t=>t.type==='fury')))errs.push('silenciada com habilidade ativa '+u.def);if(u.statuses.some(t=>t.type==='silence'&&!t.round)&&!u.statuses.some(t=>t.type==='silence'&&!t.round&&(()=>{const f=E.findUnit(S,t.src);return f&&f.unit.def==='158'&&!E.silenced(f.unit)})()))errs.push('silêncio do 158 órfão');if(u.maxHp<1)errs.push('maxHp<1')});
  // conservação: cartas reais = 20 (fichas fora)
  if(x.deck.some(c=>c.def==='001')||x.discard.some(c=>c.def==='001'))errs.push('001 no baralho/descarte');
  const real=x.deck.length+x.hand.filter(c=>c.def!=='001').length+x.discard.length+x.field.filter(u=>u&&!E.DEFS[u.def].token&&!u.infected).length+x.pocket.filter(p=>!E.DEFS[p.unit.def].token&&!p.unit.infected).length;
  if(real!==R.DECK_SIZE)errs.push(`${s} conservação ${real}≠20`);}
 if(S.breaching)errs.push('breaching preso');
 if(S.winner&&S.phase!=='over')errs.push('vencedor sem fase over');
 if(!S.winner&&(S.sides.p.hp===0||S.sides.e.hp===0))errs.push('hp 0 sem vencedor');
 return errs}
const prof=['defensive','aggressive','unstable','random'];
for(let g=0;g<N;g++){const seed=1000+g,pp=prof[g%4],pe=prof[Math.floor(g/4)%3];
 const S=E.create({seed,first:g%2?'e':'p',profiles:{p:pp==='random'?'aggressive':pp,e:pe},decks:HEAVY?{p:HD,e:HD}:MIX?{p:mixDeck(seed),e:mixDeck(seed*31+7)}:undefined,scry:g%3===0?{p:true}:undefined});E.start(S);
 let r=(()=>{let a=seed*7+3;return()=>{a=(a*1103515245+12345)&0x7fffffff;return a/0x7fffffff}})();
 let n=0,err=null;
 while(!S.winner&&n<1500){let a;
  if(pp==='random'&&S.active==='p'){
   // também tenta ações inválidas de propósito
   if(r()<.15){const bad=[{type:'PLAY',uid:999999,slot:0},{type:'PLAY',uid:S.sides.p.hand[0]&&S.sides.p.hand[0].uid,slot:7},{type:'PROTOCOL'},{type:'PLAY',uid:S.sides.p.hand[0]&&S.sides.p.hand[0].uid,slot:0,targets:[1,2,3]},{type:'NOPE'},{type:'END_TURN',side:'e'}];
    const b=rndPick(bad,r);const before=JSON.stringify(E.snap(S));const res=E.dispatch(S,b);if(!res.ok&&JSON.stringify(E.snap(S))!==before){err='ação recusada alterou o estado: '+JSON.stringify(b);break}if(S.winner)break}
   a=rndPick(E.legalActions(S,'p'),r)}
  else a=E.aiChoose(S,S.active);
  const res=E.dispatch(S,a);stats.actions++;n++;
  if(!res.ok){err='ação legal recusada: '+res.reason+' '+JSON.stringify(a);break}
  for(const ev of res.events){if(ev.type==='BREACH_TRIGGERED')stats.breaches++;if(ev.type==='UNIT_SENT_TO_POCKET')stats.pocket++;if(ev.type==='TOKEN_CREATED')stats.tokens++;if(ev.type==='FATIGUE')stats.fatigue++;}
  const es=check(S);if(es.length){err=es.join(' | ')+' após '+JSON.stringify(a);break}}
 if(!S.winner&&!err){stats.stalls++;err='partida não terminou em 1500 ações'}
 stats.games++;stats.turns.push(S.turn/2);if(S.winner==='p')stats.winP++;
 if(err)fails.push({seed,pp,pe,first:g%2?'e':'p',err})}
stats.turns.sort((a,b)=>a-b);
console.log(JSON.stringify({games:stats.games,actions:stats.actions,breaches:stats.breaches,pocket:stats.pocket,tokens:stats.tokens,fatigue:stats.fatigue,stalls:stats.stalls,med:stats.turns[stats.turns.length>>1],p90:stats.turns[Math.floor(stats.turns.length*.9)],winP:(stats.winP/stats.games*100).toFixed(1)+'%'}));
const kinds={};for(const f of fails){const k=f.err.replace(/[0-9]+/g,'#').slice(0,90);(kinds[k]=kinds[k]||[]).push(f)}
for(const k in kinds)console.log(kinds[k].length+'×',kinds[k][0].err.slice(0,300),'| seed',kinds[k][0].seed,kinds[k][0].pp,kinds[k][0].pe,kinds[k][0].first);
