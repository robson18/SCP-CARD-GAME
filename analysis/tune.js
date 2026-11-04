const E=require('../src/engine.js');
const PROF=['defensive','aggressive','unstable'];
function stats(N=3000){let first=0;const card={};const len=[];
 for(let g=0;g<N;g++){const S=E.create({seed:700000+g,first:g%2?'p':'e',profiles:{p:PROF[g%3],e:PROF[(g+1)%3]}});E.start(S);const pl={p:new Set(),e:new Set()};
  while(!S.winner){const a=E.aiChoose(S,S.active);if(a.type==='PLAY')pl[S.active].add(S.sides[S.active].hand.find(c=>c.uid===a.uid).def);E.dispatch(S,a)}
  if(S.winner===S.first)first++;len.push(S.turn/2);for(const s of['p','e'])for(const d of pl[s]){card[d]=card[d]||{w:0,n:0};card[d].n++;if(S.winner===s)card[d].w++}}
 len.sort((a,b)=>a-b);const f=d=>card[d]?((card[d].w/card[d].n*100).toFixed(0)+'%/'+(card[d].n/(2*N)*100).toFixed(0)+'%'):'-';
 return `1º ${(first/N*100).toFixed(0)}% med ${len[N>>1]} | 074 ${f('074')} 007 ${f('007')} 049 ${f('049')} 127 ${f('127')} 682 ${f('682')} 096 ${f('096')}`}
const keep=JSON.parse(JSON.stringify(E.DEFS));
const C=D=>{D['074'].cost=3;D['074'].atk=1;D['074'].hp=5;D['074'].risk=1;D['007'].atk=2};
const V={
 'combo':C,
 'combo + 049 4/3':D=>{C(D);D['049'].hp=3},
 'combo + 049 3/4':D=>{C(D);D['049'].atk=3},
};
for(const [n,f] of Object.entries(V)){f(E.DEFS);console.log(n.padEnd(18),stats());for(const k in keep)Object.assign(E.DEFS[k],keep[k])}
