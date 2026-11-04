/* ====================== ABERTURA: o contato e o agente ====================== */
SC.intro=(function(){
// x = expressão no atlas (silhueta 8 colunas, agente 7 colunas); shot = plano da câmera
const LINES=[
 {who:'sil',shot:'wide',x:0,t:'ESTÁ TUDO CERTO PARA VOCÊ ENTRAR NO SEU NOVO TRABALHO.'},
 {who:'sil',shot:'wide',x:12,t:'LEMBRE-SE QUAL É A SUA MISSÃO.'},
 {who:'sil',shot:'wide',x:22,t:'VOCÊ TEM QUE LIBERTAR AQUELE SCP.'},
 {who:'sil',shot:'wide',x:6,t:'SÓ ASSIM O MUNDO ESTARÁ SALVO.'},
 {who:'agt',shot:'agent',x:3,t:'OK, EU SEI O MEU TRABALHO.'},
 {who:'agt',shot:'agent',x:16,t:'E VOU FAZER ISSO O MAIS RÁPIDO POSSÍVEL.'}];
const WHO={sil:{name:'???',cols:8,img:'url(@@A:sil_expr.webp@@)',size:'1760px 990px'},agt:{name:'AGENTE',cols:7,img:'url(@@A:agent_expr.webp@@)',size:'1540px 990px'}};
let i=0,typing=false,tm=null,full='',shot='',done=false,cutting=false,T=[];
const root=$('#sceneIntro'),port=$('#inPort'),txt=$('#inText'),nx=$('#inNext'),nm=$('#inName');
function setShot(s,instant){if(s===shot)return;shot=s;root.dataset.shot=s;
 root.querySelectorAll('.inShot').forEach(e=>{const on=e.dataset.shot===s;e.classList.toggle('on',on);if(on){e.classList.remove('kb');void e.offsetWidth;e.classList.add('kb')}})}
function show(k){i=k;const L=LINES[k],W=WHO[L.who];nm.textContent=W.name;nm.className=L.who;
 port.style.background=`${W.img} ${-(L.x%W.cols)*220}px ${-Math.floor(L.x/W.cols)*330}px/${W.size} no-repeat,#0a0710`;port.classList.remove('pop');void port.offsetWidth;port.classList.add('pop');
 full=L.t;txt.textContent='';nx.style.visibility='hidden';typing=true;let c=0;clearInterval(tm);
 tm=setInterval(()=>{txt.textContent=full.slice(0,++c);if(c%2===0)tone(L.who==='sil'?300+Math.random()*80:560+Math.random()*200,.03,'square',.028);if(c>=full.length){clearInterval(tm);typing=false;nx.style.visibility='visible'}},36)}
function cut(to,then){cutting=true;const f=$('#inCut');f.classList.remove('go');void f.offsetWidth;f.classList.add('go');tone(90,.25,'sawtooth',.06,50);
 T.push(setTimeout(()=>{setShot(to)},180));T.push(setTimeout(()=>{cutting=false;then()},420))}
function advance(){if(done||cutting)return;
 if(typing){clearInterval(tm);typing=false;txt.textContent=full;nx.style.visibility='visible';return}
 sClick();if(i>=LINES.length-1){finish();return}
 const nxt=LINES[i+1];if(nxt.shot!==shot){$('#inBox').classList.add('hide');cut(nxt.shot,()=>{$('#inBox').classList.remove('hide');show(i+1)})}else show(i+1)}
function finish(){if(done)return;done=true;clearInterval(tm);$('#inBox').classList.add('hide');root.classList.add('out');
 T.push(setTimeout(()=>{if(window.__startRun)window.__startRun()},900))}
// partículas: poeira nos fachos de luz
const cv=$('#inDust'),cx=cv.getContext('2d'),P=[];for(let k=0;k<70;k++)P.push({x:Math.random()*418,y:Math.random()*235,v:.5+Math.random()*1.2,p:Math.random()*6.28,a:.2+Math.random()*.5});
let lt=0;(function tick(ms){requestAnimationFrame(tick);if(scene!=='intro'||ms-lt<50)return;const dt=(ms-lt)/1000;lt=ms;cx.clearRect(0,0,418,235);
 for(const d of P){d.y-=d.v*dt*2;d.x+=Math.sin(ms/1500+d.p)*.1+.05;if(d.y<2||d.x>418){d.y=235;d.x=Math.random()*418}const tw=.5+.5*Math.sin(ms/600+d.p);
  cx.fillStyle=`rgba(255,200,140,${(d.a*tw).toFixed(2)})`;cx.fillRect(Math.round(d.x),Math.round(d.y),1,1)}})(0);
// chamas das velas tremulando com ritmo próprio
setInterval(()=>{if(scene!=='intro')return;root.querySelectorAll('.inShot.on .fl').forEach(f=>{f.style.opacity=(.65+Math.random()*.35).toFixed(2);f.style.transform=`scale(${(.9+Math.random()*.2).toFixed(2)})`})},110);
function key(e){if(busy)return;const k=e.key.toLowerCase();if(k==='escape'){finish();return}if(k==='e'||k==='enter'||k===' '){e.preventDefault();advance()}}
root.addEventListener('click',()=>{audio();advance()});
$('#inSkip').addEventListener('click',e=>{e.stopPropagation();audio();sBack();finish()});
function enter(){done=false;cutting=false;T.forEach(clearTimeout);T=[];root.classList.remove('out');$('#inBox').classList.add('hide');shot='';setShot('wide');
 tone(55,2.4,'sawtooth',.035,45);T.push(setTimeout(()=>{$('#inBox').classList.remove('hide');show(0)},1300))}
function leave(){clearInterval(tm);T.forEach(clearTimeout);T=[]}
return{enter,leave,key,_dbg:()=>({i,shot,done,advance})}})();
