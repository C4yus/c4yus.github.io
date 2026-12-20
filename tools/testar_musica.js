// Teste das funções de música da app dos vinis (v-oljj43beuj/musica.js): escolha do álbum no iTunes,
// faixas e lados (MusicBrainz), sugestão do dia, resumo do ano e ligações na estante.
// Correr na raiz do repo: node tools/testar_musica.js  (sai com 1 se algum caso falhar)
const M=require('../v-oljj43beuj/musica.js');
let falhas=0,n=0;
const ok=(cond,txt)=>{n++;if(cond)console.log('ok     '+txt);else{falhas++;console.log('FALHOU '+txt)}};
const DIA=864e5,agora=+new Date(2026,11,9,21,0);

// Links
const L=M.linksStreaming({artista:'The Beatles',album:'Abbey Road'});
ok(L.length===4&&L[0].url==='https://open.spotify.com/search/The%20Beatles%20Abbey%20Road','links: Spotify com pesquisa codificada');
ok(L[2].url.includes('full%20album'),'links: YouTube procura o álbum completo');
ok(M.linksStreaming({artista:'X',album:'Y',appleUrl:'https://music.apple.com/pt/album/1'})[3].url==='https://music.apple.com/pt/album/1','links: usa o link da Apple Music quando já o tem');
ok(M.linksStreaming({}).length===0,'links: sem nomes não há links');
const LF=M.linksFaixa({artista:'The Beatles',album:'Abbey Road'},{t:'Here Comes the Sun'});
ok(LF.length===3&&LF[0].url==='https://open.spotify.com/search/The%20Beatles%20Here%20Comes%20the%20Sun','música: Spotify procura artista e música');
ok(LF[1].url==='https://www.youtube.com/results?search_query=The%20Beatles%20Here%20Comes%20the%20Sun','música: YouTube procura artista e música');
ok(LF[2].url==='https://music.apple.com/pt/search?term=The%20Beatles%20Here%20Comes%20the%20Sun','música: Apple Music por pesquisa sem link próprio');
ok(M.linksFaixa({artista:'X'},{t:'Y',apple:'https://music.apple.com/pt/album/1?i=2'})[2].url==='https://music.apple.com/pt/album/1?i=2','música: Apple Music abre a própria música quando a Apple a deu');
ok(M.linksFaixa({artista:'X'},{t:''}).length===0,'música: sem nome não há links');
ok(M.linksFaixa({},{t:'Fado & Saudade?'})[0].url==='https://open.spotify.com/search/Fado%20%26%20Saudade%3F','música: sem artista usa só o nome, com & e ? codificados');

// Escolha no iTunes
const it=[
  {collectionId:1,collectionName:'Abbey Road (Karaoke Version)',artistName:'Karaoke Stars'},
  {collectionId:2,collectionName:'Abbey Road (Remastered)',artistName:'The Beatles'},
  {collectionId:3,collectionName:'Let It Be',artistName:'The Beatles'},
  {collectionId:4,collectionName:'Abbey Road (Super Deluxe Edition)',artistName:'The Beatles'},
];
const c=M.escolherItunes(it,'The Beatles','Abbey Road');
ok(c[0].collectionId===2,'iTunes: escolhe o original remasterizado primeiro');
ok(!c.some(r=>r.collectionId===1),'iTunes: deita fora o karaoke');
ok(!c.some(r=>r.collectionId===3),'iTunes: deita fora outro álbum do mesmo artista');
ok(M.escolherItunes([{collectionId:7,collectionName:'Dark Side of the Moon - EP',artistName:'K-Band'}],'Pink Floyd','The Dark Side of the Moon').length===0,'iTunes: mesmo nome de álbum mas outro artista fica de fora');
ok(M.escolherItunes(it,'Pink Floyd','The Wall').length===0,'iTunes: sem nada parecido devolve vazio');
ok(M.escolherItunes([{collectionId:9,collectionName:'Com Que Voz',artistName:'Amália Rodrigues'}],'Amalia Rodrigues','com que voz').length===1,'iTunes: acentos e maiúsculas não atrapalham');

// Faixas do iTunes
const fi=M.faixasItunes([{wrapperType:'collection'},{wrapperType:'track',kind:'song',trackName:'Something',trackTimeMillis:182000,trackNumber:2,discNumber:1,previewUrl:'p2'},{wrapperType:'track',kind:'song',trackName:'Come Together',trackTimeMillis:259000,trackNumber:1,discNumber:1,previewUrl:'p1',trackViewUrl:'https://music.apple.com/pt/album/x?i=1'}]);
ok(fi.length===2&&fi[0].t==='Come Together'&&fi[0].prev==='p1','iTunes: faixas por ordem e com amostra');
ok(fi[0].apple==='https://music.apple.com/pt/album/x?i=1'&&fi[1].apple==='','iTunes: guarda o link de cada música');

// MusicBrainz
const rel={relations:[{type:'mastering','target-type':'artist',artist:{name:'Stan Ricker'}}],media:[{position:1,tracks:[
  {number:'A1',title:'Come Together',length:256000,recording:{relations:[{type:'engineer','target-type':'artist',artist:{name:'Geoff Emerick'}},{type:'instrument','target-type':'artist',attributes:['electric guitar'],artist:{name:'George Harrison'}}]}},
  {number:'A2',title:'Something',length:182000,recording:{relations:[]}},
  {number:'B1',title:'Here Comes the Sun',length:185000,recording:{relations:[{type:'engineer','target-type':'artist',artist:{name:'Geoff Emerick'}}]}}]}]};
const mb=M.dadosMB(rel);
ok(mb.faixas.map(f=>f.lado).join('')==='AAB','MusicBrainz: lados A e B pelas letras');
ok(mb.pessoas.find(p=>p.nome==='Geoff Emerick').papel==='engenharia de som','MusicBrainz: papel em português');
ok(mb.pessoas.find(p=>p.nome==='George Harrison').papel==='electric guitar','MusicBrainz: instrumento como papel');
ok(mb.pessoas.length===3,'MusicBrainz: pessoas sem repetir');
const j=M.juntarFaixas(mb.faixas,[{t:'Come Together (Remastered 2009)',ms:259000,prev:'p1',apple:'a1'},{t:'Something',ms:182000,prev:'p2'}]);
ok(j[0].prev==='p1'&&j[1].prev==='p2'&&!j[2].prev,'juntar: amostras do iTunes nas faixas do MusicBrainz');
ok(j[0].apple==='a1'&&!j[1].apple&&!j[2].apple,'juntar: link da Apple de cada música passa para as faixas do MusicBrainz');
const S=M.lados(j);
ok(S.length===2&&S[0].lado==='A'&&S[0].faixas.length===2&&!S[0].aprox&&S[0].ms===438000,'lados: verdadeiros com duração');

// Lados sem letras: divide a meio
const sem=[{t:'1',ms:300000,d:1},{t:'2',ms:300000,d:1},{t:'3',ms:300000,d:1},{t:'4',ms:300000,d:1},{t:'5',ms:240000,d:2},{t:'6',ms:240000,d:2}];
const S2=M.lados(sem);
ok(S2.map(s=>s.lado+s.faixas.length).join(' ')==='A2 B2 C1 D1'&&S2[0].aprox,'lados: sem letras, cada disco dividido a meio (LP duplo dá A B C D)');
ok(M.lados([{t:'só',ms:100}]).length===1,'lados: uma faixa só dá um lado');
ok(M.lados([]).length===0,'lados: sem faixas não há lados');
ok(M.fmtTempo(256000)==='4:16'&&M.fmtTempo(3725000)==='1:02:05','tempo: formato m:ss e h:mm:ss');

// Sugestão
const disc=(id,o)=>({id,artista:'A'+id,album:'B'+id,...o});
const col=[
  disc('ontem',{ouvi:[{t:agora-1*DIA}],faixas:[{ms:30*60e3}],genero:'Rock'}),
  disc('antigo',{ouvi:[{t:agora-400*DIA}],faixas:[{ms:50*60e3}],genero:'Jazz'}),
  disc('nunca',{faixas:[{ms:35*60e3}],genero:'Rock'}),
  disc('desejo',{quero:true}),
];
let cont={};for(let i=0;i<2000;i++){const s=M.sugerir(col,{},agora,Math.random);cont[s.disco.id]=(cont[s.disco.id]||0)+1}
ok(!cont.desejo,'sugerir: nunca sugere discos da lista de desejos');
ok(cont.nunca>cont.ontem*20&&cont.antigo>cont.ontem*20,'sugerir: os esquecidos saem muito mais vezes que o de ontem');
ok(M.sugerir(col,{tempo:'curto'},agora,()=>0.99).disco.id!=='antigo','sugerir: filtro até 40 min');
ok(M.sugerir(col,{tempo:'longo'},agora,()=>0).disco.id==='antigo','sugerir: filtro mais de 40 min');
ok(M.sugerir(col,{genero:'Jazz'},agora,()=>0.5).disco.id==='antigo','sugerir: filtro de género');
ok(M.sugerir(col,{genero:'Fado'},agora)===null,'sugerir: sem discos no filtro devolve nada');
ok(M.sugerir(col,{genero:'Rock'},agora,()=>0,'nunca').disco.id==='ontem','sugerir: "Outro" evita repetir o mesmo');
ok(/13 meses/.test(M.sugerir(col,{genero:'Jazz'},agora).motivo),'sugerir: motivo em meses');
ok(/nenhuma audição/.test(M.sugerir([disc('n',{})],{},agora).motivo),'sugerir: motivo para nunca ouvido');
ok(M.ouviNoDia(col[0],agora)===false&&M.ouviNoDia({ouvi:[{t:agora-3600e3}]},agora)===true,'ouviNoDia: hoje sim, ontem não');

// Resumo
const r=M.resumo(col,2026,agora);
ok(r.total===3&&r.audicoes===1&&r.discosOuvidos===1&&r.nunca===1&&r.esquecidos===1,'resumo: totais do ano');
ok(r.tempo===30*60e3,'resumo: tempo ouvido soma a duração do disco');
ok(r.generos[0][0]==='Rock'&&r.generos[0][1]===2,'resumo: géneros mais comuns');

// Ligações
const lig=M.ligacoes([
  disc('1',{artista:'The Beatles',pessoas:[{nome:'Geoff Emerick',papel:'engenharia de som'},{nome:'George Harrison',papel:'guitarra'}]}),
  disc('2',{artista:'The Beatles',pessoas:[{nome:'Geoff Emerick',papel:'engenharia de som'},{nome:'George Harrison',papel:'guitarra'}]}),
  disc('3',{artista:'Paul McCartney & Wings',pessoas:[{nome:'Geoff Emerick',papel:'produção'}]}),
  disc('4',{artista:'Elvis Costello',pessoas:[{nome:'Elvis Costello',papel:'voz'}]}),
  disc('5',{artista:'X',quero:true,pessoas:[{nome:'George Harrison',papel:'guitarra'}]}),
]);
ok(lig.length===1&&lig[0].nome==='Geoff Emerick'&&lig[0].discos.length===3,'ligações: só quem aparece em 2 artistas diferentes');
ok(lig[0].papeis.includes('produção')&&lig[0].papeis.includes('engenharia de som'),'ligações: junta os papéis');

console.log(falhas?`FALHOU: ${falhas} de ${n}`:`OK: ${n} casos`);
process.exit(falhas?1:0);
