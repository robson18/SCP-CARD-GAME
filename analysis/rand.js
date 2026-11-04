// Cenários aleatórios: ATQ e VIDA de 1 a 20 em cada uma das 9 cartas (habilidades mantidas)
const E=require('../src/engine.js'),fs=require('fs');
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const IDS=['127','007','106','074','043','049','682','3008','096'],keep=JSON.parse(JSON.stringify(E.DEFS)),PROF=['defensive','aggressive','unstable'];
const SC=+process.argv[2]||300,G=+process.argv[3]||160,MODE=process.argv[4]||'keep';
const scen=[],samples=[];let broken=0,stalls=0;
for(let s=0;s<SC;s++){const r=mul(7777+s);
 for(const id of IDS){const d=E.DEFS[id];d.atk=1+Math.floor(r()*20);d.hp=1+Math.floor(r()*20);if(MODE==='randcost')d.cost=1+Math.floor(r()*5)}
 const st={},len=[];let first=0,ot=0,faceDmg=0;
 for(let g=0;g<G;g++){const S=E.create({seed:900000+s*1000+g,first:g%2?'p':'e',profiles:{p:PROF[g%3],e:PROF[(g+1)%3]}});E.start(S);let n=0;const pl={p:new Set(),e:new Set()};
  while(!S.winner&&n++<900){const a=E.aiChoose(S,S.active);if(a.type==='PLAY')pl[S.active].add(S.sides[S.active].hand.find(c=>c.uid===a.uid).def);const res=E.dispatch(S,a);if(!res.ok){broken++;break}}
  if(!S.winner){stalls++;continue}
  len.push(S.turn/2);if(S.winner===S.first)first++;if(S.log.some(x=>x.type==='OVERTIME'))ot++;
  for(const side of['p','e'])for(const d of pl[side]){st[d]=st[d]||{w:0,n:0};st[d].n++;if(S.winner===side)st[d].w++}}
 len.sort((a,b)=>a-b);let maxWR=0,minWR=1;
 for(const id of IDS){const v=st[id];const d=E.DEFS[id];const wr=v&&v.n>=20?v.w/v.n:null;if(wr!=null){maxWR=Math.max(maxWR,wr);minWR=Math.min(minWR,wr)}
  samples.push({id,atk:d.atk,hp:d.hp,cost:d.cost,risk:d.risk,wr,play:v?v.n/(2*G):0})}
 const avgA=IDS.reduce((t,id)=>t+E.DEFS[id].atk,0)/9,avgH=IDS.reduce((t,id)=>t+E.DEFS[id].hp,0)/9;
 scen.push({s,median:len[len.length>>1],first:first/len.length,ot:ot/len.length,maxWR,minWR,avgA,avgH,spread:maxWR-minWR});
 for(const id of IDS)Object.assign(E.DEFS[id],keep[id])}
// regressão linear wr ~ a*atk + b*hp + c*cost + d*risk + k (amostras com dados)
const X=[],Y=[];for(const t of samples)if(t.wr!=null){X.push([1,t.atk,t.hp,t.cost,t.risk]);Y.push(t.wr)}
function ols(X,Y){const n=X[0].length,A=Array.from({length:n},()=>Array(n).fill(0)),b=Array(n).fill(0);
 for(let i=0;i<X.length;i++)for(let j=0;j<n;j++){b[j]+=X[i][j]*Y[i];for(let k=0;k<n;k++)A[j][k]+=X[i][j]*X[i][k]}
 for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];
  for(let r=0;r<n;r++)if(r!==i){const f=A[r][i]/A[i][i];for(let k=i;k<n;k++)A[r][k]-=f*A[i][k];b[r]-=f*b[i]}}return b.map((v,i)=>v/A[i][i])}
const coef=ols(X,Y);
// grade de ATQ×VIDA (faixas de 4) → vitória média quando jogada
const grid={};for(const t of samples)if(t.wr!=null){const k=Math.floor((t.atk-1)/4)+','+Math.floor((t.hp-1)/4);grid[k]=grid[k]||{s:0,n:0};grid[k].s+=t.wr;grid[k].n++}
const corr=(f)=>{const xs=scen.map(f),ys=scen.map(s=>s.median);const mx=xs.reduce((a,b)=>a+b)/xs.length,my=ys.reduce((a,b)=>a+b)/ys.length;let c=0,vx=0,vy=0;for(let i=0;i<xs.length;i++){c+=(xs[i]-mx)*(ys[i]-my);vx+=(xs[i]-mx)**2;vy+=(ys[i]-my)**2}return c/Math.sqrt(vx*vy)};
const res={SC,G,MODE,games:SC*G,broken,stalls,coef:{k:coef[0],atk:coef[1],hp:coef[2],cost:coef[3],risk:coef[4]},grid:Object.fromEntries(Object.entries(grid).map(([k,v])=>[k,v.s/v.n])),
 scen,corrLenAtk:corr(s=>s.avgA),corrLenHp:corr(s=>s.avgH),
 summary:{medLen:scen.map(s=>s.median).sort((a,b)=>a-b)[SC>>1],pctOT20:scen.filter(s=>s.ot>.2).length/SC,pctFirstOut:scen.filter(s=>s.first<.35||s.first>.65).length/SC,pctDominant:scen.filter(s=>s.maxWR>.65).length/SC}};
fs.writeFileSync('rand_'+MODE+'.json',JSON.stringify(res));
console.log(JSON.stringify({...res,scen:undefined,grid:undefined},null,1));
