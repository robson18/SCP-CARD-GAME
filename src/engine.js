/* ==========================================================================
   MOTOR DE COMBATE — lógica pura (sem DOM). Funciona no navegador e no Node.
   Estado ←→ ações (dispatch) ←→ eventos rastreáveis. A interface só lê eventos.
   ========================================================================== */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.CombatEngine=factory()})(typeof self!=='undefined'?self:this,function(){
'use strict';
/* ---------- constantes de regra (um só lugar para balancear) ---------- */
const RULES={SLOTS:5,HAND_MAX:7,START_HAND:5,HP:20,PC_START:2,PC_CAP:5,RR_MAX:10,RR_AFTER_BREACH:5,DECK_SIZE:20,
 EM_COST:2,EM_RR:2,POCKET_TURNS:2,POISON_CAP:5,MICRO_CAP:3,FATIGUE_GRACE:3,OVERTIME_TURN:12,SCP001_CHANCE:0.01,SECOND_EXTRA_CARDS:1,SECOND_FIRST_PC:0,SECOND_HP:2,FIRST_FIRST_PC:-1,BREACH_GENERIC_PC:2,HUNT_DAMAGE:2,TOKEN_CAP:2,TOKEN_KEEP_FREE:1};
/* modo RODADAS (estilo Gwent): melhor de 3; vence a rodada quem tiver mais poder (soma do Ataque) quando os dois passarem */
const RROUND={HAND:10,DRAWS:[0,2,1],HAND_MAX:10,PC:[14,8,6],WINS:2,MULLIGAN:2,MULLIGAN_SCRY:4,SECOND_EXTRA:-1,FIRST_PC:0};

/* ---------- definições de cartas (orientado a dados) ---------- */
const DEFS={
 '127':{id:'127',name:'SCP-127',nick:'A Arma Viva',cls:'safe',cost:2,atk:3,hp:4,risk:0,
  kw:[{k:'cura',n:2}]},
 '007':{id:'007',name:'SCP-007',nick:'O Planeta Abdominal',cls:'euclid',cost:3,atk:3,hp:6,risk:1,
  kw:[{k:'drenar',n:2}]},
 '106':{id:'106',name:'SCP-106',nick:'O Velho',cls:'keter',cost:4,atk:3,hp:8,risk:3,
  kw:[{k:'entra_banir',n:2},{k:'execucao',n:2}],
  breach:{id:'hunt',dmg:2,name:'Caçada Descontrolada',text:'Se escolhido numa ruptura: 2 de dano direto ao controlador e não ataca no próximo turno.'}},
 '074':{id:'074',name:'SCP-074',nick:'O Tatuzinho Quântico',cls:'euclid',cost:2,atk:3,hp:4,risk:1,
  kw:[{k:'enfraquecer',n:2}]},
 '043':{id:'043',name:'SCP-043',nick:'O Álbum Branco',cls:'safe',cost:3,atk:4,hp:5,risk:0,
  kw:[{k:'reforco',n:2}]},
 '049':{id:'049',name:'SCP-049',nick:'O Médico da Peste',cls:'euclid',cost:3,atk:4,hp:6,risk:2,
  kw:[{k:'veneno',n:3}]},
 '682':{id:'682',name:'SCP-682',nick:'O Lagarto Imortal',cls:'euclid',cost:5,atk:5,hp:11,risk:4,
  kw:[{k:'drenar',n:3}],
  breach:{id:'rampage',name:'Fúria Reptiliana',dmg:3,text:'Se escolhido numa ruptura: 3 de dano direto ao controlador e não ataca no próximo turno.'}},
 '3008':{id:'3008',name:'SCP-3008',nick:'A Loja Infinita',cls:'euclid',cost:4,atk:3,hp:10,risk:2,
  kw:[{k:'enfraquecer',n:3}]},
 '096':{id:'096',name:'SCP-096',nick:'O Homem Tímido',cls:'euclid',cost:5,atk:6,hp:9,risk:2,
  kw:[{k:'drenar',n:2}]},
 '001':{id:'001',name:'SCP-001',nick:'O Primeiro',cls:'unique',special:true,cost:0,atk:0,hp:0,risk:0,
  kw:[{k:'fim'}]},
 '158':{id:'158',name:'SCP-158',nick:'O Extrator de Almas',cls:'euclid',cost:2,atk:2,hp:6,risk:1,
  kw:[{k:'silenciar'}]},
 '088':{id:'088',name:'SCP-088',nick:'O Rei Reptiliano',cls:'safe',cost:4,atk:4,hp:7,risk:1,
  kw:[{k:'regeneracao',n:2}]},
 '138':{id:'138',name:'SCP-138',nick:'O Homem que Não Morre',cls:'safe',cost:3,atk:3,hp:6,risk:1,
  kw:[{k:'protecao',n:1},{k:'regeneracao',n:1}]},
 '119':{id:'119',name:'SCP-119',nick:'O Micro-ondas Temporal',cls:'euclid',cost:3,atk:2,hp:6,risk:1,
  kw:[{k:'enfraquecer',n:3}]},
 '075':{id:'075',name:'SCP-075',nick:'O Caracol Corrosivo',cls:'euclid',cost:4,atk:4,hp:6,risk:1,
  kw:[{k:'veneno',n:2}]},
 '072':{id:'072',name:'SCP-072',nick:'Pé de Cama',cls:'euclid',cost:3,atk:4,hp:6,risk:1,
  kw:[{k:'silenciar'}]},
 '082':{id:'082',name:'SCP-082',nick:'Fernand, o Canibal',cls:'euclid',cost:5,atk:4,hp:10,risk:1,
  kw:[{k:'drenar',n:2}]},
 '054':{id:'054',name:'SCP-054',nick:'A Ninfa de Água',cls:'safe',cost:3,atk:3,hp:7,risk:0,
  kw:[{k:'protecao',n:1}]},
 '060':{id:'060',name:'SCP-060',nick:'O Incêndio Vivo',cls:'keter',cost:5,atk:4,hp:7,risk:2,
  kw:[{k:'incendiar',n:1},{k:'furia_x',n:2}],
  breach:{id:'wildfire',name:'Incêndio Descontrolado',dmg:2,text:'Se escolhido numa ruptura: 2 de dano direto ao controlador e não ataca no próximo turno.'}},
 '008':{id:'008',name:'SCP-008',nick:'A Praga Zumbi',cls:'euclid',cost:2,atk:3,hp:5,risk:1,
  kw:[{k:'veneno',n:1}]},
 'T074':{id:'T074',name:'SCP-074-1',nick:'Ficha',cls:'token',token:true,cost:0,atk:2,hp:2,risk:0},
 'T088':{id:'T088',name:'Reptiliano',nick:'Ficha',cls:'token',token:true,cost:0,atk:2,hp:2,risk:0}};
/* ---------- PALAVRAS-CHAVE: o texto de cada carta é gerado a partir delas ---------- */
const GLOSS={
 'Ao entrar':'Acontece quando a carta é jogada no campo.',
 'Abate':'Acontece quando esta carta destrói um inimigo em combate.',
 'Início do turno':'Acontece no começo de cada turno seu.',
 'Ao atacar':'Acontece toda vez que esta carta ataca.',
 'Quando o oponente compra':'Acontece toda vez que o oponente compra uma carta.',
 'Banir':'Manda a unidade para o Bolso por X dos seus turnos; depois ela volta ao campo.',
 'Silenciar':'A unidade perde todas as habilidades.',
 'Enfraquecer':'A unidade perde X de Ataque e X de Vida, permanentemente.',
 'Curar':'Recupera X de Vida, até o máximo.',
 'Invocar':'Cria uma ficha no espaço vazio mais à esquerda. Fichas e cópias só surgem se houver 2 espaços livres, no máximo 2 por lado.',
 'Contagiar':'Invoca do seu lado uma cópia infectada 1/1 do inimigo destruído, com as mesmas habilidades.',
 'Peste':'Escolha até 2 inimigos: cada um sofre 1 de dano por unidade no seu campo, agora e no início do seu próximo turno.',
 'Comprar':'Compre X cartas.',
 'Regenerar':'No fim do seu turno, recupera X de Vida.',
 'Indestrutível':'Efeitos não destroem esta carta; ela só morre em combate.',
 'Guardião':'Enquanto esta carta estiver em campo, suas outras unidades não podem ser destruídas (ficam com 1 de Vida).',
 'Fúria':'Entra em Fúria ao entrar e quando um inimigo é jogado à frente dela. Em Fúria, o próximo ataque vai no inimigo mais próximo, ignorando a coluna.',
 'Imortal':'Na primeira vez que seria destruída, fica com 1 de Vida.',
 'Blindado':'Recebe metade do dano (arredondado para baixo).',
 'Corrosivo':'Ao causar dano a um inimigo, reduz a Vida máxima dele em X.',
 'Incendiar':'Causa X de dano a todas as outras unidades inimigas.',
 'Copiar':'No início do seu turno, copia uma habilidade de um inimigo em campo até o fim do turno.',
 'Ruptura':'Se esta carta for escolhida numa ruptura de contenção, causa dano direto ao dono e não ataca no próximo turno.',
 'Fim da Contenção':'Você vence a partida imediatamente. Só pode ser usada uma vez por Operação de Contenção.'};
/* ---------- BIBLIOTECA DE PALAVRAS-CHAVE POR CLASSE (v0.17) ----------
 Safe: Regeneração, Proteção, Cura, Reforço · Euclid: Veneno, Enfraquecer, Drenar, Silenciar · Keter: Fúria, Devastar, Retaliação, Execução */
Object.assign(GLOSS,{
 'Regeneração':'No fim do seu turno, recupera X de Vida (até o máximo).',
 'Proteção':'Recebe X de dano a menos de cada golpe ou efeito (mínimo 0).',
 'Cura':'Ao entrar, recupera X de Vida do aliado mais ferido.',
 'Reforço':'Ao entrar, dá +X de Vida e +X de Vida máxima ao aliado mais forte, para sempre.',
 'Veneno':'Ao causar dano de combate numa unidade, aplica X de Veneno. No início do turno do dono, a unidade sofre 1 de dano por Veneno e perde 1 Veneno (máximo 5).',
 'Enfraquecer':'Ao entrar, um inimigo à sua escolha perde X de Ataque até o início do seu próximo turno.',
 'Drenar':'Ao causar dano de combate, recupera X de Vida em si mesma (até o máximo).',
 'Silenciar':'Ao entrar, um inimigo à sua escolha perde as habilidades até o início do seu próximo turno.',
 'Fúria':'Com metade da Vida máxima ou menos, ganha +X de Ataque.',
 'Devastar':'Ao atacar, causa X de dano às unidades inimigas nas colunas ao lado do alvo.',
 'Retaliação':'Ao sofrer dano de ataque e sobreviver, causa X de dano ao atacante.',
 'Execução':'Causa +X de dano ao atacar uma unidade inimiga que já está ferida.'});
// exclusivas: habilidade própria da carta (por enquanto, as Keter mantêm a habilidade original)
const EXCLUSIVE={entra_banir:'Corrosão Dimensional',incendiar:'Chamas Persistentes'};
const CLASS_KW={safe:['regeneracao','protecao','cura','reforco'],euclid:['veneno','enfraquecer','drenar','silenciar'],keter:['furia_x','devastar','retaliacao','execucao']};
const KWNEW={
 regeneracao:{txt:e=>`Regeneração ${e.n}`,terms:['Regeneração']},
 protecao:{txt:e=>`Proteção ${e.n}`,terms:['Proteção']},
 cura:{txt:e=>`Cura ${e.n}`,terms:['Cura']},
 reforco:{txt:e=>`Reforço ${e.n}`,terms:['Reforço']},
 veneno:{txt:e=>`Veneno ${e.n}`,terms:['Veneno']},
 enfraquecer:{txt:e=>`Enfraquecer ${e.n}`,terms:['Enfraquecer'],tgt:'any'},
 drenar:{txt:e=>`Drenar ${e.n}`,terms:['Drenar']},
 silenciar:{txt:()=>'Silenciar',terms:['Silenciar'],tgt:'any'},
 furia_x:{txt:e=>`Fúria ${e.n}`,terms:['Fúria']},
 devastar:{txt:e=>`Devastar ${e.n}`,terms:['Devastar']},
 retaliacao:{txt:e=>`Retaliação ${e.n}`,terms:['Retaliação']},
 execucao:{txt:e=>`Execução ${e.n}`,terms:['Execução']}};
const tokName=f=>f==='T088'?'Reptiliano':'Ficha 074-1';
// k: {txt(e) -> linha da carta, terms: palavras do glossário usadas}
const KW={
 abate_atk:{txt:e=>`Abate: +${e.n} ATQ`,terms:['Abate']},
 abate_cura:{txt:e=>`Abate: Curar ${e.n} (a si mesma)`,sh:e=>`Abate: Curar ${e.n}`,terms:['Abate','Curar']},
 abate_invoca:{txt:e=>`Abate: Invocar ${tokName(e.f)} 2/2`,sh:()=>'Abate: Invocar 2/2',terms:['Abate','Invocar']},
 contagio:{txt:()=>'Abate: Contagiar',terms:['Abate','Contagiar']},
 inicio_cura:{txt:e=>`Início do turno: Curar ${e.n} o aliado mais ferido e +${e.n} Vida máx. (até +3)`,sh:e=>`Início do turno: Curar ${e.n}`,terms:['Início do turno','Curar']},
 inicio_invoca:{txt:e=>`Início do turno: Invocar ${tokName(e.f)} 2/2`,sh:()=>'Início do turno: Invocar 2/2',terms:['Início do turno','Invocar']},
 compra_invoca:{txt:e=>`Quando o oponente compra: Invocar ${tokName(e.f)} 2/2`,sh:()=>'Oponente compra: Invocar 2/2',terms:['Quando o oponente compra','Invocar']},
 copiar:{txt:()=>'Copiar',terms:['Copiar']},
 entra_banir:{txt:e=>`Ao entrar: Banir ${e.n} um inimigo à frente ou ao lado`,sh:e=>`Ao entrar: Banir ${e.n}`,terms:['Ao entrar','Banir'],tgt:'adj'},
 entra_peste:{txt:()=>'Ao entrar: Peste',terms:['Ao entrar','Peste']},
 entra_silenciar_aura:{txt:()=>'Ao entrar: Silenciar um inimigo enquanto esta carta estiver em campo',sh:()=>'Ao entrar: Silenciar',terms:['Ao entrar','Silenciar'],tgt:'any'},
 entra_silenciar:{txt:()=>'Ao entrar: Silenciar um inimigo até o seu próximo turno',sh:()=>'Ao entrar: Silenciar 1 turno',terms:['Ao entrar','Silenciar'],tgt:'any'},
 entra_enfraquecer:{txt:e=>`Ao entrar: Enfraquecer ${e.n} um inimigo`,sh:e=>`Ao entrar: Enfraquecer ${e.n}`,terms:['Ao entrar','Enfraquecer'],tgt:'any'},
 entra_comprar:{txt:e=>`Ao entrar: Comprar ${e.n}`,terms:['Ao entrar','Comprar']},
 regenerar:{txt:e=>`Regenerar ${e.n}`,terms:['Regenerar']},
 indestrutivel:{txt:()=>'Indestrutível',terms:['Indestrutível']},
 guardiao:{txt:()=>'Guardião',terms:['Guardião']},
 furia:{txt:()=>'Fúria',terms:['Fúria']},
 imortal:{txt:()=>'Imortal',terms:['Imortal']},
 blindado:{txt:()=>'Blindado',terms:['Blindado']},
 corrosivo:{txt:e=>`Corrosivo ${e.n}`,terms:['Corrosivo']},
 incendiar:{txt:e=>`Ao atacar: Incendiar ${e.n}`,terms:['Ao atacar','Incendiar']},
 fim:{txt:()=>'Fim da Contenção',terms:['Fim da Contenção']}};
Object.assign(KW,KWNEW);
// validação: toda palavra-chave existe e as numéricas têm X inteiro >= 0
for(const k in DEFS)for(const e of DEFS[k].kw||[]){if(!KW[e.k])throw new Error('palavra-chave desconhecida '+e.k+' em '+k);if(KWNEW[e.k]&&e.k!=='silenciar'&&!(Number.isInteger(e.n)&&e.n>=0))throw new Error('X inválido '+e.k+' em '+k)}
// texto da carta: nome da habilidade (sem número) + resumo com os valores reais desta carta
const KWD={
 regeneracao:['Regeneração',n=>`No fim de cada turno seu, recupera ${n} de Vida; com a Vida cheia, ganha +1.`],
 protecao:['Proteção',n=>`Recebe ${n} de dano a menos de cada ataque ou efeito.`],
 cura:['Cura',n=>`Ao entrar, recupera ${n} de Vida do aliado mais ferido; se ninguém estiver ferido, ganha +1 de Vida.`],
 reforco:['Reforço',n=>`Ao entrar, o aliado mais forte (ou ela mesma, se estiver sozinha) ganha +${n} de Vida.`],
 veneno:['Veneno',n=>`Ao entrar, envenena o inimigo à frente (ou o mais forte): ele perde 1 de Vida agora e a cada turno, ${n} vezes.`],
 enfraquecer:['Enfraquecer',n=>`Ao entrar, um inimigo perde ${n} de Vida máxima.`],
 drenar:['Drenar',n=>`Ao entrar, tira ${n} de Vida do inimigo à frente (ou do mais forte) e fica com ela.`],
 silenciar:['Silenciar',()=>`Ao entrar, um inimigo perde as habilidades até o fim da rodada.`],
 furia_x:['Fúria',n=>`Com metade da Vida ou menos, ganha +${n} de Ataque nos choques.`],
 devastar:['Devastar',n=>`Num choque, causa ${n} de dano aos inimigos nas colunas ao lado do alvo.`],
 retaliacao:['Retaliação',n=>`Ao sobreviver a um choque, causa ${n} de dano extra ao outro.`],
 execucao:['Execução',n=>`Ao entrar, causa ${n} de dano ao inimigo mais ferido (ou ao mais forte).`],
 entra_banir:['Corrosão Dimensional',()=>`Ao entrar, manda um inimigo à frente ou ao lado para o Bolso até o fim da rodada.`],
 incendiar:['Chamas Persistentes',n=>`Ao entrar, causa ${n} de dano a todas as cartas inimigas.`],
 fim:['Fim da Contenção',()=>`Você vence o duelo na hora. Só pode ser usada uma vez por Operação.`]};
const breachDesc=b=>({n:'Ruptura',t:`Numa ruptura de contenção, esta carta foge e sai da mesa.`});
// texto pronto de cada carta (compatível com a interface: d.ability.name / d.ability.text)
for(const k in DEFS){const d=DEFS[k];if(!d.kw){d.ability=null;continue}
 d.desc=d.kw.map(e=>KWD[e.k]?{n:KWD[e.k][0],t:KWD[e.k][1](e.n)}:{n:KW[e.k].txt(e),t:''});if(d.breach)d.breachDesc=breachDesc(d.breach);d.exclusive=d.kw.some(e=>EXCLUSIVE[e.k]);
 d.lines=d.desc.map(x=>x.t?x.n+': '+x.t:x.n);d.short=d.desc.map(x=>x.n);d.terms=d.desc.map(x=>x.n);
 d.ability={id:d.kw[0].k,name:d.short.join(' · '),text:d.desc.map(x=>x.t).join(' ')}}
// raridade = cor da moldura da arte (c comum/prata, u incomum/violeta, r rara/verde, e épica/vermelha, l lendária/dourada)
const RARITY={'007':'c','074':'c','049':'c','682':'c','096':'c','075':'c','082':'c','008':'c','3008':'u','119':'u','072':'u','127':'r','043':'r','088':'r','138':'r','054':'r','106':'e','060':'e','158':'l','001':'l'};
for(const k in RARITY)DEFS[k].rar=RARITY[k];
const COLLECTIBLE=Object.keys(DEFS).filter(k=>!DEFS[k].token&&!DEFS[k].special);
const kwE=(def,id)=>((DEFS[def]&&DEFS[def].kw)||[]).find(e=>e.k===id);
const tgtKw=def=>((DEFS[def]&&DEFS[def].kw)||[]).find(e=>KW[e.k].tgt);
const TARGETED={};for(const k in DEFS)if(tgtKw(k))TARGETED[k]=1;
const DECK_TEST=['127','127','127','007','007','106','106','074','074','043','043','049','049','049','682','682','3008','3008','096','096'];
const COPYABLE=['inicio_invoca','regenerar','inicio_cura','abate_atk'];
const abil=d=>{const k=(DEFS[d].kw||[]).map(e=>e.k);return k.find(x=>COPYABLE.includes(x))||k[0]||null};
const silenced=u=>!!(u&&u.statuses&&u.statuses.some(s=>s.type==='silence'));
const hasAb=(u,id)=>!silenced(u)&&(!!kwE(u.def,id)||u.copied===id);
const kwN=(u,id,d)=>{const e=kwE(u.def,id)||(u.copied===id?u.copiedE:null);return e&&e.n!=null?e.n:d};
const kwF=(u,id)=>{const e=kwE(u.def,id)||(u.copied===id?u.copiedE:null);return e&&e.f};
const other=s=>s==='p'?'e':'p';

/* ---------- aleatoriedade determinística (semente) ---------- */
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(arr,rnd){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

/* ---------- criação ---------- */
function mkSide(){return{hp:RULES.HP,pc:0,pcMax:0,rr:0,deck:[],hand:[],discard:[],field:Array(RULES.SLOTS).fill(null),pocket:[],emUsed:false,turns:0,emptyDraws:0,fatigue:0,passed:false,wins:0,total:0}}
function create(opts){opts=opts||{};
 const S={seed:opts.seed==null?1:opts.seed,uid:0,turn:0,active:null,phase:'init',winner:null,breaching:false,log:[],evBuf:null,
  scp001:{available:!!opts.scp001Available,manifested:false,used:false,force:!!opts.scp001Force},
  sides:{p:mkSide(),e:mkSide()},first:opts.first||'p',mode:opts.mode||'classic',round:0,noMulligan:!!opts.noMulligan,profiles:Object.assign({p:'player',e:'aggressive'},opts.profiles||{})};
 const rnd=mulberry(S.seed),decks=Object.assign({p:DECK_TEST,e:DECK_TEST},opts.decks||{});
 for(const s of['p','e']){S.sides[s].deck=shuffle(decks[s],rnd).map(d=>({uid:++S.uid,def:d}))}
 S.hpBonus=opts.hpBonus||null;for(const k of['p','e'])if(opts.scry&&opts.scry[k])S.sides[k].scry=true;for(const k of['p','e'])if(S.hpBonus&&S.hpBonus[k])S.sides[k].hp+=S.hpBonus[k];S.rnd=rnd;S.rnd001=mulberry((S.seed^0x5c001)>>>0);return S}
function start(S){if(S.mode==='rounds')return startR(S);S.evBuf=[];const sec=other(S.first);for(const s of['p','e'])for(let i=0;i<RULES.START_HAND+(s===sec?RULES.SECOND_EXTRA_CARDS:0);i++){const c=S.sides[s].deck.shift();if(c){S.sides[s].hand.push(c)}}
 S.sides[sec].hp+=RULES.SECOND_HP;
 emit(S,'MATCH_STARTED',{first:S.first});beginTurn(S,S.first);return flush(S)}

/* ---------- eventos / snapshots ---------- */
function snap(S){const cp=u=>u&&{uid:u.uid,def:u.def,atk:atkOf(u),batk:u.atk,hp:u.hp,maxHp:u.maxHp,sick:u.sick,owner:u.owner,statuses:u.statuses.map(x=>Object.assign({},x)),bonus:Object.assign({},u.bonus),copied:u.copied||null,infected:!!u.infected,undyingUsed:!!u.undyingUsed};
 const sd=s=>{const x=S.sides[s];return{hp:x.hp,pc:x.pc,pcMax:x.pcMax,rr:x.rr,hand:x.hand.map(c=>({uid:c.uid,def:c.def})),deckN:x.deck.length,discardN:x.discard.length,
  field:x.field.map(cp),pocket:x.pocket.map(p=>({unit:cp(p.unit),by:p.by,ticks:p.ticks,slot:p.slot})),emUsed:x.emUsed,fatigue:x.fatigue,turns:x.turns,passed:x.passed,wins:x.wins,power:powerOf(S,s)}};
 return{mode:S.mode,round:S.round,turn:S.turn,active:S.active,phase:S.phase,winner:S.winner,scry:S.scryOffer?S.scryOffer.cards.map(c=>({uid:c.uid,def:c.def})):null,sides:{p:sd('p'),e:sd('e')}}}
function emit(S,type,data){const ev=Object.assign({type,turn:S.turn},data||{});if(!S.fast)ev.snap=snap(S);(S.evBuf||(S.evBuf=[])).push(ev);if(!S.fast)S.log.push({type:ev.type,turn:ev.turn,side:ev.side,uid:ev.uid,amount:ev.amount});return ev}
function flush(S){const b=S.evBuf||[];S.evBuf=[];return b}

/* ---------- utilidades ---------- */
const unitsOf=(S,s)=>S.sides[s].field.filter(Boolean);
function findUnit(S,uid){for(const s of['p','e']){const i=S.sides[s].field.findIndex(u=>u&&u.uid===uid);if(i>=0)return{unit:S.sides[s].field[i],side:s,slot:i}}return null}
function mkUnit(S,card,owner){const d=DEFS[card.def];return{uid:card.uid,def:card.def,atk:d.atk,hp:d.hp,maxHp:d.hp,sick:true,owner,statuses:[],bonus:{}}}
const isBlocked=(S,u)=>{const t=S.sides[u.owner].turns;return u.statuses.some(s=>s.type==='uncontrolled'&&t>=s.fromTurn&&t<=s.toTurn)};

// ataque efetivo: Enfraquecer (temporário) e Fúria X (com metade da Vida ou menos)
function atkOf(u){let a=u.atk;for(const s of u.statuses)if(s.type==='weak')a-=s.n;if(hasAb(u,'furia_x')&&u.hp*2<=u.maxHp)a+=kwN(u,'furia_x',0);return Math.max(0,a)}
/* ---------- vida do jogador / destruição ---------- */
function damagePlayer(S,side,n,reason){if(S.winner||n<=0)return;const sd=S.sides[side];sd.hp=Math.max(0,sd.hp-n);emit(S,'PLAYER_DAMAGED',{side,amount:n,hp:sd.hp,reason});if(sd.hp===0)finish(S,other(side))}
function finish(S,winner){if(S.winner)return;S.winner=winner;S.phase='over';emit(S,'MATCH_FINISHED',{winner})}
function destroyUnit(S,u){const sd=S.sides[u.owner],i=sd.field.indexOf(u);if(i<0)return;sd.field[i]=null;if(!DEFS[u.def].token&&!u.infected)sd.discard.push({uid:u.uid,def:u.def});emit(S,'UNIT_DESTROYED',{uid:u.uid,def:u.def,side:u.owner,slot:i});purgeSilence(S,u.uid)}
// silêncio: 158 dura enquanto ele estiver em campo e ativo; 072 dura até o início do próximo turno de quem jogou
function purgeSilence(S,src){for(const s of['p','e'])for(const x of S.sides[s].field){if(!x)continue;const n=x.statuses.length;x.statuses=x.statuses.filter(t=>!(t.type==='silence'&&t.src===src&&!t.round));
 if(x.statuses.length!==n&&!silenced(x))emit(S,'STATUS_REMOVED',{side:x.owner,uid:x.uid,status:'silence'})}}
function applySilence(S,u,src,by,round){const was=silenced(u);u.statuses=u.statuses.filter(t=>t.type!=='fury');u.statuses.push({type:'silence',src,by,round:!!round});if(u.copied){u.copied=null}
 emit(S,'STATUS_APPLIED',{side:u.owner,uid:u.uid,status:'silence',round:!!round});if(!was&&kwE(u.def,'entra_silenciar_aura'))purgeSilence(S,u.uid)}

const storeActive=(S,side,except)=>S.sides[side].field.some(x=>x&&x!==except&&hasAb(x,'guardiao'));
function guardOf(S,u){if(u.hp>0)return null;if(hasAb(u,'indestrutivel')&&u.lastReason!=='combat')return 'regen';
 if(storeActive(S,u.owner,u))return 'store';
 if(hasAb(u,'imortal')&&!u.undyingUsed){u.undyingUsed=true;return 'undying'}return null}
function checkDeath(S,u){const g=guardOf(S,u);if(g){u.hp=1;emit(S,'UNIT_PROTECTED',{uid:u.uid,side:u.owner,by:g});return false}
 if(u.hp<=0){destroyUnit(S,u);return true}return false}
function damageUnit(S,u,n,reason){let half=false;if(hasAb(u,'blindado')&&n>0){n=Math.floor(n/2);half=true}
 if(hasAb(u,'protecao')&&n>0){const p=kwN(u,'protecao',0);if(p){n=Math.max(0,n-p);half=true}}u.lastDmg=n;
 u.lastReason=reason;u.hp-=n;emit(S,'UNIT_DAMAGED',{uid:u.uid,side:u.owner,amount:n,hp:Math.max(0,u.hp),reason,half});
 return checkDeath(S,u)}
// perda permanente de atributos (SCP-119 / SCP-075): não é dano, mas pode destruir
function weaken(S,u,dAtk,dMax,dHp,reason){const a0=u.atk,m0=u.maxHp,h0=u.hp;u.atk=Math.max(0,u.atk-dAtk);u.maxHp=Math.max(1,u.maxHp-dMax);u.hp=Math.min(u.maxHp,u.hp-dHp);
 u.lastReason=reason;emit(S,'UNIT_WEAKENED',{uid:u.uid,side:u.owner,atk:u.atk,hp:Math.max(0,u.hp),maxHp:u.maxHp,dAtk:u.atk-a0,dMax:u.maxHp-m0,dHp:Math.max(0,u.hp)-h0,reason});
 if(u.hp<=0)return checkDeath(S,u);return false}
function createToken(S,side,src,reason,def,infected){def=def||'T074';const sd=S.sides[side],slot=sd.field.findIndex(x=>!x);const free=sd.field.filter(x=>!x).length,summ=sd.field.filter(x=>x&&(DEFS[x.def].token||x.infected)).length;
 if(slot<0||(RULES.TOKEN_KEEP_FREE&&free<2)||(RULES.TOKEN_CAP&&summ>=RULES.TOKEN_CAP)){emit(S,'TOKEN_FAILED',{side,src});return null}
 const d=DEFS[def],st=infected?1:d.atk,hp=infected?1:d.hp,u={uid:++S.uid,def,atk:st,hp,maxHp:hp,sick:true,owner:side,statuses:[],bonus:{}};if(infected)u.infected=true;
 sd.field[slot]=u;emit(S,'TOKEN_CREATED',{side,uid:u.uid,def,slot,src,reason,infected:!!infected});return u}
// Drenar: cura a si mesma ao causar dano de combate
function drain(S,u){if(!hasAb(u,'drenar')||u.hp>=u.maxHp)return;const h0=u.hp;u.hp=Math.min(u.maxHp,u.hp+kwN(u,'drenar',0));if(u.hp!==h0)emit(S,'UNIT_BUFFED',{uid:u.uid,side:u.owner,hp:u.hp,heal:u.hp-h0,reason:'drain'})}
// depois de um golpe de combate que causou dano: Drenar, Veneno, Retaliação (dano de Retaliação não é de combate: sem recursão)
function afterHit(S,u,t,died,me,foe){if(S.winner)return;drain(S,u);
 if(!died&&foe.field.includes(t)&&hasAb(u,'veneno')){const n=kwN(u,'veneno',0),st=t.statuses.find(x=>x.type==='poison');const v=Math.min(RULES.POISON_CAP,(st?st.n:0)+n);
  if(st)st.n=v;else t.statuses.push({type:'poison',n:v});emit(S,'STATUS_APPLIED',{side:t.owner,uid:t.uid,status:'poison',n:v})}
 if(!died&&foe.field.includes(t)&&me.field.includes(u)&&hasAb(t,'retaliacao')){const r=kwN(t,'retaliacao',0);if(r){emit(S,'ABILITY',{side:t.owner,uid:t.uid,name:'Retaliação '+r,target:u.uid});damageUnit(S,u,r,'retaliate')}}}
// efeitos de "ao destruir um inimigo" (combate)
function onKill(S,u,victim){
 if(hasAb(u,'abate_atk')){const n=kwN(u,'abate_atk',1);u.atk+=n;emit(S,'UNIT_BUFFED',{uid:u.uid,side:u.owner,atk:u.atk,dAtk:n,reason:'assimilation'})}
 if(hasAb(u,'abate_cura')&&u.hp<u.maxHp){const h0=u.hp;u.hp=Math.min(u.maxHp,u.hp+kwN(u,'abate_cura',3));emit(S,'UNIT_BUFFED',{uid:u.uid,side:u.owner,hp:u.hp,heal:u.hp-h0,reason:'feast'})}
 if(hasAb(u,'abate_invoca'))createToken(S,u.owner,u.uid,'reptile',kwF(u,'abate_invoca')||'T088');
 if(hasAb(u,'contagio'))createToken(S,u.owner,u.uid,'contagion',victim.def,true)}
function pestTargets(S,side){return S.sides[other(side)].field.filter(Boolean).map(u=>u.uid)}
function autoPest(S,side){return S.sides[other(side)].field.map((u,i)=>u&&{u,i}).filter(Boolean).sort((a,b)=>a.u.hp-b.u.hp||a.i-b.i).slice(0,2).map(x=>x.u.uid)}
function plagueHit(S,side,uids){const n=unitsOf(S,side).length;for(const id of uids){const f=findUnit(S,id);if(f&&f.side!==side)damageUnit(S,f.unit,n,'plague')}}

/* ---------- risco / ruptura ---------- */
function addRisk(S,side,n){const sd=S.sides[side],from=sd.rr;sd.rr=Math.max(0,Math.min(RULES.RR_MAX,sd.rr+n));if(sd.rr!==from)emit(S,'RISK_CHANGED',{side,from,to:sd.rr,delta:sd.rr-from});
 if(sd.rr>=RULES.RR_MAX&&n>0&&!S.breaching)breach(S,side)}
function pickBreachUnit(S,side){let best=null,bi=-1;S.sides[side].field.forEach((u,i)=>{if(!u||!DEFS[u.def].breach)return;
  if(!best||DEFS[u.def].risk>DEFS[best.def].risk){best=u;bi=i}});return best} // empate: mais à esquerda (iteração em ordem)
function breach(S,side){S.breaching=true;const sd=S.sides[side],u=pickBreachUnit(S,side);
 emit(S,'BREACH_TRIGGERED',{side,uid:u?u.uid:null,def:u?u.def:null,effect:u?DEFS[u.def].breach.id:'generic'});
 if(u){ // Caçada Descontrolada
  if(S.mode==='rounds')destroyUnit(S,u);else{damagePlayer(S,side,DEFS[u.def].breach.dmg||RULES.HUNT_DAMAGE,'breach');
  const st={type:'uncontrolled',fromTurn:sd.turns+1,toTurn:sd.turns+1,src:'breach'};u.statuses.push(st);emit(S,'STATUS_APPLIED',{side,uid:u.uid,status:'uncontrolled'})}}
 else{sd.pc=Math.max(0,sd.pc-RULES.BREACH_GENERIC_PC);emit(S,'BREACH_GENERIC',{side,pc:sd.pc})}
 const from=sd.rr;sd.rr=RULES.RR_AFTER_BREACH;emit(S,'RISK_CHANGED',{side,from,to:sd.rr,delta:sd.rr-from,reason:'breach'});S.breaching=false}

function setFury(S,u){if(u.statuses.some(s=>s.type==='fury'))return;u.statuses.push({type:'fury',src:'096'});emit(S,'STATUS_APPLIED',{side:u.owner,uid:u.uid,status:'fury'})}
function attackTarget(S,u,i){const foe=S.sides[other(u.owner)].field;
 if(u.statuses.some(s=>s.type==='fury')){let b=null,bd=9;foe.forEach((x,j)=>{if(x&&Math.abs(j-i)<bd){bd=Math.abs(j-i);b=x}});return b}
 return foe[i]}
// prévia do combate: simula a fase de ataque sem mudar o estado (mesmas regras do endTurn)
function previewCombat(S,side){const me=S.sides[side],foe=S.sides[other(side)],hp=new Map(),und=new Set(),out=[];let face=0;
 foe.field.forEach(u=>{if(u)hp.set(u,u.hp)});
 const alive=u=>u&&hp.get(u)>0,store=t=>foe.field.some(x=>x&&x!==t&&hasAb(x,'guardiao')&&alive(x));
 const hit=(t,n,combat)=>{if(hasAb(t,'blindado'))n=Math.floor(n/2);if(hasAb(t,'protecao'))n=Math.max(0,n-kwN(t,'protecao',0));let h=hp.get(t)-n,prot=false;
  if(h<=0&&!combat&&hasAb(t,'indestrutivel')){h=1;prot=true}else if(h<=0&&store(t)){h=1;prot=true}else if(h<=0&&hasAb(t,'imortal')&&!t.undyingUsed&&!und.has(t)){und.add(t);h=1;prot=true}
  hp.set(t,h);return{dmg:n,kills:h<=0,prot}};
 for(let i=0;i<RULES.SLOTS;i++){const u=me.field[i];if(!u||u.sick||isBlocked(S,u))continue;
  let t;if(u.statuses.some(s=>s.type==='fury')&&!silenced(u)){let bd=9;foe.field.forEach((x,j)=>{if(alive(x)&&Math.abs(j-i)<bd){bd=Math.abs(j-i);t=x}})}else t=alive(foe.field[i])?foe.field[i]:null;
  const A=atkOf(u),tsl=t?foe.field.indexOf(t):i;
  if(!t){face+=A;out.push({slot:i,target:null,tslot:i,dmg:A})}
  else{const ex=hasAb(u,'execucao')&&hp.get(t)<t.maxHp?kwN(u,'execucao',0):0;const r=hit(t,A+ex,true);out.push(Object.assign({slot:i,target:t.uid,tslot:tsl},r))}
  if(hasAb(u,'devastar')){const dv=kwN(u,'devastar',0);[tsl-1,tsl+1].forEach(j=>{const x=foe.field[j];if(dv&&alive(x)){const r=hit(x,dv,false);out.push(Object.assign({slot:i,target:x.uid,tslot:j,splash:true},r))}})}
  if(hasAb(u,'incendiar'))foe.field.forEach((x,j)=>{if(x&&x!==t&&alive(x)){const r=hit(x,kwN(u,'incendiar',1),false);out.push(Object.assign({slot:i,target:x.uid,tslot:j,splash:true},r))}})}
 return{attacks:out,face}}
/* ---------- bolso ---------- */
function sendToPocket(S,u,by){const sd=S.sides[u.owner],i=sd.field.indexOf(u);if(i<0)return;sd.field[i]=null;purgeSilence(S,u.uid);u.statuses=u.statuses.filter(t=>t.type!=='silence');
 sd.pocket.push({unit:u,by,ticks:S.mode==='rounds'?999:RULES.POCKET_TURNS,slot:i});emit(S,'UNIT_SENT_TO_POCKET',{uid:u.uid,def:u.def,side:u.owner,slot:i,by})}
function tickPocket(S,side){for(const s of['p','e']){const sd=S.sides[s];for(const p of sd.pocket.slice()){if(p.by!==side)continue;if(p.ticks>0)p.ticks--;
  if(p.ticks>0)continue;let slot=sd.field[p.slot]?sd.field.findIndex(x=>!x):p.slot;if(slot<0)continue; // sem espaço: espera o próximo início de turno
  sd.pocket.splice(sd.pocket.indexOf(p),1);p.unit.sick=false;sd.field[slot]=p.unit;emit(S,'UNIT_RETURNED_FROM_POCKET',{uid:p.unit.uid,def:p.unit.def,side:s,slot})}}}
function targetsFor(S,side,def,slot){const tk=tgtKw(def);if(!tk)return[];if(KW[tk.k].tgt==='adj')return corrosionTargets(S,side,slot);if(TARGETED[def])return S.sides[other(side)].field.filter(Boolean).map(u=>u.uid);return[]}
const ONGOING=['regeneracao','protecao','veneno','drenar','furia_x','devastar','retaliacao','execucao','abate_atk','inicio_cura','inicio_invoca','compra_invoca','copiar','regenerar','indestrutivel','guardiao','furia','abate_invoca','imortal','corrosivo','abate_cura','blindado','incendiar','contagio'];
function targetValue(S,side,def,uid){const t=findUnit(S,uid).unit;
 const tk=(tgtKw(def)||{}).k;
 if(tk==='enfraquecer')return Math.min(atkOf(t),(tgtKw(def)||{}).n||0)*3+(foe_faces(S,side,t)?2:0)+t.hp*.1;
 if(tk==='entra_banir')return t.atk*2+t.hp;
 if(tk==='entra_enfraquecer')return (t.hp<=2&&!(hasAb(t,'indestrutivel'))?20+t.atk*2+t.hp:0)+Math.min(2,t.atk)*2+(t.hp<=2?0:1);
 const ks=(DEFS[t.def].kw||[]).map(e=>e.k),on=!silenced(t)&&(ks.some(k=>ONGOING.includes(k))||ONGOING.includes(t.copied));return (on?10:0)+(ks.some(k=>k==='regenerar'||k==='regeneracao'||k==='guardiao'||k==='furia'||k==='retaliacao'||k==='protecao')?6:0)+t.atk+t.hp*.3+(tk==='entra_silenciar'&&ks.includes('blindado')?3:0)}
function foe_faces(S,side,t){const i=S.sides[other(side)].field.indexOf(t);return !S.sides[side].field[i]}
function autoTarget(S,side,def,slot){const ts=targetsFor(S,side,def,slot);if(!ts.length)return null;let b=ts[0],bv=-1e9;for(const id of ts){const v=targetValue(S,side,def,id);if(v>bv){bv=v;b=id}}return b}
function corrosionTargets(S,side,slot){const foe=S.sides[other(side)].field,out=[];for(let i=Math.max(0,slot-1);i<=Math.min(RULES.SLOTS-1,slot+1);i++)if(foe[i])out.push(foe[i].uid);return out}

/* ---------- início de turno (Fase A) ---------- */
function beginTurn(S,side){if(S.mode==='rounds')return beginTurnR(S,side);S.turn++;S.active=side;const sd=S.sides[side];sd.turns++;
 sd.pcMax=Math.min(RULES.PC_CAP,RULES.PC_START-1+sd.turns);sd.pc=sd.pcMax;sd.emUsed=false;
 if(sd.turns===1){const b=side===S.first?RULES.FIRST_FIRST_PC:RULES.SECOND_FIRST_PC;if(b){sd.pc=Math.max(0,sd.pc+b);if(b>0)emit(S,'BONUS_PC',{side,amount:b})}}
 emit(S,'TURN_STARTED',{side,pcMax:sd.pcMax});
 for(const o of['p','e'])for(const x of S.sides[o].field){if(!x)continue;const n=x.statuses.length;x.statuses=x.statuses.filter(t=>!(t.type==='silence'&&t.round&&t.by===side));if(x.statuses.length!==n&&!silenced(x))emit(S,'STATUS_REMOVED',{side:o,uid:x.uid,status:'silence'})}
 for(const o of['p','e'])for(const x of S.sides[o].field){if(!x)continue;const n=x.statuses.length;x.statuses=x.statuses.filter(t=>!(t.type==='weak'&&t.by===side));if(x.statuses.length!==n)emit(S,'STATUS_REMOVED',{side:o,uid:x.uid,status:'weak'})}
 sd.field.forEach(u=>{if(u)u.sick=false});
 tickPocket(S,side);
 // Veneno: 1 de dano por acúmulo no início do turno do dono, depois perde 1
 for(const u of sd.field.slice()){if(!u)continue;const st=u.statuses.find(x=>x.type==='poison');if(!st)continue;const n=st.n;st.n--;if(st.n<=0)u.statuses=u.statuses.filter(x=>x!==st);
  damageUnit(S,u,n,'poison');if(S.winner)return}
 // Pestilência em andamento (estado aplicado pelo SCP-049 deste lado)
 for(const o of['p','e'])for(const u of S.sides[o].field.slice()){if(!u)continue;const st=u.statuses.find(x=>x.type==='plague'&&x.by===side);if(!st)continue;
  st.ticks--;u.statuses=u.statuses.filter(x=>!(x.type==='plague'&&x.ticks<=0));const n=unitsOf(S,side).length;damageUnit(S,u,n,'plague');if(S.winner)return}
 // Efeito de Composição (SCP-043): copia uma habilidade inimiga até o fim do turno
 for(let i=0;i<RULES.SLOTS;i++){const u=sd.field[i];if(!u||!kwE(u.def,'copiar')||silenced(u))continue;let best=null,bp=99;
  S.sides[other(side)].field.forEach(x=>{if(!x||silenced(x))return;const id=abil(x.def),p=COPYABLE.indexOf(id);if(p>=0&&p<bp){bp=p;best=x}});
  if(best){u.copied=abil(best.def);u.copiedE=kwE(best.def,u.copied);emit(S,'ABILITY_COPIED',{side,uid:u.uid,from:best.uid,ability:u.copied,name:KW[u.copied].txt(u.copiedE)})}}
 // efeitos de início de turno, da esquerda para a direita
 for(let i=0;i<RULES.SLOTS;i++){const u=sd.field[i];if(!u)continue;
  if(hasAb(u,'inicio_invoca'))createToken(S,side,u.uid,'turn',kwF(u,'inicio_invoca')||'T074');
  if(!hasAb(u,'inicio_cura'))continue;const hn=kwN(u,'inicio_cura',1);
  let t=null,tr=2;sd.field.forEach(x=>{if(x&&x!==u){const r=x.hp/x.maxHp;if(r<tr){tr=r;t=x}}});if(!t)continue;
  const b=t.bonus[u.uid]||0,h0=t.hp,m0=t.maxHp;if(b<RULES.MICRO_CAP){const g=Math.min(hn,RULES.MICRO_CAP-b);t.bonus[u.uid]=b+g;t.maxHp+=g}t.hp=Math.min(t.maxHp,t.hp+hn);
  if(t.hp!==h0||t.maxHp!==m0)emit(S,'UNIT_BUFFED',{uid:t.uid,side,hp:t.hp,maxHp:t.maxHp,dMax:t.maxHp-m0,heal:t.hp-h0,src:u.uid,reason:'microcosm'})}
 draw(S,side,S.turn===1,true);
 check001(S,side);
 // Colapso da Contenção: impede partidas infinitas quando mão e campo travam (sem fadiga)
 if(!S.winner&&sd.turns>=RULES.OVERTIME_TURN){const n=sd.turns-RULES.OVERTIME_TURN+1;emit(S,'OVERTIME',{side,amount:n});damagePlayer(S,side,n,'overtime')}
 if(!S.winner)S.phase=S.scryOffer?'scry':'plan'}
const handCount=sd=>sd.hand.filter(c=>c.def!=='001').length;
// SCP-001: uma única verificação de 1% no início de cada turno do jogador (só em combate)
function check001(S,side){const z=S.scp001;if(side!=='p'||!z.available||z.used||S.winner)return;if(S.sides.p.hand.some(c=>c.def==='001'))return;
 z.checks=(z.checks||0)+1;const roll=S.rnd001();emit(S,'SCP001_CHECK',{side,roll});if(!(z.force||roll<RULES.SCP001_CHANCE))return;
 const c={uid:++S.uid,def:'001',temp:true};S.sides.p.hand.push(c);z.manifested=true;emit(S,'SCP001_MANIFEST',{side,uid:c.uid})}
function use001(S,side,uid){if(S.winner)return{ok:false,reason:'MATCH_OVER'};if(S.active!==side||S.phase!=='plan')return{ok:false,reason:'NOT_ACTIVE'};
 const z=S.scp001,sd=S.sides[side],i=sd.hand.findIndex(c=>c.uid===uid&&c.def==='001');if(i<0)return{ok:false,reason:'NO_CARD'};if(z.used)return{ok:false,reason:'USED'};
 z.used=true;sd.hand.splice(i,1);emit(S,'SCP001_USED',{side,uid});finish(S,side);return{ok:true}}
function draw(S,side,skip,turnDraw){if(skip)return;const sd=S.sides[side];
 // Autorização de Arquivo: na compra do turno, escolhe entre as 2 cartas do topo
 if(turnDraw&&sd.scry&&sd.deck.length>=2&&handCount(sd)<RULES.HAND_MAX){S.scryOffer={side,cards:[sd.deck[0],sd.deck[1]]};
  emit(S,'SCRY_OFFER',{side,uids:[sd.deck[0].uid,sd.deck[1].uid],defs:[sd.deck[0].def,sd.deck[1].def]});return}
 if(handCount(sd)>=RULES.HAND_MAX){emit(S,'DRAW_BLOCKED',{side});return}
 if(!sd.deck.length){sd.emptyDraws++;if(sd.emptyDraws>RULES.FATIGUE_GRACE){sd.fatigue++;emit(S,'FATIGUE',{side,amount:sd.fatigue});damagePlayer(S,side,sd.fatigue,'fatigue')}else emit(S,'DRAW_EMPTY',{side,tries:sd.emptyDraws});return}
 const c=sd.deck.shift();sd.hand.push(c);emit(S,'CARD_DRAWN',{side,uid:c.uid,def:c.def});
 for(const u of S.sides[other(side)].field.slice())if(u&&hasAb(u,'compra_invoca'))createToken(S,other(side),u.uid,'draw',kwF(u,'compra_invoca')||'T074')}

/* ---------- validações ---------- */
function canPlay(S,side,uid,slot){if(S.winner)return{ok:false,reason:'MATCH_OVER'};if(S.active!==side)return{ok:false,reason:'NOT_ACTIVE'};if(S.phase!=='plan')return{ok:false,reason:'PHASE'};
 const sd=S.sides[side],c=sd.hand.find(x=>x.uid===uid);if(!c)return{ok:false,reason:'NO_CARD'};if(DEFS[c.def].special)return{ok:false,reason:'SPECIAL'};
 if(!Number.isInteger(slot)||slot<0||slot>=RULES.SLOTS)return{ok:false,reason:'SLOT_RANGE'};if(sd.field[slot])return{ok:false,reason:'SLOT_OCCUPIED'};
 if(sd.pc<DEFS[c.def].cost)return{ok:false,reason:'PC_LOW'};return{ok:true}}
function canProtocol(S,side){if(S.winner)return{ok:false,reason:'MATCH_OVER'};if(S.active!==side||S.phase!=='plan')return{ok:false,reason:'NOT_ACTIVE'};const sd=S.sides[side];
 if(sd.emUsed)return{ok:false,reason:'USED'};if(sd.pc<RULES.EM_COST)return{ok:false,reason:'PC_LOW'};if(sd.rr<=0)return{ok:false,reason:'RR_ZERO'};return{ok:true}}

/* ---------- ações ---------- */
function playCard(S,side,uid,slot,target,targets){const v=canPlay(S,side,uid,slot);if(!v.ok)return v;
 const sd=S.sides[side],ci=sd.hand.findIndex(x=>x.uid===uid),card=sd.hand[ci],d=DEFS[card.def];
 let tg=null;if(TARGETED[card.def]){const ts=targetsFor(S,side,card.def,slot);if(target!=null&&!ts.includes(target))return{ok:false,reason:'BAD_TARGET'};
  if(ts.length)tg=target!=null?target:autoTarget(S,side,card.def,slot)}
 let pt=null;if(kwE(card.def,'entra_peste')){const ok=pestTargets(S,side);if(targets!=null){if(!Array.isArray(targets)||targets.length>2||new Set(targets).size!==targets.length||!targets.every(t=>ok.includes(t)))return{ok:false,reason:'BAD_TARGET'};pt=targets}else pt=autoPest(S,side)}
 sd.hand.splice(ci,1);sd.pc-=d.cost;emit(S,'PC_SPENT',{side,amount:d.cost,pc:sd.pc});
 sd.field[slot]=mkUnit(S,card,side);emit(S,'CARD_PLAYED',{side,uid:card.uid,def:card.def,slot});
 const nu=sd.field[slot];
 if(tg!=null){const f=findUnit(S,tg);if(f){
  const tk=tgtKw(card.def),nm=(KW[tk.k].sh||KW[tk.k].txt)(tk);
  if(tk.k==='entra_banir')sendToPocket(S,f.unit,side,tk.n);
  else if(tk.k==='entra_silenciar_aura'){emit(S,'ABILITY',{side,uid:nu.uid,name:nm,target:tg});applySilence(S,f.unit,nu.uid,side,false)}
  else if(tk.k==='entra_silenciar'){emit(S,'ABILITY',{side,uid:nu.uid,name:nm,target:tg});applySilence(S,f.unit,nu.uid,side,true)}
  else if(tk.k==='silenciar'){emit(S,'ABILITY',{side,uid:nu.uid,name:nm,target:tg});applySilence(S,f.unit,nu.uid,side,true)}
  else if(tk.k==='enfraquecer'&&S.mode==='rounds'){emit(S,'ABILITY',{side,uid:nu.uid,name:nm,target:tg});weaken(S,f.unit,0,tk.n,tk.n,'age')}
  else if(tk.k==='enfraquecer'){emit(S,'ABILITY',{side,uid:nu.uid,name:nm,target:tg});f.unit.statuses.push({type:'weak',n:tk.n,by:side});emit(S,'STATUS_APPLIED',{side:f.side,uid:tg,status:'weak',n:tk.n})}
  else if(tk.k==='entra_enfraquecer'){emit(S,'ABILITY',{side,uid:nu.uid,name:nm,target:tg});weaken(S,f.unit,tk.n,tk.n,tk.n,'age')}}}
 {const e=kwE(card.def,'cura');if(e){let t=null;for(const x of sd.field)if(x&&x!==nu&&x.hp<x.maxHp&&(!t||x.maxHp-x.hp>t.maxHp-t.hp))t=x;
  if(t){const h0=t.hp;t.hp=Math.min(t.maxHp,t.hp+e.n);emit(S,'ABILITY',{side,uid:nu.uid,name:'Cura '+e.n,target:t.uid});emit(S,'UNIT_BUFFED',{uid:t.uid,side,hp:t.hp,heal:t.hp-h0,src:nu.uid,reason:'heal'})}
  else if(S.mode==='rounds'){nu.maxHp+=1;nu.hp+=1;emit(S,'ABILITY',{side,uid:nu.uid,name:'Cura '+e.n,target:nu.uid});emit(S,'UNIT_BUFFED',{uid:nu.uid,side,hp:nu.hp,maxHp:nu.maxHp,dMax:1,heal:1,src:nu.uid,reason:'heal'})}}}
 {const e=kwE(card.def,'reforco');if(e){let t=null;for(const x of sd.field)if(x&&x!==nu&&(!t||atkOf(x)*2+x.hp>atkOf(t)*2+t.hp))t=x;if(!t&&S.mode==='rounds')t=nu;
  if(t){t.maxHp+=e.n;t.hp+=e.n;emit(S,'ABILITY',{side,uid:nu.uid,name:'Reforço '+e.n,target:t.uid});emit(S,'UNIT_BUFFED',{uid:t.uid,side,hp:t.hp,maxHp:t.maxHp,dMax:e.n,heal:e.n,src:nu.uid,reason:'reinforce'})}}}
 if(kwE(card.def,'furia'))setFury(S,nu);
 {const opp=S.sides[other(side)].field[slot];if(opp&&hasAb(opp,'furia'))setFury(S,opp)}
 {const dk=kwE(card.def,'entra_comprar');if(dk){emit(S,'ABILITY',{side,uid:nu.uid,name:KW.entra_comprar.txt(dk),draw:dk.n});for(let q=0;q<dk.n;q++)draw(S,side)}}
 if(pt&&pt.length){const unitIds=pt.slice();for(const id of unitIds){const f=findUnit(S,id);if(f){f.unit.statuses.push({type:'plague',by:side,ticks:1,src:card.uid});emit(S,'STATUS_APPLIED',{side:f.side,uid:id,status:'plague'})}}plagueHit(S,side,unitIds)}
 if(d.risk)addRisk(S,side,d.risk);
 if(S.mode==='rounds'&&!S.winner){if(sd.field.includes(nu)){const opp=S.sides[other(side)].field[slot];if(opp)clash(S,nu,opp)}if(sd.field.includes(nu))enterR(S,nu);if(!S.sim&&!S.winner)finishTurnR(S,side)}
 return{ok:true}}
function useProtocol(S,side){const v=canProtocol(S,side);if(!v.ok)return v;const sd=S.sides[side];sd.pc-=RULES.EM_COST;sd.emUsed=true;
 emit(S,'PC_SPENT',{side,amount:RULES.EM_COST,pc:sd.pc});emit(S,'PROTOCOL_USED',{side,id:'emergency'});addRisk(S,side,-RULES.EM_RR);return{ok:true}}
function endTurn(S,side){if(S.mode==='rounds')return pass(S,side);if(S.winner)return{ok:false,reason:'MATCH_OVER'};if(S.active!==side||S.phase!=='plan')return{ok:false,reason:'NOT_ACTIVE'};
 S.phase='combat';const me=S.sides[side],foe=S.sides[other(side)];emit(S,'COMBAT_STARTED',{side});
 for(let i=0;i<RULES.SLOTS&&!S.winner;i++){const u=me.field[i];if(!u||u.sick||isBlocked(S,u))continue;
  const fury=u.statuses.some(s=>s.type==='fury'),t=attackTarget(S,u,i);emit(S,'ATTACK',{side,slot:i,uid:u.uid,target:t?t.uid:null,tslot:t?foe.field.indexOf(t):i,fury});
  if(fury){u.statuses=u.statuses.filter(s=>s.type!=='fury');emit(S,'FURY_END',{side,uid:u.uid})}
  const blaze=hasAb(u,'incendiar')?kwN(u,'incendiar',1):0;
  const tsl=t?foe.field.indexOf(t):i;
  if(t){const h0=t.hp,ex=hasAb(u,'execucao')&&t.hp<t.maxHp?kwN(u,'execucao',0):0;
   if(ex)emit(S,'ABILITY',{side,uid:u.uid,name:'Execução '+ex,target:t.uid});
   const died=damageUnit(S,t,atkOf(u)+ex,'combat'),dealt=t.lastDmg||0;
   if(died)onKill(S,u,t);
   else if(hasAb(u,'corrosivo')&&t.hp<h0&&me.field.includes(u)&&foe.field.includes(t))weaken(S,t,0,kwN(u,'corrosivo',2),0,'caustic');
   if(dealt>0)afterHit(S,u,t,died,me,foe)}
  else{const a=atkOf(u);damagePlayer(S,other(side),a,'attack');if(a>0&&!S.winner)drain(S,u)}
  if(!S.winner&&me.field.includes(u)&&hasAb(u,'devastar')){const dv=kwN(u,'devastar',0),adj=[tsl-1,tsl+1].map(j=>foe.field[j]).filter(Boolean);
   if(dv&&adj.length){emit(S,'ABILITY',{side,uid:u.uid,name:'Devastar '+dv});for(const x of adj)if(foe.field.includes(x))damageUnit(S,x,dv,'devastate')}}
  if(blaze&&!S.winner){emit(S,'ABILITY',{side,uid:u.uid,name:'Ao atacar: Incendiar '+blaze});for(const x of foe.field.slice())if(x&&x!==t)damageUnit(S,x,blaze,'blaze')}}
 if(S.winner)return{ok:true};
 // Fase D — fim do turno: regeneração do SCP-682
 me.field.forEach(u=>{const rk=u&&(hasAb(u,'regeneracao')?'regeneracao':hasAb(u,'regenerar')?'regenerar':null);if(rk&&u.hp<u.maxHp){const h0=u.hp;u.hp=Math.min(u.maxHp,u.hp+kwN(u,rk,3));emit(S,'UNIT_BUFFED',{uid:u.uid,side,hp:u.hp,heal:u.hp-h0,reason:'regen'})}});
 // expirar estados temporários
 me.field.forEach(u=>{if(u){u.statuses=u.statuses.filter(s=>s.type!=='uncontrolled'||me.turns<s.toTurn);if(u.copied){u.copied=null;emit(S,'COPY_ENDED',{side,uid:u.uid})}}});
 emit(S,'TURN_ENDED',{side});beginTurn(S,other(side));return{ok:true}}

function scryPick(S,side,uid){const o=S.scryOffer;if(S.winner)return{ok:false,reason:'MATCH_OVER'};if(S.phase!=='scry'||!o||o.side!==side||S.active!==side)return{ok:false,reason:'PHASE'};
 const i=o.cards.findIndex(c=>c.uid===uid);if(i<0)return{ok:false,reason:'NO_CARD'};const sd=S.sides[side],keep=o.cards[i],rest=o.cards[1-i];
 sd.deck=sd.deck.filter(c=>c.uid!==keep.uid&&c.uid!==rest.uid);sd.hand.push(keep);sd.deck.push(rest);S.scryOffer=null;S.phase='plan';
 emit(S,'CARD_DRAWN',{side,uid:keep.uid,def:keep.def,scry:true});emit(S,'SCRY_DONE',{side,uid:keep.uid,bottom:rest.uid});
 for(const u of S.sides[other(side)].field.slice())if(u&&hasAb(u,'compra_invoca'))createToken(S,other(side),u.uid,'draw',kwF(u,'compra_invoca')||'T074');
 return{ok:true}}
function dispatch(S,a){S.evBuf=[];let r;
 if(S.winner)r={ok:false,reason:'MATCH_OVER'};
 else if(a.type==='PLAY')r=playCard(S,a.side||S.active,a.uid,a.slot,a.target,a.targets);
 else if(a.type==='PROTOCOL')r=useProtocol(S,a.side||S.active);
 else if(a.type==='USE_001')r=use001(S,a.side||S.active,a.uid);
 else if(a.type==='END_TURN'||a.type==='PASS')r=endTurn(S,a.side||S.active);
 else if(a.type==='MULLIGAN')r=mulligan(S,a.side||S.active,a.uids||[]);
 else if(a.type==='SCRY')r=scryPick(S,a.side||S.active,a.uid);
 else r={ok:false,reason:'UNKNOWN_ACTION'};
 return Object.assign({},r,{events:flush(S)})}

/* ==================== MODO RODADAS (estilo Gwent) ====================
   Melhor de 3 rodadas. Cada um joga UMA carta por turno ou PASSA (quem passa não joga mais na rodada).
   Ao entrar, a carta se choca com a da frente (as duas batem ao mesmo tempo). Não existe dano direto.
   Quando os dois passam, vence a rodada quem tiver mais PODER (soma do Ataque das cartas na mesa).
   PC é o orçamento da rodada (não recarrega por turno). A mão vale o duelo todo: só se compra no início das rodadas 2 e 3. */
function powerOf(S,side){let n=0;for(const u of S.sides[side].field)if(u)n+=Math.max(0,u.hp);return n}
function startR(S){S.evBuf=[];emit(S,'MATCH_STARTED',{first:S.first,mode:'rounds'});
 for(const s of['p','e']){const n=RROUND.HAND+(s!==S.first?RROUND.SECOND_EXTRA:0);for(let i=0;i<n;i++){const c=S.sides[s].deck.shift();if(c)S.sides[s].hand.push(c)}}
 if(S.noMulligan){startRound(S,S.first);return flush(S)}
 S.phase='mulligan';S.active='p';emit(S,'MULLIGAN_STARTED',{side:'p',n:mullN(S,'p')});return flush(S)}
const mullN=(S,s)=>S.sides[s].scry?RROUND.MULLIGAN_SCRY:RROUND.MULLIGAN;
// troca de cartas no início: devolve as escolhidas ao baralho (embaralhando) e compra outras
function mulligan(S,side,uids){if(S.phase!=='mulligan'||S.active!==side)return{ok:false,reason:'PHASE'};const sd=S.sides[side];
 if(!Array.isArray(uids)||uids.length>mullN(S,side)||new Set(uids).size!==uids.length||!uids.every(u=>sd.hand.some(c=>c.uid===u)))return{ok:false,reason:'BAD_MULLIGAN'};
 const out=sd.hand.filter(c=>uids.includes(c.uid));sd.hand=sd.hand.filter(c=>!uids.includes(c.uid));
 for(let i=0;i<out.length&&sd.deck.length;i++){const c=sd.deck.shift();sd.hand.push(c)}
 sd.deck=shuffle(sd.deck.concat(out),S.rnd);emit(S,'MULLIGAN_DONE',{side,n:out.length});
 if(side==='p'){S.active='e';emit(S,'MULLIGAN_STARTED',{side:'e',n:mullN(S,'e')})}else startRound(S,S.first);return{ok:true}}
function startRound(S,starter){S.round++;S.phase='plan';S.lastStarter=starter;
 for(const s of['p','e']){const sd=S.sides[s];
  for(let i=0;i<RULES.SLOTS;i++){const u=sd.field[i];if(u){sd.field[i]=null;if(!DEFS[u.def].token&&!u.infected)sd.discard.push({uid:u.uid,def:u.def})}}
  for(const p of sd.pocket)if(!DEFS[p.unit.def].token)sd.discard.push({uid:p.unit.uid,def:p.unit.def});sd.pocket=[];
  sd.passed=false;const add=(RROUND.PC[S.round-1]||0)+(S.round===1&&s===starter?RROUND.FIRST_PC:0);sd.pc+=add;sd.pcMax=sd.pc;sd.emUsed=false;if(add)emit(S,'PC_GAINED',{side:s,amount:add,pc:sd.pc})}
 emit(S,'ROUND_STARTED',{round:S.round,starter});
 const nd=RROUND.DRAWS[S.round-1]||0;for(const s of[starter,other(starter)])for(let i=0;i<nd;i++){const sd=S.sides[s];if(sd.hand.length>=RROUND.HAND_MAX||!sd.deck.length)break;const c=sd.deck.shift();sd.hand.push(c);emit(S,'CARD_DRAWN',{side:s,uid:c.uid,def:c.def})}
 beginTurn(S,starter)}
const canAct=(S,side)=>{const sd=S.sides[side];if(!sd.field.some(x=>!x))return false;return sd.hand.some(c=>!DEFS[c.def].special&&DEFS[c.def].cost<=sd.pc)||sd.hand.some(c=>c.def==='001'&&!S.scp001.used)};
function beginTurnR(S,side){S.turn++;S.active=side;const sd=S.sides[side];sd.turns++;sd.emUsed=false;
 emit(S,'TURN_STARTED',{side,pcMax:sd.pcMax,round:S.round});
 sd.field.forEach(u=>{if(u)u.sick=false});
 tickPocket(S,side);
 for(const o of['p','e'])for(const u of S.sides[o].field.slice()){if(!u)continue;const st=u.statuses.find(x=>x.type==='poison');if(!st)continue;st.n--;if(st.n<=0)u.statuses=u.statuses.filter(x=>x!==st);damageUnit(S,u,1,'poison')}
 for(const o of['p','e'])for(const u of S.sides[o].field.slice()){if(!u)continue;const st=u.statuses.find(x=>x.type==='plague'&&x.by===side);if(!st)continue;
  st.ticks--;u.statuses=u.statuses.filter(x=>!(x.type==='plague'&&x.ticks<=0));damageUnit(S,u,unitsOf(S,side).length,'plague')}
 check001(S,side);
 if(S.winner)return;S.phase='plan';
 // sem jogada possível: passa sozinho
 if(!canAct(S,side)){pass(S,side,true)}}
// choque: a carta que entra bate na da frente e leva o golpe de volta, ao mesmo tempo
function clash(S,u,t){const me=S.sides[u.owner],foe=S.sides[t.owner],i=me.field.indexOf(u),j=foe.field.indexOf(t),a=atkOf(u),b=atkOf(t);
 emit(S,'ATTACK',{side:u.owner,slot:i,uid:u.uid,target:t.uid,tslot:j,clash:true});
 const died=damageUnit(S,t,a,'combat');if(died)onKill(S,u,t);
 if(b>0&&me.field.includes(u)){emit(S,'ATTACK',{side:t.owner,slot:j,uid:t.uid,target:u.uid,tslot:i,clash:true,counter:true,gone:died});
  const d2=damageUnit(S,u,b,'combat');if(d2&&foe.field.includes(t))onKill(S,t,u)}}
/* habilidades no modo rodadas: TODAS acontecem quando a carta entra (depois do choque), para sempre terem efeito */
const foeFront=(S,u)=>{const f=S.sides[other(u.owner)].field,i=S.sides[u.owner].field.indexOf(u);return f[i]||null};
const foeStrong=S2=>{let b=null;for(const x of S2)if(x&&(!b||x.hp>b.hp))b=x;return b};
function enterR(S,u){if(!S.sides[u.owner].field.includes(u)||silenced(u))return;const side=u.owner,foe=S.sides[other(side)].field,mine=S.sides[side].field;
 const tgt=()=>foeFront(S,u)||foeStrong(foe);
 const dr=kwE(u.def,'drenar');if(dr){const t=tgt();if(t){emit(S,'ABILITY',{side,uid:u.uid,name:'Drenar '+dr.n,target:t.uid});const h=t.hp;damageUnit(S,t,dr.n,'drain');const got=Math.max(0,h-Math.max(0,t.hp));
  if(got&&mine.includes(u)){u.maxHp=Math.max(u.maxHp,u.hp+got);const h0=u.hp;u.hp+=got;emit(S,'UNIT_BUFFED',{uid:u.uid,side,hp:u.hp,maxHp:u.maxHp,heal:u.hp-h0,reason:'drain'})}}}
 const vn=kwE(u.def,'veneno');if(vn){const t=tgt();if(t){emit(S,'ABILITY',{side,uid:u.uid,name:'Veneno '+vn.n,target:t.uid});const st=t.statuses.find(x=>x.type==='poison');const v=Math.min(RULES.POISON_CAP,(st?st.n:0)+vn.n);
  if(st)st.n=v;else t.statuses.push({type:'poison',n:v});emit(S,'STATUS_APPLIED',{side:t.owner,uid:t.uid,status:'poison',n:v});damageUnit(S,t,1,'poison');const s2=t.statuses.find(x=>x.type==='poison');if(s2){s2.n--;if(s2.n<=0)t.statuses=t.statuses.filter(x=>x!==s2)}}}
 const ex=kwE(u.def,'execucao');if(ex){let t=null;for(const x of foe)if(x&&x.hp<x.maxHp&&(!t||x.maxHp-x.hp>t.maxHp-t.hp))t=x;t=t||foeStrong(foe);if(t){emit(S,'ABILITY',{side,uid:u.uid,name:'Execução '+ex.n,target:t.uid});damageUnit(S,t,ex.n,'devastate')}}
 const fi=kwE(u.def,'incendiar');if(fi&&foe.some(Boolean)){emit(S,'ABILITY',{side,uid:u.uid,name:'Chamas Persistentes '+fi.n});for(const x of foe.slice())if(x)damageUnit(S,x,fi.n,'blaze')}}
function finishTurnR(S,side){if(S.winner)return;const me=S.sides[side];
 me.field.forEach(u=>{const rk=u&&(hasAb(u,'regeneracao')?'regeneracao':hasAb(u,'regenerar')?'regenerar':null);if(!rk)return;const h0=u.hp,m0=u.maxHp;
  if(u.hp<u.maxHp)u.hp=Math.min(u.maxHp,u.hp+kwN(u,rk,3));else{u.maxHp++;u.hp++}emit(S,'UNIT_BUFFED',{uid:u.uid,side,hp:u.hp,maxHp:u.maxHp,dMax:u.maxHp-m0,heal:u.hp-h0,reason:'regen'})});
 emit(S,'TURN_ENDED',{side});const o=other(side);
 if(me.passed&&S.sides[o].passed){endRound(S);return}
 beginTurn(S,S.sides[o].passed?side:o)}
function pass(S,side,auto){if(S.winner)return{ok:false,reason:'MATCH_OVER'};if(S.active!==side||S.phase!=='plan')return{ok:false,reason:'NOT_ACTIVE'};
 S.sides[side].passed=true;emit(S,'PASSED',{side,auto:!!auto,power:powerOf(S,side)});finishTurnR(S,side);return{ok:true}}
function endRound(S){const p=powerOf(S,'p'),e=powerOf(S,'e'),w=p>e?'p':e>p?'e':null;S.sides.p.total+=p;S.sides.e.total+=e;
 if(w)S.sides[w].wins++;else{S.sides.p.wins++;S.sides.e.wins++}
 emit(S,'ROUND_ENDED',{round:S.round,power:{p,e},winner:w,wins:{p:S.sides.p.wins,e:S.sides.e.wins}});
 const P=S.sides.p.wins>=RROUND.WINS,E=S.sides.e.wins>=RROUND.WINS;
 if(P||E){let win=P&&!E?'p':E&&!P?'e':S.sides.p.total>S.sides.e.total?'p':S.sides.e.total>S.sides.p.total?'e':other(S.first);finish(S,win);return}
 // quem venceu a rodada começa a próxima (como no Gwent); no empate, quem não começou esta
 startRound(S,w||other(S.lastStarter||S.first))}
// prévia de uma jogada (sem mudar o estado): poder dos dois lados depois da jogada
function cloneR(S){const C=Object.assign({},S);C.sides=JSON.parse(JSON.stringify(S.sides));C.scp001=Object.assign({},S.scp001);C.evBuf=[];C.log=[];C.fast=true;C.sim=true;C.scryOffer=null;return C}
function previewPlay(S,side,a){const C=cloneR(S);const p0=powerOf(C,side),e0=powerOf(C,other(side));const r=playCard(C,side,a.uid,a.slot,a.target,a.targets);
 if(!r.ok)return null;const sd=C.sides[side];return{me:powerOf(C,side)-p0,foe:powerOf(C,other(side))-e0,swing:(powerOf(C,side)-p0)-(powerOf(C,other(side))-e0),rr:sd.rr,breach:sd.rr<S.sides[side].rr,
  died:!sd.field[a.slot],kills:S.sides[other(side)].field.filter((x,i)=>x&&!C.sides[other(side)].field.some(y=>y&&y.uid===x.uid)).map(x=>x.uid),C}}
/* IA do modo rodadas: valor da jogada (troca de poder) e quando passar */
const AIR={lead:{defensive:5,aggressive:5,unstable:5},resPass:0,resGap:3,minEff:1.2,overtake:4,giveUp:6,costW:{aggressive:2.4,defensive:2.6,unstable:2.5}};
function aiChooseR(S,side){const me=S.sides[side],foe=S.sides[other(side)],prof=S.profiles[side]||'aggressive';
 if(S.phase==='mulligan'){const n=mullN(S,side),h=me.hand.slice().sort((a,b)=>DEFS[b.def].cost-DEFS[a.def].cost);const avg=me.hand.reduce((a,c)=>a+DEFS[c.def].cost,0)/me.hand.length;
  const out=avg>3.3?h.slice(0,Math.min(n,2)).map(c=>c.uid):[];return{type:'MULLIGAN',side,uids:out}}
 const acts=legalActions(S,side);if(acts.some(a=>a.type==='USE_001')){const lead=powerOf(S,side)-powerOf(S,other(side));if(foe.wins>=1||lead<0)return acts.find(a=>a.type==='USE_001')}
 const L=powerOf(S,side)-powerOf(S,other(side)),decisive=foe.wins>=RROUND.WINS-1,iWon=me.wins>=1&&foe.wins===0;
 const plays=[];for(const a of acts){if(a.type!=='PLAY')continue;const pv=previewPlay(S,side,a);if(!pv)continue;const d=DEFS[me.hand.find(c=>c.uid===a.uid).def];
  let v=pv.swing-d.cost*(AIR.costW[prof]||.4)-(pv.breach?4:0)-d.risk*(prof==='defensive'?.3:prof==='unstable'?0:.15);
  // carta forte no começo da rodada vale menos (o oponente responde); o choque bem-sucedido vale mais
  if(pv.kills.length)v+=1.5;if(pv.died)v-=1;plays.push({a,pv,v,cost:d.cost})}
 const protoc=acts.find(a=>a.type==='PROTOCOL');if(protoc&&me.pc-RULES.EM_COST>=2){const risky=me.hand.some(c=>me.rr+DEFS[c.def].risk>=RULES.RR_MAX&&DEFS[c.def].cost<=me.pc-RULES.EM_COST);if(me.rr>=(prof==='unstable'?9:8)&&risky)return protoc}
 const PASS={type:'PASS',side};if(!plays.length)return PASS;plays.sort((x,y)=>y.v-x.v);
 const R=me.pc-foe.pc,mustWin=foe.wins>=RROUND.WINS-1,canLose=!mustWin&&S.round<3;
 // o oponente passou: vira com a jogada mais barata possível (se valer a pena) ou entrega a rodada
 if(foe.passed){if(L>0)return PASS;
  const win=plays.filter(x=>L+x.pv.swing>0).sort((x,y)=>x.cost-y.cost||y.pv.swing-x.pv.swing);
  if(win.length&&(mustWin||win[0].cost<=AIR.overtake||win[0].cost<=R+2))return win[0].a;
  if(mustWin||S.round===3){let pot=0,pc=me.pc,free=me.field.filter(x=>!x).length;for(const x of plays.slice().sort((a,b)=>b.pv.swing-a.pv.swing)){if(free<=0)break;if(x.cost<=pc){pot+=Math.max(0,x.pv.swing);pc-=x.cost;free--}}
   if(L+pot>0)return plays.slice().sort((x,y)=>y.pv.swing/(y.cost+1)-x.pv.swing/(x.cost+1))[0].a}
  return PASS}
 if(canLose){const lead=AIR.lead[prof]||4;
  // na frente: passa cedo se a vantagem é boa ou se já gastou mais que o oponente (ele que gaste para virar)
  if(L>=lead||(L>0&&R<=AIR.resPass))return PASS;
  // atrás: só continua se a jogada for eficiente e não deixar a reserva muito abaixo da do oponente
  const best=plays[0],eff=best.pv.swing/Math.max(1,best.cost);
  if(L<=0&&(R-best.cost<-AIR.resGap||eff<AIR.minEff)&&me.wins+0<=foe.wins+1&&!(me.wins===0&&foe.wins===0&&S.round===1&&L>-3))return PASS;
  if(me.wins>=1&&L<=-AIR.giveUp)return PASS}
 return plays[0].a}

/* ---------- ações legais (a IA só escolhe entre estas) ---------- */
function legalActions(S,side){const out=[];if(S.mode==='rounds'&&!S.winner&&S.active===side&&S.phase==='mulligan')return[{type:'MULLIGAN',side,uids:[]}];if(!S.winner&&S.active===side&&S.phase==='scry'&&S.scryOffer)return S.scryOffer.cards.map(c=>({type:'SCRY',side,uid:c.uid}));if(S.winner||S.active!==side||S.phase!=='plan')return out;const sd=S.sides[side];
 for(const c of sd.hand)for(let s=0;s<RULES.SLOTS;s++){if(!canPlay(S,side,c.uid,s).ok)continue;
  if(TARGETED[c.def]){const ts=targetsFor(S,side,c.def,s);if(ts.length){for(const t of ts)out.push({type:'PLAY',side,uid:c.uid,slot:s,target:t});continue}}
  out.push({type:'PLAY',side,uid:c.uid,slot:s})}
 if(canProtocol(S,side).ok)out.push({type:'PROTOCOL',side});for(const c of sd.hand)if(c.def==='001'&&!S.scp001.used)out.push({type:'USE_001',side,uid:c.uid});out.push({type:S.mode==='rounds'?'PASS':'END_TURN',side});return out}

/* ---------- IA: três perfis, mesmas regras do jogador, sem ver o baralho ---------- */
// valor das palavras-chave para a IA comum (genérico: nenhuma regra por carta)
function kwPlayValue(S,side,def,a,opp,profile){const me=S.sides[side],foe=S.sides[other(side)];let v=0;
 for(const e of DEFS[def].kw||[]){const n=e.n||0;
  if(e.k==='regeneracao')v+=n*1.2+(profile==='defensive'?1:0);
  else if(e.k==='protecao')v+=n*2+(profile==='defensive'?1:0);
  else if(e.k==='cura'){let m=0;for(const x of me.field)if(x)m=Math.max(m,Math.min(n,x.maxHp-x.hp));v+=m*1.1}
  else if(e.k==='reforco')v+=me.field.some(Boolean)?n*1.6:0;
  else if(e.k==='veneno')v+=n*.9+(opp?1:0);
  else if(e.k==='drenar')v+=n*.7;
  else if(e.k==='furia_x')v+=n*.5;
  else if(e.k==='devastar')v+=n*foe.field.filter(Boolean).length*.9;
  else if(e.k==='retaliacao')v+=n*1.2;
  else if(e.k==='execucao')v+=n*(foe.field.some(x=>x&&x.hp<x.maxHp)?1.2:.5);
  else if(e.k==='entra_banir'){if(a.target!=null){const t=findUnit(S,a.target).unit;v+=t.atk*2+t.hp+4}else v-=5}
  else if(e.k==='incendiar')v+=n*foe.field.filter(Boolean).length*1.6;
  else if(e.k==='enfraquecer'||e.k==='silenciar'){if(a.target!=null)v+=targetValue(S,side,def,a.target)*(e.k==='silenciar'?.35:.6);else v-=3}}
 return v}
function aiScore(S,side,a,profile){
 const me=S.sides[side],foe=S.sides[other(side)];
 if(a.type==='END_TURN')return 0;
 if(a.type==='USE_001')return 1000;
 if(a.type==='PROTOCOL'){const th=profile==='defensive'?4:profile==='aggressive'?7:9;return me.rr>=th?20+me.rr:-1}
 const card=me.hand.find(c=>c.uid===a.uid),d=DEFS[card.def],opp=foe.field[a.slot];
 let s=d.atk*1.2+d.hp*.7+d.cost*.5;
 if(!opp)s+=d.atk*(profile==='aggressive'?1.8:.8);else s+=profile==='defensive'?2.2:.4;
 s+=kwPlayValue(S,side,card.def,a,opp,profile);
 const after=me.rr+d.risk;
 if(profile==='defensive')s-=d.risk*2.2+(after>=7?6:0);
 else if(profile==='aggressive')s-=d.risk*.6;
 else s+=d.risk*.5; // instável: aceita risco
 if(after>=RULES.RR_MAX&&profile!=='unstable')s-=60;
 if(after>=RULES.RR_MAX&&profile==='unstable'&&!unitsOf(S,side).some(u=>DEFS[u.def].breach)&&card.def!=='106')s-=8;
 return s}
function scryValue(S,side,def){const d=DEFS[def],pc=S.sides[side].pcMax;return d.atk*1.2+d.hp*.7+(d.cost<=pc?2:0)-Math.max(0,d.cost-pc)*1.5}
function aiChoose(S,side){if(S.mode==='rounds')return aiChooseR(S,side);if(S.phase==='scry'&&S.scryOffer&&S.active===side){const c=S.scryOffer.cards.slice().sort((a,b)=>scryValue(S,side,b.def)-scryValue(S,side,a.def))[0];return{type:'SCRY',side,uid:c.uid}}
 const profile=S.profiles[side]||'aggressive',acts=legalActions(S,side);let best=null,bs=-1e9;
 for(const a of acts){const sc=aiScore(S,side,a,profile);if(sc>bs){bs=sc;best=a}}
 return best&&bs>0?best:{type:'END_TURN',side}}

return{AIR,RROUND,powerOf,previewPlay,EXCLUSIVE,CLASS_KW,atkOf,RARITY,COLLECTIBLE,TARGETED,targetsFor,autoTarget,silenced,handCount,previewCombat,attackTarget,RULES,DEFS,GLOSS,KW,DECK_TEST,pestTargets,autoPest,hasAb,create,start,dispatch,legalActions,canPlay,canProtocol,corrosionTargets,aiChoose,aiScore,snap,findUnit,isBlocked,other}
});
