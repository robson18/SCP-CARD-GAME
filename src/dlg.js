function PERKS(){SAVE.perks=SAVE.perks||{};return SAVE.perks}
/* ====================== CONVERSA ====================== */
SC.dlg=(function(){
const INTRO=[{x:1,t:'OI, VOCÊ DEVE SER NOVO,'},{x:5,t:'VAMOS VER SE SUA HABILIDADE EM DUELO É BOA'}];
const TUTL=[{x:3,t:'ANTES, VOU TE ENSINAR COMO A GENTE DUELA AQUI. CLIQUE NO TABULEIRO.'}];
const BACK=[{x:5,t:'DE VOLTA? QUER DUELAR DE VERDADE OU PREFERE REVER COMO FUNCIONA?'}];
const LOSE=[{x:9,t:'HAHA, NÃO FOI DESSA VEZ, NOVATO.'},{x:2,t:'OU O SEU RISCO SUBIU DEMAIS, OU VOCÊ DEIXOU COLUNAS ABERTAS PRA MIM. PENSA NISSO.'},{x:11,t:'E AÍ, VAI TENTAR DE NOVO?'}];
const WIN=[{x:3,t:'OLHA, ATÉ QUE VOCÊ DUELA BEM, TENTE IR PARA OUTROS SETORES.'},{x:6,t:'E, HUMM, VOLTE AQUI QUANDO PUDER.'}];
const LINES={
 pes:{INTRO,TUTL,BACK,LOSE,WIN},
 eng:{INTRO:[{x:9,t:'ENTÃO VOCÊ É O NOVATO QUE ANDOU MEXENDO NAS COISAS DA PESQUISA.'},{x:6,t:'AQUI NA ENGENHARIA A GENTE CONSERTA O QUE O RESTO DA FUNDAÇÃO QUEBRA.'},{x:10,t:'SENTA. VAMOS VER SE VOCÊ AGUENTA UMA RODADA COMIGO.'}],
  BACK:[{x:12,t:'VOLTOU? A MESA TÁ LIVRE. VAI ENCARAR?'}],
  LOSE:[{x:15,t:'HAH! VOLTA PRA PRANCHETA, NOVATO.'},{x:3,t:'SEU CAMPO TINHA MAIS BURACO QUE CHASSI VELHO. FECHA AS COLUNAS ANTES DE ATACAR.'},{x:13,t:'QUER OUTRA RODADA?'}],
  WIN:[{x:7,t:'...O QUÊ?'},{x:16,t:'HMPH. TÁ BOM, TÁ BOM. VOCÊ SABE O QUE TÁ FAZENDO.'},{x:1,t:'PASSA AQUI DE NOVO QUALQUER HORA. E NÃO CONTA PRA NINGUÉM QUE EU PERDI.'}]}};
LINES.adm={
 INTRO:[{x:7,t:'ENTÃO VOCÊ É O NOVO FUNCIONÁRIO. SUA DOCUMENTAÇÃO ESTÁ... CURIOSAMENTE IMPECÁVEL.'},{x:11,t:'SOU REBECA, DA ADMINISTRAÇÃO. AQUI, TUDO PASSA POR MIM: PROTOCOLOS, ACESSOS, TRANSFERÊNCIAS.'},{x:13,t:'SENTE-SE. VAMOS VERIFICAR SE O SEU DESEMPENHO CORRESPONDE AO SEU CURRÍCULO.'}],
 BACK:[{x:0,t:'DE VOLTA. ESPERO QUE TENHA REVISADO A SUA ESTRATÉGIA.'}],
 LOSE:[{x:3,t:'PREVISÍVEL.'},{x:12,t:'VOCÊ JOGA COMO QUEM PREENCHE UM FORMULÁRIO SEM LER. PLANEJE DUAS JOGADAS À FRENTE.'},{x:7,t:'DESEJA UMA NOVA AVALIAÇÃO?'}],
 WIN:[{x:8,t:'...INTERESSANTE.'},{x:1,t:'ADMITO: VOCÊ TEM MÉTODO. ISSO É RARO POR AQUI.'},{x:11,t:'TOME. UMA AUTORIZAÇÃO DE ACESSO AO ARQUIVO.'},{x:13,t:'COM ELA, NO COMEÇO DE CADA TURNO, VOCÊ CONSULTA AS DUAS CARTAS DO TOPO DO SEU BARALHO E ESCOLHE QUAL COMPRAR.'},{x:7,t:'NÃO ME FAÇA ME ARREPENDER.'}],
 WIN2:[{x:4,t:'HUM. CONSISTENTE.'},{x:1,t:'CONTINUE ASSIM E TALVEZ EU ASSINE A SUA PROMOÇÃO.'}]};
LINES.safe={
 INTRO:[{x:13,t:'AH, O NOVO AGENTE. BEM-VINDO AO SETOR SAFE. SOU O DR. VIEIRA, RESPONSÁVEL POR ESTA ALA.'},{x:3,t:'AQUI FICAM AS ANOMALIAS... DIGAMOS, MAIS AMIGÁVEIS. O 999 ADORA VISITAS. O 131 TAMBÉM.'},{x:5,t:'MAS NÃO SE ENGANE: SAFE NÃO QUER DIZER INOFENSIVO. QUER DIZER PREVISÍVEL.'},{x:14,t:'SENTE-SE. VAMOS VER SE O SEU BARALHO É TÃO PREVISÍVEL QUANTO VOCÊ.'}],
 BACK:[{x:11,t:'DE VOLTA? O CAFÉ AINDA ESTÁ QUENTE. MAIS UMA PARTIDA?'}],
 LOSE:[{x:2,t:'HAHA! PREVISÍVEL, COMO EU DISSE.'},{x:4,t:'CARTAS SAFE VENCEM PELO CANSAÇO: CURAM, PROTEGEM E SEGURAM AS COLUNAS. OBSERVE E APRENDA.'},{x:13,t:'QUER TENTAR DE NOVO?'}],
 WIN:[{x:8,t:'...INESPERADO.'},{x:10,t:'MUITO BEM, AGENTE. VOCÊ CONTEVE ATÉ A MINHA PACIÊNCIA.'},{x:15,t:'VOLTE QUANDO QUISER. E NÃO DÊ COMIDA AO 999 SEM AUTORIZAÇÃO.'}]};
const LOOK={safe:{bg:'@@A:safe_dialog.webp@@',img:'url(@@A:safe_expr.webp@@)',size:'1760px 660px',poly:'566,765 1127,765 1135,838 558,838'},adm:{bg:'@@A:adm_dialog.webp@@',img:'url(@@A:adm_expr.webp@@)',size:'1760px 660px',poly:'565,775 1140,775 1152,845 553,845'},pes:{bg:null,img:'var(--expr)',size:'1320px 660px',poly:'482,727 1195,727 1268,890 402,890'},
 eng:{bg:'@@A:eng_dialog.webp@@',img:'url(@@A:eng_expr.webp@@)',size:'1540px 990px',poly:'455,798 1145,798 1322,915 365,915'}};
LOOK.pes.bg=$('#dlgBg').src;for(const k of['rec','eu','keter'])LOOK[k]={bg:null,img:'var(--sil)',size:'1760px 990px',poly:''};
let SCRIPT=INTRO,mode='intro',matMode='',i=0,typing=false,tm=null,full='',ph='text';
function expr(x){const p=$('#dlgPort'),n=NPC_().cols;p.style.backgroundPosition=`-${(x%n)*220}px -${Math.floor(x/n)*330}px`;p.classList.remove('pop');void p.offsetWidth;p.classList.add('pop')}
function show(k){i=k;const L=SCRIPT[k];expr(L.x);full=L.t;const t=$('#dlgText');t.textContent='';$('#dlgNext').style.visibility='hidden';typing=true;let c=0;clearInterval(tm);
 tm=setInterval(()=>{t.textContent=full.slice(0,++c);if(c%2===0)tone(620+Math.random()*260,.03,'square',.03);if(c>=full.length){clearInterval(tm);typing=false;$('#dlgNext').style.visibility='visible'}},34)}
function toMat(m){matMode=m||'';$('#dlgChoice').classList.remove('on');ph='mat';$('#dlgBox').classList.add('hide');$('#dlgSvg').classList.remove('off');$('#dlgMatLbl').style.display='block';tone(440,.1,'square',.06);setTimeout(()=>tone(660,.14,'square',.06),90)}
function advance(){
 if(ph==='mat'||ph==='done'||ph==='choice')return;
 if(typing){clearInterval(tm);typing=false;$('#dlgText').textContent=full;$('#dlgNext').style.visibility='visible';return}
 sClick();if(i<SCRIPT.length-1)show(i+1);else if(mode==='win'){ph='done';if(CUR_NPC==='adm'&&!PERKS().scry){PERKS().scry=true;persist();sWin();setTimeout(()=>{UI.open(`<h2 style="color:#f2c84b">AUTORIZAÇÃO DE ARQUIVO</h2><div class="sub">// CONCEDIDA POR REBECA · ADMINISTRAÇÃO</div><p style="text-align:center">No começo de cada turno, você vê as <b>2 cartas do topo</b> do seu baralho e escolhe qual comprar.<br><span class="dim">A outra vai para o fundo do baralho.</span></p><p class="dim" style="text-align:center">Fica no seu inventário e vale em todos os duelos.</p><div class="act"><button class="abtn alt" id="x">ENTENDIDO</button></div>`,'perk');$('#x').onclick=()=>UI.close(true)},900)}go(NPC_().room,'back')}else if(mode==='back'||mode==='lose'){ph='choice';$('#dlgNext').style.visibility='hidden';$('#dlgChoice').classList.add('on')}else toMat(CUR_NPC==='pes'?'tutorial':'')}
function start(){if(ph!=='mat'||busy)return;sClick();go('duel',matMode)}
function key(e){if(busy)return;const k=e.key.toLowerCase();
 if(k==='enter'||k===' '||k==='e'){e.preventDefault();ph==='mat'?start():advance();return}
 if(e.key==='Escape')go(NPC_().room,'back')}
$('#dlgBox').addEventListener('click',advance);
$('#chDuel').addEventListener('click',e=>{e.stopPropagation();audio();sClick();toMat('')});
$('#chTut').addEventListener('click',e=>{e.stopPropagation();audio();if(CUR_NPC!=='pes'){sBack();go(NPC_().room,'back');return}sClick();toMat('tutorial')});
$('#dlgSvg polygon').addEventListener('click',start);
$('#dlgMatLbl').style.pointerEvents='none';
$('#dlgBack').addEventListener('click',e=>{e.stopPropagation();audio();if(!busy){sBack();go(NPC_().room,'back')}});
function enter(pre){const N=CUR_NPC,Ln=LINES[N],lk=LOOK[N];SAVE.met=SAVE.met||{};
 $('#dlgBg').src=lk.bg;const pt=$('#dlgPort');pt.style.backgroundImage=lk.img;pt.style.backgroundSize=lk.size;$('#dlgSvg polygon').setAttribute('points',lk.poly);$('#dlgName').textContent=NPC_().name;
 const met=N==='pes'?SAVE.tutDone:SAVE.met[N];
 mode=pre==='win'?'win':pre==='lose'?'lose':met?'back':'intro';SCRIPT=mode==='win'?(N==='adm'&&PERKS().scry?Ln.WIN2:Ln.WIN):mode==='lose'?Ln.LOSE:mode==='back'?Ln.BACK:(N==='pes'?Ln.INTRO.concat(Ln.TUTL):Ln.INTRO);
 if(N!=='pes'&&!SAVE.met[N]){SAVE.met[N]=1;persist()}
 $('#chTut').textContent=N==='pes'?'REVER O TUTORIAL':'SAIR';$('#chDuel').textContent=mode==='lose'?'REVANCHE':'DUELAR';ph='text';$('#dlgChoice').classList.remove('on');$('#dlgBox').classList.remove('hide');$('#dlgSvg').classList.add('off');$('#dlgMatLbl').style.display='none';show(0)}
window.NPC_LOOK=LOOK;
return{enter,leave(){clearInterval(tm)},key}
})();
