/* ====================== EFEITOS VIVOS DO MAPA (árvores, cachoeira, nuvens) ====================== */
const MapFX=(function(){
const W=1672,H=941,$c=id=>document.getElementById(id);
const load=src=>{const i=new Image();i.src=src;return i};
const IM={trees:load('@@A:map_trees.png@@'),water:load('@@A:map_water.png@@'),wf:load('@@A:map_wf.png@@')};
/* --- árvores: WebGL, a copa balança com ondas de vento --- */
let nV=0,gl=null,uT=null,tex=null,treesOK=false;
function initTrees(){
 const c=$c('fxTrees');gl=c.getContext('webgl',{premultipliedAlpha:true,alpha:true});if(!gl)return;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o};
 const p=gl.createProgram();
 gl.attachShader(p,sh(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}'));
 gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec2 v;uniform sampler2D s;uniform float t;
  void main(){float gust=sin(t*.7+v.x*5.0+v.y*2.0)*.5+.5;
   float w=sin(t*1.7+v.x*58.0+v.y*9.0)*.65+sin(t*2.9+v.x*131.0-v.y*14.0)*.35;
   float lay=.55+.45*sin(v.y*170.0+t*2.2);
   vec2 o=vec2(w*(1.1+gust*1.5)*lay/1672.0,sin(t*2.1+v.x*77.0)*.5/941.0);
   vec4 c=texture2D(s,v-o);gl_FragColor=vec4(c.rgb*c.a,c.a);}`));
 gl.linkProgram(p);gl.useProgram(p);
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);// só os blocos que têm árvore entram no desenho (o resto da tela não custa nada)
 const T=44,GX=W/T,GY=Math.ceil(H/T),tc=document.createElement('canvas');tc.width=W;tc.height=H;const tx=tc.getContext('2d',{willReadFrequently:true});tx.drawImage(IM.trees,0,0,W,H);const D=tx.getImageData(0,0,W,H).data,V=[];
 for(let j=0;j<GY;j++)for(let i=0;i<GX;i++){let on=false;const x0=i*T,y0=j*T,x1=Math.min(W,x0+T),y1=Math.min(H,y0+T);
  for(let y=Math.max(0,y0-4);y<Math.min(H,y1+4)&&!on;y+=2)for(let x=Math.max(0,x0-4);x<Math.min(W,x1+4);x+=2)if(D[(y*W+x)*4+3]>8){on=true;break}
  if(!on)continue;const l=x0/W*2-1,r=x1/W*2-1,t=1-y0/H*2,b=1-y1/H*2;V.push(l,b,r,b,l,t,l,t,r,b,r,t)}
 nV=V.length/2;gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 uT=gl.getUniformLocation(p,'t');tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,IM.trees);
 for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);treesOK=true}
function drawTrees(t){if(!treesOK)return;gl.viewport(0,0,gl.canvas.width,gl.canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(uT,t);gl.drawArrays(gl.TRIANGLES,0,nV)}

/* --- água: cachoeira, ondas e brilhos --- */
const RA={x:1245,y:630,w:240,h:240},RB={x:640,y:820,w:370,h:121};
const wA=document.createElement('canvas');wA.width=RA.w;wA.height=RA.h;const wAc=wA.getContext('2d');
const wB=document.createElement('canvas');wB.width=RB.w;wB.height=RB.h;const wBc=wB.getContext('2d');
let sparks=null;
function pickSparks(){ // pontos de brilho sobre os pixels de água
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(IM.water,0,0);
 const out=[];for(const R of[RA,RB]){const d=x.getImageData(R.x,R.y,R.w,R.h).data,pts=[];
  for(let j=0;j<R.h;j+=2)for(let i=0;i<R.w;i+=2)if(d[(j*R.w+i)*4+3]>128)pts.push([i,j]);
  const n=Math.min(pts.length,R===RA?120:70);const sel=[];for(let k=0;k<n;k++){const q=pts[Math.floor(Math.random()*pts.length)];sel.push({x:q[0],y:q[1],p:Math.random()*6.28,s:.8+Math.random()*1.8})}out.push(sel)}
 sparks=out}
function drawWater(t){
 // região A: cachoeira + poço
 const x=wAc;x.globalCompositeOperation='source-over';x.clearRect(0,0,RA.w,RA.h);
 // riscos descendo (cachoeira)
 for(let i=0;i<46;i++){const px=85+((i*37)%135),sp=70+((i*53)%60),ph=(i*29)%100,len=10+(i*7)%18;
  const yy=((t*sp+ph*3)%(RA.h+len*2))-len;x.fillStyle=i%3?'rgba(214,240,255,.75)':'rgba(120,190,235,.7)';x.fillRect(px,yy,2,len)}
 x.fillStyle='rgba(235,248,255,.5)';for(let i=0;i<22;i++){const px=90+((i*61)%130),yy=((t*110+i*47)%(RA.h));x.fillRect(px,yy,3,3)}
 // anéis na base da queda
 for(let k=0;k<3;k++){const ph=((t*.55+k/3)%1),rx=14+ph*70,ry=3+ph*14;x.strokeStyle=`rgba(210,238,255,${(1-ph)*.55})`;x.lineWidth=2;x.beginPath();x.ellipse(155,190,rx,ry,0,0,6.283);x.stroke()}
 // espuma pulsando
 x.fillStyle=`rgba(240,250,255,${.45+.25*Math.sin(t*6)})`;for(let i=0;i<8;i++)x.fillRect(130+i*7+Math.sin(t*5+i)*2,184+Math.sin(t*4+i*2)*2,4,3);
 for(const s of sparks[0]){const a=Math.sin(t*s.s+s.p);if(a>.55){x.fillStyle=`rgba(225,245,255,${(a-.5)*1.6})`;x.fillRect(s.x,s.y,3,2)}}
 x.globalCompositeOperation='destination-in';x.drawImage(IM.water,RA.x,RA.y,RA.w,RA.h,0,0,RA.w,RA.h);
 // cachoeira usa máscara própria (inclui faixa estreita)
 x.globalCompositeOperation='source-over';
 const out=$c('fxWater').getContext('2d');out.clearRect(RA.x,RA.y,RA.w,RA.h);out.drawImage(wA,RA.x,RA.y);
 // região B: brilhos no rio
 const y=wBc;y.globalCompositeOperation='source-over';y.clearRect(0,0,RB.w,RB.h);
 for(const s of sparks[1]){const a=Math.sin(t*s.s+s.p);if(a>.6){y.fillStyle=`rgba(190,225,255,${(a-.55)*1.4})`;y.fillRect(s.x,s.y,3,2)}}
 y.globalCompositeOperation='destination-in';y.drawImage(IM.water,RB.x,RB.y,RB.w,RB.h,0,0,RB.w,RB.h);
 out.clearRect(RB.x,RB.y,RB.w,RB.h);out.drawImage(wB,RB.x,RB.y)}

/* --- névoa e nuvens: volume iluminado pela lua, borda pontilhada; cada uma é uma camada que só desliza (nada é redesenhado) --- */
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function cloudSprite(seed){const w=150,h=58,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),img=x.createImageData(w,h);
 const hsh=(i,j)=>{let n=(i*374761393+j*668265263+seed*1442695041)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296};
 const ns=(a,b)=>{const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,s=u*u*(3-2*u),t=v*v*(3-2*v);return(hsh(i,j)*(1-s)+hsh(i+1,j)*s)*(1-t)+(hsh(i,j+1)*(1-s)+hsh(i+1,j+1)*s)*t};
 const f=(a,b)=>ns(a/22,b/12)*.55+ns(a/10+9,b/6)*.3+ns(a/5+31,b/3.4)*.15;
 const den=(a,b)=>{const p=(a/w-.5)*2,q=(b/h-.56)*2;return f(a,b)+.34-Math.pow(p*p*.95+q*q*1.05,1.1)*.75};
 const P=[[52,58,80],[78,86,112],[112,121,148],[150,160,184],[192,200,216]];
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const d=den(i,j),b=(BAY[(j&3)*4+(i&3)]+.5)/16,al=(d-.42)/.3;if(al<=b*.75)continue;
  const lit=(d-den(i-3,j-5))*2.6+.42+(1-j/h)*.32,l=Math.max(0,Math.min(4,Math.floor(lit*4+b)));const k=(j*w+i)*4;
  img.data[k]=P[l][0];img.data[k+1]=P[l][1];img.data[k+2]=P[l][2];img.data[k+3]=al>.85?235:165}
 x.putImageData(img,0,0);return c}
function initClouds(){const box=$c('fxCloud'),S=[11,47,83,129].map(cloudSprite),SH=S.map(s=>{const c=document.createElement('canvas');c.width=s.width;c.height=s.height;const q=c.getContext('2d');q.drawImage(s,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#04060c';q.fillRect(0,0,c.width,c.height);return c});
 const mk=(src,k,x,y,op,dur,fl)=>{const c=document.createElement('canvas');c.width=src.width;c.height=src.height;c.getContext('2d').drawImage(src,0,0);c.style.cssText=`width:${src.width*k}px;height:${src.height*k}px;top:${y}px;opacity:${op}`;box.appendChild(c);
  const a=c.animate([{transform:`translate3d(${-src.width*k-20}px,0,0) scaleX(${fl})`},{transform:`translate3d(${W+20}px,${x}px,0) scaleX(${fl})`}],{duration:dur*1000,iterations:Infinity});a.currentTime=Math.random()*dur*1000;return a};
 // faixas: em cima e embaixo (montanhas e floresta) mais densas; no miolo, só um véu fino
 const L=[[-60,.62,3],[-20,.5,3],[20,.42,2],[700,.42,2],[770,.62,3],[815,.6,3],[240,.13,3],[470,.12,3]];
 L.forEach(([y,op,k],i)=>{const n=i%4,dur=95+i*13,fl=i%2?-1:1,a=mk(S[n],k,14,y,op,dur,fl);if(k===3&&i<6){const s=mk(SH[n],k,14,y+46,.2,dur,fl);s.currentTime=a.currentTime}})}

/* --- vida no Site: guardas em ronda e o helicóptero que pousa no heliponto --- */
function heliArt(rot){const c=document.createElement('canvas');c.width=70;c.height=36;const x=c.getContext('2d'),R=(col,...r)=>{x.fillStyle=col;for(let i=0;i<r.length;i+=4)x.fillRect(r[i],r[i+1],r[i+2],r[i+3])};
 // contorno, cauda, corpo
 R('#07080c',36,14,27,7,59,7,8,14,11,12,28,17,8,15,34,12,14,10,20,3);R('#3a4250',37,15,23,4,60,8,5,11);R('#252b36',37,18,23,2,62,14,3,5);
 R('#4a5464',14,13,24,4,12,16,28,4);R('#363e4c',11,19,29,4);R('#232934',12,23,27,4,15,27,20,1);R('#6b788c',15,12,18,1);
 R('#0d2a38',10,15,10,7);R('#2f8aa6',11,16,8,5);R('#9fe6f2',12,16,3,1,11,17,2,1);R('#174a5e',11,20,8,1);
 R('#b4322c',22,21,18,1,60,10,5,2);R('#0b0d12',22,14,6,6,30,14,5,6);R('#d9dde2',32,15,2,1,31,16,1,2,34,16,1,2,32,18,2,1);R('#4e94a8',23,15,4,3);
 R('#07080c',14,30,26,2,17,28,2,3,33,28,2,3);R('#5a6474',14,30,25,1);R('#07080c',23,7,4,4);
 for(const q of[[8,14,3,2],[8,25,3,3],[10,12,2,1],[39,14,2,1],[39,26,3,1]])x.clearRect(...q);R('#07080c',10,14,1,1,10,25,1,1);
 x.globalAlpha=.85;if(rot===0)R('#aab4c2',0,6,50,1);else if(rot===1)R('#8a94a4',10,6,30,1);else R('#c8d0da',19,5,12,2);
 x.globalAlpha=.25;R('#dfe8f2',0,5,50,1);x.globalAlpha=1;R('#c8d0da',rot?62:59,rot?5:9,rot?1:8,rot?8:1);return c}
function initLife(){const N=window.MAPN,box=$c('mapLife');if(!N||!box)return;
 // guardas de boné (o mesmo desenho dos funcionários), pequenos, seguindo as ruas do mapa
 const FW=27,FH=53,G=[];const keys=Object.keys(N.nodes).filter(k=>N.adj[k].length>1);
 for(let i=0;i<4;i++){const n=keys[Math.floor((i+.5)*keys.length/4)],el=document.createElement('div'),sh=document.createElement('i');el.className='mg';el.style.cssText=`width:${FW}px;height:${FH}px`;box.append(sh,el);G.push({n,el,sh,e:null,x:N.nodes[n][0],y:N.nodes[n][1],wait:i*1.5,face:'down',ph:i*777})}
 const near=(w,x,y)=>Math.hypot(x-N.P.x,y-N.P.y)<34&&Math.hypot(x-N.P.x,y-N.P.y)<Math.hypot(w.x-N.P.x,w.y-N.P.y);
 // helicóptero
 const h=document.createElement('div');h.className='heli';const F=[0,1,2].map(heliArt);F.forEach(f=>h.appendChild(f));const li=document.createElement('b');h.appendChild(li);const hs=document.createElement('i');hs.className='hsh';box.append(hs,h);
 const PAD=[1046,708];let ht=-9,lf=-1;const es=v=>v*v*(3-2*v);
 // fases (s): chega 0–7 · desce 7–10 · no chão 10–22 · sobe 22–25 · vai embora 25–32 · volta depois de 60
 function heli(dt,ms){ht+=dt;if(ht>60)ht=0;const on=ht>=0&&ht<32;if(on!==h._on){h.style.display=hs.style.display=on?'block':'none';h._on=on}if(!on)return;
  let x=PAD[0],y=PAD[1],alt=0,tilt=0,rpm=1;
  if(ht<7){const q=1-Math.pow(1-ht/7,2.2);x=1800+(PAD[0]-1800)*q;y=560+(PAD[1]-560)*q;alt=95;tilt=-7*(1-q)}
  else if(ht<10)alt=95*(1-es((ht-7)/3));
  else if(ht<22)rpm=ht<13?1-(ht-10)/3*.85:ht>19?.15+(ht-19)/3*.85:.15;
  else if(ht<25)alt=95*es((ht-22)/3);
  else{const q=Math.pow((ht-25)/7,1.9);x=PAD[0]+(-260-PAD[0])*q;y=PAD[1]-330*q;alt=95+30*q;tilt=-8*Math.min(1,(ht-25)/1.5)}
  const hov=alt>3?Math.sin(ms/420)*2.2:0;
  h.style.transform=`translate3d(${(x-70).toFixed(1)}px,${(y-62-alt+hov).toFixed(1)}px,0) rotate(${tilt.toFixed(2)}deg)`;
  const s=1-alt/260;hs.style.transform=`translate3d(${(x-52).toFixed(1)}px,${(y-8).toFixed(1)}px,0) scale(${s.toFixed(3)})`;hs.style.opacity=(.55*s).toFixed(2);
  const fr=Math.floor(ms/(38/rpm))%3;if(fr!==lf){F.forEach((f,i)=>f.style.visibility=i===fr?'visible':'hidden');lf=fr}}
 return(dt,ms)=>{for(const w of G){let mv=false,d=0;
   if(w.wait>0)w.wait-=dt;
   else if(!w.e){const o=N.adj[w.n].filter(a=>a.e!==w.last||N.adj[w.n].length===1),a=o[Math.floor(Math.random()*o.length)];w.e=a.e;w.dir=a.start?1:-1;w.s=a.start?0:a.e.len;w.to=a.to}
   else{const ns=w.s+w.dir*34*dt,q=N.posOn(w.e,ns);if(!near(w,q.x,q.y)){const dx=q.x-w.x,dy=q.y-w.y;d=Math.hypot(dx,dy);mv=true;if(Math.abs(dx)>.12)w.fl=dx<0;w.d=(w.d||0)+d;w.x=q.x;w.y=q.y;w.s=ns;
     if(ns<=0||ns>=w.e.len){w.last=w.e;w.e=null;w.n=w.to;w.wait=Math.random()<.4?1+Math.random()*3:0}}}
   const f=mv?Math.floor(w.d/4.5)%4:0,bp=`-${f*FW}px 0`;if(bp!==w._b){w.el.style.backgroundPosition=bp;w._b=bp}w.el.style.transform=`translate3d(${(w.x-FW/2).toFixed(1)}px,${(w.y-52-(f&1?.7:0)).toFixed(1)}px,0)${w.fl?' scaleX(-1)':''}`;w.sh.style.transform=`translate3d(${(w.x-12).toFixed(1)}px,${(w.y-4).toFixed(1)}px,0)`}
  heli(dt,ms)}}

let started=false,last=0,fr=0;
let life=null,ll=0,slow=false,avg=16;
function loop(ms){requestAnimationFrame(loop);if(scene!=='map'){ll=ms;return}
 const g=ms-ll;ll=ms;if(g<200){avg+=(g-avg)*.03;if(avg>22)slow=true} // aparelho fraco: as árvores param de balançar, para o agente continuar liso
 if(life)life(Math.min(.05,g/1000),ms);
 if(ms-last<(slow?46:30))return;last=ms;const t=ms/1000;
 // árvores e água em quadros alternados: nunca pesam no mesmo quadro
 try{if((fr=(fr+1)%2)===0){if(!slow)drawTrees(t)}else if(sparks)drawWater(t)}catch(e){}}
function start(){if(started)return;started=true;
 initClouds();life=initLife();
 // a água usa só o pedaço da tela onde há água
 const q=$c('fxWater');q.width=845;q.height=311;q.style.cssText='left:640px;top:630px;width:845px;height:311px';q.getContext('2d').setTransform(1,0,0,1,-640,-630);
 const go2=()=>{initTrees();pickSparks()};
 let n=0;const chk=()=>{if(IM.trees.complete&&IM.water.complete&&IM.trees.naturalWidth)go2();else if(n++<100)setTimeout(chk,100)};chk();
 requestAnimationFrame(loop)}
return{start}
})();
MapFX.start();
