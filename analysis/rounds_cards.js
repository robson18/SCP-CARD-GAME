// Modo rodadas: força dos baralhos (mesma IA) e das cartas (taxa de vitória de quem jogou a carta, comparada com a média)
const E=require('../src/engine.js');const N=+process.argv[2]||3000;
const D={adm:['158','158','072','072','119','119','043','043','138','138','054','054','127','127','007','088','3008','074','049','106'],
 eng:['127','127','127','088','088','075','075','082','082','060','008','008','049','049','074','074','072','072','007','106'],
 pes:['127','127','007','007','043','043','049','049','074','074','119','119','054','054','138','138','3008','3008','158','096']};
const C=E.COLLECTIBLE;const rnd=(()=>{let a=99;return()=>{a=(a*1103515245+12345)&0x7fffffff;return a/0x7fffffff}})();
const mix=()=>{const d=[];while(d.length<20){const c=C[Math.floor(rnd()*C.length)];if(d.filter(x=>x===c).length<2)d.push(c)}return d};
function play(dp,de,seed){const S=E.create({seed,first:seed%2?'p':'e',mode:'rounds',profiles:{p:'defensive',e:'defensive'},decks:{p:dp,e:de}});E.start(S);const pl={p:{},e:{}};let k=0;
 while(!S.winner&&k++<400){const s=S.active,a=E.aiChoose(S,s);const r=E.dispatch(S,a);if(!r.ok)E.dispatch(S,{type:'PASS',side:s});for(const ev of r.events||[])if(ev.type==='CARD_PLAYED')pl[ev.side][ev.def]=1}return{w:S.winner,pl}}
const ks=Object.keys(D);const m={};
for(const a of ks)for(const b of ks){if(a>=b)continue;let w=0;const n=N/6|0;for(let g=0;g<n;g++){const r=play(D[a],D[b],g+1);if(r.w==='p')w++}m[a+' × '+b]=(100*w/n).toFixed(0)+'%'}
console.log('baralhos (vitórias do 1º):',JSON.stringify(m));
const st={};for(let g=0;g<N;g++){const r=play(mix(),mix(),5000+g);for(const s of['p','e'])for(const c in r.pl[s]){st[c]=st[c]||[0,0];st[c][1]++;if(r.w===s)st[c][0]++}}
console.log('cartas (vitórias quando jogada):');console.log(Object.entries(st).sort((a,b)=>b[1][0]/b[1][1]-a[1][0]/a[1][1]).map(([c,v])=>`${c} ${E.DEFS[c].cost}PC ${E.DEFS[c].atk}/${E.DEFS[c].hp} ${(100*v[0]/v[1]).toFixed(0)}% (n=${v[1]})`).join('\n'));
