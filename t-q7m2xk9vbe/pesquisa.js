// Pesquisa por nome que aceita erros de escrita, acentos e maiúsculas.
// "beatls abey" encontra "The Beatles – Abbey Road". Partilhado entre a app e o teste (tools/testar_pesquisa.js).

// Texto só com letras e números, sem acentos, em minúsculas, sem "The" no início.
function norm(s){return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/^the\s+/,'').replace(/[^a-z0-9]+/g,' ').trim()}

// Distância de edição (trocas de letras vizinhas contam como 1). Para cedo quando passa de max.
function distancia(a,b,max){
  if(Math.abs(a.length-b.length)>max)return max+1;
  let p2=null,p=[];for(let j=0;j<=b.length;j++)p[j]=j;
  for(let i=1;i<=a.length;i++){
    const c=[i];let mn=i;
    for(let j=1;j<=b.length;j++){
      let v=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));
      if(p2&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,p2[j-2]+1);
      c[j]=v;if(v<mn)mn=v;
    }
    if(mn>max)return max+1;p2=p;p=c;
  }
  return p[b.length];
}

// Erros aceites por palavra: nenhum até 3 letras, 1 até 6, 2 a partir de 7.
const tolerancia=n=>n<4?0:n<7?1:2;

// Quão bem uma palavra da pesquisa bate no texto: 3 início de palavra, 2 dentro, 1 com erros, 0 não bate.
function pontosPalavra(q,palavras,junto){
  let best=0;
  for(const w of palavras){if(w.startsWith(q))return 3;if(w.includes(q))best=2}
  if(best||junto.includes(q))return 2;      // "acdc" encontra "AC/DC"
  const t=tolerancia(q.length);if(!t)return 0;
  for(const w of palavras){
    if(distancia(q,w,t)<=t)return 1;
    if(w.length>q.length&&(distancia(q,w.slice(0,q.length),t)<=t||distancia(q,w.slice(0,q.length+1),t)<=t))return 1;  // palavra ainda a meio
  }
  return 0;
}

// Devolve uma função disco -> pontos (0 = não aparece). Todas as palavras escritas têm de bater.
function procurar(texto){
  const qs=norm(texto).split(' ').filter(Boolean);
  return v=>{
    if(!qs.length)return 1;
    const h=norm([v.artista,v.album,v.notas].join(' ')),palavras=h.split(' '),junto=h.replace(/ /g,'');
    let total=0;
    for(const q of qs){const p=pontosPalavra(q,palavras,junto);if(!p)return 0;total+=p}
    return total;
  };
}
if(typeof module!=='undefined')module.exports={norm,distancia,procurar};
