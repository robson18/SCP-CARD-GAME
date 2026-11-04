// aplica um conjunto de ajustes ao motor (para testes). Uso: require('./variant.js')(nome)
const E=require('../src/engine.js');
const V={
 v3:{defs:{'682':{atk:6,hp:10},'049':{atk:3,hp:3,risk:3},'106':{atk:3},'119':{cost:4,risk:1},'060':{hp:7,risk:2},'082':{atk:6,risk:1},'096':{risk:2},'138':{atk:2},'088':{hp:7},'007':{hp:6},'075':{risk:0}},tokenCap:2,keepFree:1},
 v2:{defs:{'682':{atk:6,hp:10},'049':{atk:3,hp:3},'106':{atk:3},'119':{cost:4,risk:1},'060':{hp:7,risk:2},'082':{atk:6,risk:1},'096':{risk:2},'138':{atk:2},'088':{hp:7}},tokenCap:2,keepFree:1},
 v1:{defs:{'682':{atk:7,hp:10},'049':{atk:3},'106':{atk:3},'119':{cost:4,risk:1},'060':{hp:7,risk:2},'082':{atk:6,risk:1},'096':{risk:2},'138':{atk:2},'088':{hp:7}},tokenCap:2},
};
module.exports=function(name){const v=V[name];if(!v)return;for(const id in v.defs)Object.assign(E.DEFS[id],v.defs[id]);if(v.tokenCap!=null)E.RULES.TOKEN_CAP=v.tokenCap;if(v.keepFree)E.RULES.TOKEN_KEEP_FREE=1};
module.exports.V=V;
