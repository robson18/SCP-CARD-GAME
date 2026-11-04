// Teste de 4, 5 e 6 colunas com o robô esperto dos dois lados. Uso: node cols.js <colunas>
const E=require('../src/engine.js'),{smart2}=require('./smart.js'),fs=require('fs');
const SL=+process.argv[2];E.RULES.SLOTS=SL;const HPV=+process.argv[3]||0;if(HPV)E.RULES.HP=HPV;
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const C=E.COLLECTIBLE;function rdeck(r){const o=[];while(o.length<20){const c=C[Math.floor(r()*C.length)];if(o.filter(x=>x===c).length<3)o.push(c)}return o}
function play(dp,de,seed,first){const S=E.create({seed,first,profiles:{p:'aggressive',e:'aggressive'},decks:{p:dp,e:de}});S.fast=true;E.start(S);let n=0;const st={face:0,unit:0,ot:0,fill:0,fillN:0,end:''};
 while(!S.winner&&n++<800){const s=S.active;const res=E.dispatch(S,smart2(S,s));const r2=res.ok?res:E.dispatch(S,{type:'END_TURN',side:s});
  for(const ev of r2.events){if(ev.type==='PLAYER_DAMAGED'){if(ev.reason==='attack')st.face+=ev.amount;if(ev.reason==='overtime')st.ot+=ev.amount;st.end=ev.reason}if(ev.type==='UNIT_DAMAGED')st.unit+=ev.amount;
   if(ev.type==='TURN_ENDED'){st.fill+=S.sides[ev.side].field.filter(Boolean).length;st.fillN++}}}
 return{S,st}}
const out={slots:SL};const t0=Date.now();
{const N=4000,inc={};let first=0,len=[],face=0,unit=0,ot=0,fill=0,fillN=0,end={};
 for(let g=0;g<N;g++){const r=mul(g*11+3),dp=rdeck(r),de=rdeck(r);const {S,st}=play(dp,de,4e6+g,g%2?'p':'e');if(S.winner===S.first)first++;len.push(S.turn/2);
  face+=st.face;unit+=st.unit;fill+=st.fill;fillN+=st.fillN;end[st.end]=(end[st.end]||0)+1;if(st.ot)ot++;
  for(const s of['p','e']){const dk=s==='p'?dp:de;for(const d of new Set(dk)){inc[d]=inc[d]||{w:0,n:0};inc[d].n++;if(S.winner===s)inc[d].w++}}}
 len.sort((a,b)=>a-b);
 out.random={N,first:first/N,median:len[N>>1],p10:len[Math.floor(N*.1)],p90:len[Math.floor(N*.9)],facePerGame:face/N,unitDmgPerGame:unit/N,overtime:ot/N,fill:fill/fillN,fillPct:fill/fillN/SL,endBy:end,
  cards:Object.fromEntries(C.map(d=>[d,inc[d].w/inc[d].n]))};console.error(SL,'aleatórios',((Date.now()-t0)/1000|0)+'s')}
{const A={Agressivo:['127','127','127','008','008','008','088','088','096','096','082','082','075','075','049','049','049','072','072','158'],
  Muralha:['054','054','054','3008','3008','3008','138','138','138','007','007','007','119','119','043','043','158','158','682','682'],
  Keter:['106','106','106','060','060','060','682','682','682','096','096','127','127','049','049','007','007','054','054','119'],
  Fichas:['074','074','074','088','088','088','008','008','008','3008','3008','043','043','127','127','007','007','049','049','158'],
  Controle:['158','158','072','072','072','119','119','119','106','106','049','049','049','054','054','3008','3008','127','127','682'],
  Inicial:E.DECK_TEST.slice()};const names=Object.keys(A),N=160,mat=[];
 for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++){let w=0;for(let g=0;g<N;g++){const {S}=play(A[names[i]],A[names[j]],8e6+g+i*1000+j*10,g%2?'p':'e');if(S.winner==='p')w++}mat.push({a:names[i],b:names[j],wr:w/N});mat.push({a:names[j],b:names[i],wr:1-w/N})}
 out.arch={names,mat};console.error(SL,'estilos',((Date.now()-t0)/1000|0)+'s')}
{const N=1500;let f=0;for(let g=0;g<N;g++){const {S}=play(E.DECK_TEST,E.DECK_TEST,9e6+g,g%2?'p':'e');if(S.winner===S.first)f++}out.mirrorFirst=f/N;console.error(SL,'espelho',((Date.now()-t0)/1000|0)+'s')}
fs.writeFileSync('cols_'+SL+(HPV?'_hp'+HPV:'')+'.json',JSON.stringify(out,null,1));
