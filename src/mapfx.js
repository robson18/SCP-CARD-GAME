/* ====================== EFEITOS VIVOS DO MAPA (árvores, cachoeira, nuvens) ====================== */
const MapFX=(function(){
const W=1672,H=941,$c=id=>document.getElementById(id);
const load=src=>{const i=new Image();i.src=src;return i};
const IM={trees:load('@@A:map_trees.png@@'),water:load('@@A:map_water.png@@'),wf:load('@@A:map_wf.png@@')};
/* --- árvores: WebGL, a copa balança com ondas de vento --- */
let gl=null,uT=null,tex=null,treesOK=false;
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
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 uT=gl.getUniformLocation(p,'t');tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,IM.trees);
 for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);treesOK=true}
function drawTrees(t){if(!treesOK)return;gl.viewport(0,0,gl.canvas.width,gl.canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(uT,t);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}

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

/* --- nuvens (pixel art, 4× menor e ampliadas) com sombra no chão --- */
const CW=836,CH=470;
let clouds=[],cmask=null,cbuf=null,cy=null;
function cloudSprite(seed){let s=seed;const r=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;
 const w=90+Math.floor(r()*80),h=30+Math.floor(r()*18),c=document.createElement('canvas');c.width=w;c.height=h+4;const x=c.getContext('2d');
 const blobs=[];const n=7+Math.floor(r()*5);for(let i=0;i<n;i++){const t=(i+.5)/n,bx=w*(.12+.76*t)+(r()-.5)*8,rad=(7+r()*Math.min(16,h*.5))*(1-Math.abs(t-.5)*.9);blobs.push([bx,h-rad*.8-2,rad])}
 blobs.push([w*.5,h-6,w*.40]);
 const img=x.createImageData(w,h+4);
 for(let j=0;j<h+4;j++)for(let i=0;i<w;i++){let inside=0,top=1e9;
  for(const[bx,by,rad]of blobs){const sx=bx===w*.5?(i-bx)/rad:(i-bx)/rad,sy=bx===w*.5?(j-by)/6:(j-by)/rad;const d=sx*sx+sy*sy;if(d<1){inside=1;top=Math.min(top,j-(by-rad))}}
  if(!inside)continue;const k=(j*w+i)*4;const dith=((i+j)&1)*.06;const lv=j/h+dith;const light=lv<.42?2:lv<.74?1:0;const col=[[150,158,176],[196,202,216],[232,236,244]][light];
  img.data[k]=col[0];img.data[k+1]=col[1];img.data[k+2]=col[2];img.data[k+3]=255}
 x.putImageData(img,0,0);return c}
function initClouds(){cbuf=document.createElement('canvas');cbuf.width=CW;cbuf.height=CH;
 // máscara: forte nas bordas (montanhas/floresta), fraca no centro jogável
 cmask=document.createElement('canvas');cmask.width=CW;cmask.height=CH;const m=cmask.getContext('2d');
 cy=()=>{const r=Math.random();return r<.35?-14+Math.random()*90:r<.7?330+Math.random()*110:Math.random()*(CH-30)};
 const g=m.createRadialGradient(CW/2,CH*.52,CH*.30,CW/2,CH*.52,CW*.62);g.addColorStop(0,'rgba(0,0,0,.20)');g.addColorStop(.55,'rgba(0,0,0,.45)');g.addColorStop(1,'rgba(0,0,0,.9)');
 m.fillStyle=g;m.fillRect(0,0,CW,CH);
 for(let i=0;i<15;i++){const sp=cloudSprite(101+i*977),sh=document.createElement('canvas');sh.width=sp.width;sh.height=sp.height;{const q=sh.getContext('2d');q.drawImage(sp,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#000';q.fillRect(0,0,sh.width,sh.height)}clouds.push({c:sp,s:sh,x:Math.random()*(CW+240)-120,y:cy(),v:4.5+Math.random()*5.5,ph:Math.random()*6.28})}}
function drawClouds(t,dt){
 const c=$c('fxCloud'),x=c.getContext('2d'),b=cbuf.getContext('2d');x.clearRect(0,0,CW,CH);b.clearRect(0,0,CW,CH);
 for(const k of clouds){k.x+=k.v*dt;if(k.x>CW+10){k.x=-k.c.width-10;k.y=cy()}}
 // sombras no chão
 x.globalAlpha=.16;for(const k of clouds)x.drawImage(k.s,Math.round(k.x+14),Math.round(k.y+22+2*Math.sin(t*.3+k.ph)));x.globalAlpha=1;
 x.globalCompositeOperation='destination-in';x.drawImage(cmask,0,0);x.globalCompositeOperation='source-over';
 // nuvens
 for(const k of clouds)b.drawImage(k.c,Math.round(k.x),Math.round(k.y+2*Math.sin(t*.3+k.ph)));
 b.globalCompositeOperation='destination-in';b.drawImage(cmask,0,0);b.globalCompositeOperation='source-over';
 x.globalAlpha=.7;x.drawImage(cbuf,0,0);x.globalAlpha=1;
 for(const r of[[0,0,236,52],[500,424,336,46]])x.clearRect(...r)} // não cobre o HUD

let started=false,last=0,fr=0;
function loop(ms){requestAnimationFrame(loop);if(scene!=='map')return;if(ms-last<33)return;const dt=Math.min(.1,(ms-last)/1000);last=ms;const t=ms/1000;
 // o balanço das árvores é lento: redesenha a cada 2 quadros (metade do custo, mesma nitidez)
 try{if((fr=(fr+1)%2)===0)drawTrees(t);if(sparks)drawWater(t);drawClouds(t,dt)}catch(e){}}
function start(){if(started)return;started=true;
 initClouds();
 const go2=()=>{initTrees();pickSparks()};
 let n=0;const chk=()=>{if(IM.trees.complete&&IM.water.complete&&IM.trees.naturalWidth)go2();else if(n++<100)setTimeout(chk,100)};chk();
 requestAnimationFrame(loop)}
return{start}
})();
MapFX.start();
