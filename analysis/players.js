// Modelos de jogador humano para estimar dificuldade
const E=require('../src/engine.js');
function pick(a,r){return a[Math.floor(r()*a.length)]}
// novato: joga qualquer carta que der, em coluna aleatória; nunca usa protocolo; às vezes encerra cedo
function novice(S,side,r){const L=E.legalActions(S,side).filter(a=>a.type!=='PROTOCOL');const plays=L.filter(a=>a.type==='PLAY'||a.type==='USE_001');
 if(plays.length&&r()<.85)return pick(plays,r);return{type:'END_TURN',side}}
// casual: prefere a carta mais cara que cabe; coloca em frente a inimigos às vezes; usa protocolo só com RR>=8; ignora o risco 25% das vezes
function casual(S,side,r){const L=E.legalActions(S,side);if(L.some(a=>a.type==='USE_001'))return L.find(a=>a.type==='USE_001');
 const me=S.sides[side];if(me.rr>=8&&L.some(a=>a.type==='PROTOCOL')&&r()<.7)return{type:'PROTOCOL',side};
 const plays=L.filter(a=>a.type==='PLAY');if(!plays.length||r()<.08)return{type:'END_TURN',side};
 const D=E.DEFS,foe=S.sides[E.other(side)];
 const careRisk=r()>.25;
 let best=null,bs=-1e9;for(const a of plays){const c=me.hand.find(x=>x.uid===a.uid),d=D[c.def];let s=d.cost*2+d.atk+d.hp*.5+r()*4;
  if(careRisk&&me.rr+d.risk>=10)s-=20;if(foe.field[a.slot]&&r()<.5)s+=3;if(s>bs){bs=s;best=a}}return best}
// bom: a própria IA agressiva
function good(S,side){S.profiles[side]='aggressive';return E.aiChoose(S,side)}
module.exports={novice,casual,good};
