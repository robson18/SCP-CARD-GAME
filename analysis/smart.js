// Robô "esperto" para testes de multiplayer: para cada jogada possível, simula o resto do turno + o combate
// e o início do turno inimigo, avalia o tabuleiro e escolhe a melhor. Não olha a mão do oponente.
const E=require('../src/engine.js');
const KV={incendiar:1.4,entra_banir:0,regeneracao:1.2,protecao:2,veneno:.8,drenar:.6,furia_x:.4,devastar:1,retaliacao:1.2,execucao:.6,cura:0,reforco:0,enfraquecer:0,silenciar:0};
function clone(S){const o=Object.assign({},S,{rnd:null,rnd001:null,log:[],evBuf:null});const c=JSON.parse(JSON.stringify(o));c.rnd=()=>.5;c.rnd001=()=>1;c.fast=true;return c}
function uval(u){const d=E.DEFS[u.def];let v=E.atkOf(u)*1.0+u.hp*.55;if(!E.silenced(u))for(const e of d.kw||[])v+=(KV[e.k]||0)*(e.n||1);
 const p=u.statuses.find(x=>x.type==='poison');if(p)v-=p.n*.6;if(u.sick)v-=.2;return v}
function evaluate(S,side){if(S.winner)return S.winner===side?1e4:-1e4;const o=E.other(side),me=S.sides[side],fo=S.sides[o];
 let v=(me.hp-fo.hp)*1.15;for(const u of me.field)if(u)v+=uval(u);for(const u of fo.field)if(u)v-=uval(u);
 for(const p of me.pocket)v+=uval(p.unit)*.5;for(const p of fo.pocket)v-=uval(p.unit)*.5;
 v+=E.handCount(me)*.9-E.handCount(fo)*.9;
 const rr=x=>x>=7?(x-6)*1.6:0;v-=rr(me.rr);v+=rr(fo.rr)*.5;
 // ameaça letal: dano que o meu campo causaria no próximo ataque contra campo vazio
 if(fo.hp<=8){let dmg=0;me.field.forEach((u,i)=>{if(u&&!fo.field[i])dmg+=E.atkOf(u)});if(dmg>=fo.hp)v+=8}
 if(me.hp<=8){let dmg=0;fo.field.forEach((u,i)=>{if(u&&!me.field[i])dmg+=E.atkOf(u)});if(dmg>=me.hp)v-=10}
 return v}
function finishTurn(c,side){let n=0;while(!c.winner&&c.active===side&&n++<20){const a=E.aiChoose(c,side);E.dispatch(c,a)}}
function smart(S,side){const acts=E.legalActions(S,side);if(acts.length<=1)return acts[0]||{type:'END_TURN',side};
 const prof=S.profiles[side];let best=null,bv=-1e9;
 for(const a of acts){const c=clone(S);c.profiles[side]='aggressive';const r=E.dispatch(c,a);if(!r.ok)continue;finishTurn(c,side);const v=evaluate(c,side)+(a.type==='END_TURN'?-.01:0);if(v>bv){bv=v;best=a}}
 return best||{type:'END_TURN',side}}
module.exports={smart,clone,evaluate};
// variante mais forte: também simula a resposta do oponente (IA comum) antes de avaliar
function smart2(S,side){const acts=E.legalActions(S,side);if(acts.length<=1)return acts[0]||{type:'END_TURN',side};
 let best=null,bv=-1e9;const o=E.other(side);
 for(const a of acts){const c=clone(S);c.profiles[side]='aggressive';c.profiles[o]='aggressive';const r=E.dispatch(c,a);if(!r.ok)continue;finishTurn(c,side);
  const v1=evaluate(c,side);finishTurn(c,o);const v=.4*v1+.6*evaluate(c,side)+(a.type==='END_TURN'?-.01:0);if(v>bv){bv=v;best=a}}
 return best||{type:'END_TURN',side}}
module.exports.smart2=smart2;
