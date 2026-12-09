// Teste da pesquisa da app dos vinis (v-oljj43beuj/pesquisa.js).
// Correr na raiz do repo: node tools/testar_pesquisa.js  (sai com 1 se algum caso falhar)
const {procurar}=require('../v-oljj43beuj/pesquisa.js');
const discos=[
  {id:1,artista:'The Beatles',album:'Abbey Road'},
  {id:2,artista:'The Beatles',album:'Revolver'},
  {id:3,artista:'AC/DC',album:'Back in Black'},
  {id:4,artista:'Amália Rodrigues',album:'Com que voz'},
  {id:5,artista:'Pink Floyd',album:'The Dark Side of the Moon'},
  {id:6,artista:'Fleetwood Mac',album:'Rumours'},
  {id:7,artista:'Madredeus',album:'O Espírito da Paz'},
  {id:8,artista:'Beach House',album:'Bloom',notas:'edição azul'},
  {id:9,artista:'',album:''},
];
// [pesquisa, ids que têm de aparecer, ids que não podem aparecer, id que tem de vir em 1.º (opcional)]
const casos=[
  ['beatls abey',[1],[2,8]],
  ['abbey road',[1],[2,3]],
  ['BEATLES',[1,2],[3,8],null],
  ['amalia',[4],[]],
  ['Amália com que voz',[4],[1]],
  ['acdc',[3],[]],
  ['ac dc back',[3],[]],
  ['pink floid',[5],[6]],
  ['dark side moon',[5],[]],
  ['fleetwod',[6],[]],
  ['rumors',[6],[]],
  ['madredeis',[7],[]],
  ['espirito',[7],[]],
  ['revolver',[2],[1]],
  ['azul',[8],[]],
  ['blo',[8],[]],
  ['rev',[2],[]],
  ['xyz',[],[1,2,3,4,5,6,7,8,9]],
  ['metallica',[],[1,2,3,4,5,6,7,8,9]],
  ['beat',[1,2],[],1],   // "Beach House" pode aparecer (1 letra de diferença), mas depois dos Beatles
];
let falhas=0;
for(const [q,sim,nao,primeiro] of casos){
  const f=procurar(q),r=discos.map(v=>[f(v),v.id]).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
  const erro=sim.filter(i=>!r.includes(i)).map(i=>`falta ${i}`).concat(nao.filter(i=>r.includes(i)).map(i=>`não devia ter ${i}`));
  if(primeiro&&r[0]!==primeiro)erro.push(`1.º devia ser ${primeiro}`);
  if(erro.length){falhas++;console.log(`FALHOU "${q}": ${erro.join(', ')} (deu ${r.join(',')||'nada'})`)}
  else console.log(`ok     "${q}" -> ${r.join(',')||'nada'}`);
}
console.log(falhas?`FALHOU: ${falhas} de ${casos.length}`:`OK: ${casos.length} casos`);
process.exit(falhas?1:0);
