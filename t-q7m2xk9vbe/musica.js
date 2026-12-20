// Música dos discos: links para streaming (do disco e de cada música), faixas e lados (iTunes + MusicBrainz), sugestão do dia,
// resumo do ano e ligações na estante. Só funções puras: a app faz os pedidos à rede e guarda os dados.
// Partilhado entre a app e o teste (tools/testar_musica.js). Precisa de norm() de pesquisa.js.
var _norm=typeof norm!=='undefined'?norm:require('./pesquisa.js').norm;

const DIA=864e5;

// Minutos e segundos: 256000 -> "4:16"; horas quando passa de 60 min.
function fmtTempo(ms){ms=Math.max(0,Math.round((ms||0)/1000));const h=Math.floor(ms/3600),m=Math.floor(ms%3600/60),s=ms%60;
  return h?`${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`:`${m}:${String(s).padStart(2,'0')}`}
function duracao(v){return (v&&v.faixas||[]).reduce((a,f)=>a+(f.ms||0),0)}

// Links que abrem a app de cada serviço no iPhone, sem chave nem conta.
function linksStreaming(v){
  const q=[v.artista,v.album].filter(Boolean).join(' ').trim(),e=encodeURIComponent(q);
  if(!q)return [];
  return [
    {id:'spotify',nome:'Spotify',url:`https://open.spotify.com/search/${e}`},
    {id:'ytmusic',nome:'YouTube Music',url:`https://music.youtube.com/search?q=${e}`},
    {id:'youtube',nome:'YouTube',url:`https://www.youtube.com/results?search_query=${encodeURIComponent(q+' full album')}`},
    {id:'apple',nome:'Apple Music',url:v.appleUrl||`https://music.apple.com/pt/search?term=${e}`},
  ];
}

// Links de uma música do disco: Spotify e YouTube por pesquisa (artista + música); Apple Music abre a própria música
// quando a Apple a deu (f.apple), senão também por pesquisa.
function linksFaixa(v,f){
  const t=String(f&&f.t||'').trim();if(!t)return [];
  const q=[v&&v.artista,t].filter(Boolean).join(' ').trim(),e=encodeURIComponent(q);
  return [
    {id:'spotify',nome:'Spotify',url:`https://open.spotify.com/search/${e}`},
    {id:'youtube',nome:'YouTube',url:`https://www.youtube.com/results?search_query=${e}`},
    {id:'apple',nome:'Apple Music',url:f.apple||`https://music.apple.com/pt/search?term=${e}`},
  ];
}

// Tira "(Remastered)", "[Deluxe Edition]", "- 2019 Mix" para comparar nomes de álbuns.
const limpaAlbum=s=>_norm(String(s||'').replace(/\s*[\(\[][^\)\]]*[\)\]]\s*/g,' ').replace(/\s+-\s+.*$/,''));
function parecido(a,b){a=limpaAlbum(a);b=limpaAlbum(b);if(!a||!b)return 0;if(a===b)return 3;if(a.includes(b)||b.includes(a))return 2;
  const wa=a.split(' '),wb=new Set(b.split(' '));const c=wa.filter(w=>wb.has(w)).length;return c/Math.max(wa.length,wb.size)>=.5?1:0}

// Resultados da pesquisa de álbuns do iTunes -> candidatos ordenados (o melhor primeiro). Álbum ou artista sem semelhança: fora
// (a Apple PT não tem alguns discos, como o Dark Side of the Moon, e devolvia um EP de outro artista com o mesmo nome).
function escolherItunes(results,artista,album){
  return (results||[]).filter(r=>r&&r.collectionId).map(r=>{
    const pa=parecido(r.collectionName,album),pb=artista?parecido(r.artistName,artista):1;
    return {r,p:pa*2+pb-(/karaoke|tribute|instrumental|cover/i.test(r.collectionName+' '+r.artistName)?6:0)}})
    .filter(x=>x.p>=3&&parecido(x.r.collectionName,album)>0&&(!artista||parecido(x.r.artistName,artista)>0)).sort((a,b)=>b.p-a.p).map(x=>x.r);
}

// Lookup do iTunes (entity=song) -> faixas.
function faixasItunes(results){
  return (results||[]).filter(r=>r.wrapperType==='track'&&r.kind!=='music-video').sort((a,b)=>(a.discNumber-b.discNumber)||(a.trackNumber-b.trackNumber))
    .map(r=>({t:r.trackName,ms:r.trackTimeMillis||0,d:r.discNumber||1,prev:r.previewUrl||'',apple:r.trackViewUrl||''}));
}

// Release do MusicBrainz (inc=recordings+artist-credits+artist-rels+recording-level-rels) -> faixas com lado e pessoas.
const PAPEIS={instrument:'músico',vocal:'voz',producer:'produção',engineer:'engenharia de som',mix:'mistura',mastering:'masterização',
  arranger:'arranjos',conductor:'maestro',orchestrator:'orquestração',performer:'intérprete',recording:'gravação',photography:'fotografia',design:'design','art direction':'direção de arte',composer:'composição',writer:'autoria',lyricist:'letra'};
function dadosMB(rel){
  const faixas=[],pessoas=new Map();
  const add=(x)=>{if(!x||x['target-type']!=='artist'||!x.artist)return;const k=x.artist.name;const p=PAPEIS[x.type]||x.type;
    const papel=x.type==='instrument'&&x.attributes&&x.attributes.length?x.attributes.join(', '):p;
    if(!pessoas.has(k))pessoas.set(k,new Set());pessoas.get(k).add(papel)};
  (rel.relations||[]).forEach(add);
  (rel.media||[]).forEach((m,mi)=>(m.tracks||[]).forEach(t=>{
    const num=String(t.number||''),L=/^[A-Za-z]/.test(num)?num[0].toUpperCase():'';
    faixas.push({t:t.title,ms:t.length||(t.recording&&t.recording.length)||0,d:m.position||mi+1,lado:L,num});
    ((t.recording&&t.recording.relations)||[]).forEach(add);
  }));
  return {faixas,pessoas:[...pessoas].map(([nome,ps])=>({nome,papel:[...ps].join(', ')}))};
}
// Junta as amostras do iTunes às faixas do MusicBrainz (pelo nome da faixa).
function juntarFaixas(mb,it){
  if(!mb||!mb.length)return it||[];
  const pool=(it||[]).map(f=>({k:_norm(f.t).replace(/ remaster.*| \d{4} mix.*/,''),f}));
  return mb.map(f=>{const k=_norm(f.t);const m=pool.find(x=>x.k===k)||pool.find(x=>x.k.startsWith(k)||k.startsWith(x.k));
    const o={...f};if(m&&m.f.prev)o.prev=m.f.prev;if(m&&m.f.apple)o.apple=m.f.apple;if(!o.ms&&m)o.ms=m.f.ms;return o});
}

// Faixas -> lados do disco. Com letras do MusicBrainz (A1, B1...) usa-as; sem elas, divide cada disco a meio da duração.
function lados(faixas){
  faixas=faixas||[];if(!faixas.length)return [];
  if(faixas.every(f=>f.lado)){const out=[];for(const f of faixas){let s=out[out.length-1];if(!s||s.lado!==f.lado)out.push(s={lado:f.lado,faixas:[],ms:0,aprox:false});s.faixas.push(f);s.ms+=f.ms||0}return out}
  const discos=[...new Set(faixas.map(f=>f.d||1))],out=[];let letra=65;
  for(const d of discos){const fs=faixas.filter(f=>(f.d||1)===d),tot=fs.reduce((a,f)=>a+(f.ms||0),0);
    let acc=0,cut=fs.length;
    for(let i=0;i<fs.length;i++){acc+=fs[i].ms||0;if(acc>=tot/2){cut=(acc-tot/2)<(tot/2-(acc-(fs[i].ms||0)))?i+1:i;break}}
    if(cut<=0)cut=1;if(cut>=fs.length&&fs.length>1)cut=fs.length-1;
    for(const part of [fs.slice(0,cut),fs.slice(cut)])if(part.length)out.push({lado:String.fromCharCode(letra++),faixas:part,ms:part.reduce((a,f)=>a+(f.ms||0),0),aprox:true});
  }
  return out;
}

// Audições: lista de {t, nota}.
const ouvidas=v=>(v&&Array.isArray(v.ouvi)?v.ouvi:[]);
const ultima=v=>ouvidas(v).reduce((m,o)=>Math.max(m,o.t||0),0);
function ouviNoDia(v,agora){const d=new Date(agora);d.setHours(0,0,0,0);return ouvidas(v).some(o=>o.t>=+d&&o.t<+d+DIA)}

// "O que ponho hoje?": só discos que tem (não os desejos). Filtros: tempo ('', 'curto' <=40 min, 'longo' >40 min) e género.
// Dá mais hipóteses aos que não toca há mais tempo; os que nunca ouviu contam como esquecidos há 1 ano.
function sugerir(items,f,agora,rnd,evitar){
  f=f||{};rnd=rnd||Math.random;
  let pool=(items||[]).filter(v=>!v.quero&&(v.artista||v.album||v.capa));
  if(f.genero)pool=pool.filter(v=>v.genero===f.genero);
  if(f.tempo){pool=pool.filter(v=>{const d=duracao(v);return d&&(f.tempo==='curto'?d<=40*60e3:d>40*60e3)})}
  if(evitar&&pool.length>1)pool=pool.filter(v=>v.id!==evitar);
  if(!pool.length)return null;
  const w=pool.map(v=>{const u=ultima(v);const dias=u?(agora-u)/DIA:365;return Math.max(.5,Math.min(dias,730))});
  let r=rnd()*w.reduce((a,b)=>a+b,0),i=0;while(i<pool.length-1&&(r-=w[i])>0)i++;
  const v=pool[i],u=ultima(v);
  const dias=u?Math.floor((agora-u)/DIA):null;
  const motivo=u===0?'Ainda não registaste nenhuma audição deste disco.':dias===0?'Já o ouviste hoje, mas apetece outra vez.':dias===1?'Ouviste-o ontem.':dias<60?`Ouviste-o há ${dias} dias.`:`Não o ouves há ${Math.round(dias/30)} meses.`;
  return {disco:v,motivo};
}

// Resumo de um ano (e da coleção toda).
function resumo(items,ano,agora){
  const tem=(items||[]).filter(v=>!v.quero),ini=+new Date(ano,0,1),fim=+new Date(ano+1,0,1);
  const porDisco=tem.map(v=>({v,n:ouvidas(v).filter(o=>o.t>=ini&&o.t<fim).length})).filter(x=>x.n);
  const audicoes=porDisco.reduce((a,x)=>a+x.n,0);
  const tempo=porDisco.reduce((a,x)=>a+x.n*duracao(x.v),0);
  const top=[...porDisco].sort((a,b)=>b.n-a.n||ultima(b.v)-ultima(a.v)).slice(0,5);
  const nunca=tem.filter(v=>!ouvidas(v).length).length;
  const esquecidos=tem.filter(v=>{const u=ultima(v);return u&&agora-u>180*DIA}).length;
  const comprados=tem.filter(v=>(v.comprado||v.criado)>=ini&&(v.comprado||v.criado)<fim).length;
  const gen={};tem.forEach(v=>{if(v.genero)gen[v.genero]=(gen[v.genero]||0)+1});
  const generos=Object.entries(gen).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const art={};tem.forEach(v=>{const k=(v.artista||'').trim();if(k)art[k]=(art[k]||0)+1});
  const artistas=Object.entries(art).filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1]).slice(0,5);
  return {ano,total:tem.length,audicoes,discosOuvidos:porDisco.length,tempo,top,nunca,esquecidos,comprados,generos,artistas};
}

// Ligações na estante: pessoas (dos créditos) que aparecem em discos de pelo menos 2 artistas diferentes da coleção.
function ligacoes(items){
  const m=new Map();
  for(const v of (items||[]).filter(v=>!v.quero&&Array.isArray(v.pessoas))){
    const a=_norm(v.artista);
    for(const p of v.pessoas){if(!p||!p.nome||_norm(p.nome)===a)continue;
      if(!m.has(p.nome))m.set(p.nome,{nome:p.nome,discos:[],artistas:new Set(),papeis:new Set()});
      const x=m.get(p.nome);if(!x.discos.includes(v))x.discos.push(v);x.artistas.add(a);String(p.papel||'').split(', ').forEach(z=>z&&x.papeis.add(z))}
  }
  return [...m.values()].filter(x=>x.artistas.size>=2).sort((a,b)=>b.artistas.size-a.artistas.size||b.discos.length-a.discos.length)
    .map(x=>({nome:x.nome,discos:x.discos,papeis:[...x.papeis]}));
}

if(typeof module!=='undefined')module.exports={fmtTempo,duracao,linksStreaming,linksFaixa,escolherItunes,faixasItunes,dadosMB,juntarFaixas,lados,ouviNoDia,ultima,sugerir,resumo,ligacoes,limpaAlbum};
