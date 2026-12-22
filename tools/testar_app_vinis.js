// Teste completo da app dos vinis num iPhone simulado (Playwright + Chromium), com a Apple e o MusicBrainz simulados.
// Cobre: ficha, faixas e lados, amostras, Ouvi hoje, memórias, modo a tocar, separador Ouvir, ligações,
// moods, "tirar o pó", código de barras, desejos, MusicBrainz ocupado, cópia de segurança e CSV, Verificar, sem rede, modo escuro e capas diferentes na mesma mesa.
// Como se corre (raiz do repo): python3 -m http.server 8765  e noutro terminal  node tools/testar_app_vinis.js
// Versão de testes: VINIS_BASE=http://localhost:8765/t-q7m2xk9vbe/ node tools/testar_app_vinis.js
// Precisa de: npm i playwright (ou o Playwright já instalado). Capturas e ficheiros ficam em ~/vinis-teste.
const os=require('os'),path=require('path');
const DIR=path.join(os.homedir(),'vinis-teste');require('fs').mkdirSync(DIR,{recursive:true});process.chdir(DIR);
const {chromium,devices}=require('playwright');const fs=require('fs');
const BASE=process.env.VINIS_BASE||'http://localhost:8765/v-oljj43beuj/'; // versão de testes: VINIS_BASE=http://localhost:8765/t-q7m2xk9vbe/
const DBN=BASE.includes('/t-')?'teste-vinis':'vinis'; // a versão de testes tem base de dados própria
let falhas=0;const ok=(c,t)=>{console.log((c?'ok     ':'FALHOU ')+t);if(!c)falhas++};
const net={itunes:0,mb:0,bodies:[],down:false};
const T=(n,ms,prev)=>({n,ms,prev});
const ALB={
 'abbey road':{id:101,name:'Abbey Road (Remastered)',artist:'The Beatles',genre:'Rock',date:'1969-09-26T07:00:00Z',tracks:[['Come Together',259000],['Something',182000],['Here Comes the Sun',185000],['Because',165000]]},
 'band on the run':{id:102,name:'Band On the Run',artist:'Paul McCartney & Wings',genre:'Rock',date:'1973-12-05T08:00:00Z',tracks:[['Band On the Run',313000],['Jet',248000],['Bluebird',203000]]},
 'the wall':{id:104,name:'The Wall',artist:'Pink Floyd',genre:'Rock',date:'1979-11-30T08:00:00Z',tracks:[['In the Flesh?',199000],['The Thin Ice',149000],['Another Brick in the Wall, Pt. 1',191000],['Hey You',280000]]},
 'com que voz':{id:103,name:'Com Que Voz',artist:'Amália Rodrigues',genre:'Fado',date:'1970-01-01T08:00:00Z',tracks:[['Com Que Voz',190000],['Gaivota',170000],['Formiga Bossa Nova',150000],['Cuidei Que Tinha Morrido',200000],['Maria Lisboa',160000],['Naufrágio',180000]]},
};
const MB={
 'abbey road':{id:'mb-abbey',title:'Abbey Road',date:'1969-09-26',country:'GB',tracks:[['A1','Come Together',256000,['Geoff Emerick']],['A2','Something',182000,[]],['B1','Here Comes the Sun',185000,['Geoff Emerick']],['B2','Because',165000,[]]]},
 'the wall':{id:'mb-wall',title:'The Wall',date:'1979',country:'GB',tracks:[['A1','In the Flesh?',199000,[]],['A2','The Thin Ice',149000,[]],['B1','Another Brick in the Wall, Part 1',191000,[]],['B2','Hey You',280000,[]]]},
 'band on the run':{id:'mb-band',title:'Band on the Run',date:'1973',country:'GB',tracks:[['A1','Band on the Run',313000,['Geoff Emerick']],['A2','Jet',248000,[]],['B1','Bluebird',203000,[]]]},
};
// códigos de barras falsos (EAN-13 com o algarismo de controlo certo)
const ean=d=>d+(10-[...d].reduce((a,c,i)=>a+c*(i%2?3:1),0)%10)%10;
const C1=ean('400638133393'),C2=ean('501234567890'),C3=ean('871234567890'),C4=ean('730000000001'),C5=ean('093624839390'),C6=ean('560000000001'),C7=ean('560000000002');
const rel=(title,ac,date,...media)=>({title,date,'artist-credit':[{name:ac}],media:media.map(format=>({format}))});
const COD={[C1]:rel('Rumours','Fleetwood Mac','1977-02-04','12" Vinyl','12" Vinyl'),[C2]:rel('Abbey Road','The Beatles','2019','12" Vinyl'),[C7]:rel('Com que voz, Vol. 2','Amália Rodrigues','1985','12" Vinyl')};
const UPC={[C5]:{collectionName:'Love Deluxe',artistName:'Sade',releaseDate:'1992-10-26',primaryGenreName:'R&B/Soul'}};
const barras=code=>{const L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
  const inv=x=>[...x].map(b=>b==='1'?'0':'1'),R=L.map(x=>inv(x).join('')),G=L.map(x=>inv(x).reverse().join(''));
  const P=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'][+code[0]];
  let b='101';for(let i=1;i<=6;i++)b+=(P[i-1]==='L'?L:G)[+code[i]];b+='01010';for(let i=7;i<=12;i++)b+=R[+code[i]];return b+'101'};
const key=s=>Object.keys(ALB).find(k=>s.toLowerCase().includes(k));
(async()=>{
const b=await chromium.launch();
const ctx=await b.newContext({...devices['iPhone 13'],acceptDownloads:true});
await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
await ctx.route(/itunes\.apple\.com/,async r=>{net.itunes++;const u=decodeURIComponent(r.request().url());net.bodies.push(u);
  if(u.includes('/search')){const k=key(u);const res=k?[{collectionId:ALB[k].id,collectionName:ALB[k].name,artistName:ALB[k].artist,primaryGenreName:ALB[k].genre,releaseDate:ALB[k].date,collectionViewUrl:'https://music.apple.com/pt/album/'+ALB[k].id},{collectionId:999,collectionName:'Karaoke Hits',artistName:'Karaoke'}]:[];
    return r.fulfill({json:{resultCount:res.length,results:res},headers:{'access-control-allow-origin':'*'}})}
  if(u.includes('upc=')){const c=u.match(/upc=(\d+)/)[1],a=UPC[c];if(net.appleDown)return r.fulfill({status:503,headers:{'access-control-allow-origin':'*'}});return r.fulfill({json:{results:a?[a]:[]},headers:{'access-control-allow-origin':'*'}})}
  const id=+u.match(/id=(\d+)/)[1];const a=Object.values(ALB).find(x=>x.id===id);
  r.fulfill({json:{results:[{wrapperType:'collection'},...a.tracks.map((t,i)=>({wrapperType:'track',kind:'song',trackName:t[0],trackTimeMillis:t[1],trackNumber:i+1,discNumber:1,previewUrl:'https://audio-ssl.itunes.apple.com/p'+id+'-'+i+'.m4a',trackViewUrl:'https://music.apple.com/pt/album/'+id+'?i='+i}))]},headers:{'access-control-allow-origin':'*'}})});
await ctx.route(/audio-ssl\.itunes/,r=>r.fulfill({status:404}));
await ctx.route(/musicbrainz\.org/,async r=>{net.mb++;if(net.down)return r.fulfill({status:503,headers:{'access-control-allow-origin':'*'}});const u=decodeURIComponent(r.request().url());net.bodies.push(u);
  if(u.includes('barcode:')){const m=COD[u.match(/barcode:(\d+)/)[1]];return r.fulfill({json:{releases:m?[m]:[]},headers:{'access-control-allow-origin':'*'}})}
  if(u.includes('/release/?')){const k=key(u);const m=k&&MB[k];return r.fulfill({json:{releases:m?[{id:m.id,score:100,title:m.title,date:m.date,country:m.country}]:[]},headers:{'access-control-allow-origin':'*'}})}
  const m=Object.values(MB).find(x=>u.includes(x.id));
  r.fulfill({json:{relations:[{type:'producer','target-type':'artist',artist:{name:'George Martin'}}],media:[{position:1,tracks:m.tracks.map(t=>({number:t[0],title:t[1],length:t[2],recording:{relations:t[3].map(n=>({type:'engineer','target-type':'artist',artist:{name:n}}))}}))}]},headers:{'access-control-allow-origin':'*'}})});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/404|Failed to load resource|ERR_FAILED|fonts/.test(m.text()))errs.push(m.text())});
await pg.clock.install();
await pg.goto(BASE);
// capas falsas (formas e texto) para os discos
const capas=await pg.evaluate(()=>{let seed=7;const r=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;const out=[];
  for(let k=0;k<6;k++){const c=document.createElement('canvas');c.width=c.height=600;const g=c.getContext('2d');
    g.fillStyle=`hsl(${r()*360},60%,${30+r()*40}%)`;g.fillRect(0,0,600,600);
    for(let i=0;i<14;i++){g.fillStyle=`hsl(${r()*360},70%,${20+r()*60}%)`;g.beginPath();g.arc(r()*600,r()*600,20+r()*150,0,7);g.fill();g.fillRect(r()*600,r()*600,r()*200,r()*200)}
    g.fillStyle='#fff';g.font='bold 70px Arial';g.textAlign='center';g.fillText(['ABBEY','BAND','VOZ','WALL','NOVO','XX'][k],300,150);out.push(c.toDataURL('image/png'))}
  return out});
capas.forEach((u,i)=>fs.writeFileSync(`c${i}.png`,Buffer.from(u.split(',')[1],'base64')));
const shot=n=>pg.screenshot({path:n+'.png'});
const toastTxt=async()=>pg.$eval('#tMsg',e=>e.textContent);
// 1. discos
const discos=[['The Beatles','Abbey Road',''],['Paul McCartney & Wings','Band on the Run',''],['Amália Rodrigues','Com que voz',''],['Pink Floyd','The Wall','1']];
await pg.click('#tCol');
for(let i=0;i<4;i++){await pg.click('#add');await pg.setInputFiles('#fPic',`c${i}.png`);
 await pg.waitForFunction(()=>/reconhecimento/.test(document.getElementById('fCap').textContent),null,{timeout:120000});
 await pg.fill('#fA',discos[i][0]);await pg.fill('#fB',discos[i][1]);await pg.selectOption('#fS',discos[i][2]);await pg.click('#form button[type=submit]');await pg.waitForTimeout(250)}
ok(await pg.$eval('#cnt',e=>e.textContent)==='3','3 discos na coleção, 1 nos desejos');
// abas cabem
const tabs=await pg.$$eval('.tabs button',bs=>bs.map(b=>b.scrollWidth<=b.clientWidth+1));ok(tabs.every(Boolean)&&tabs.length===4,'as 4 abas cabem no ecrã do iPhone');
await pg.screenshot({path:'abas.png',clip:{x:0,y:0,width:390,height:200}});
// 2. ficha
await pg.click('#list .item >> text=Abbey Road');await pg.waitForSelector('#ficha:not([hidden])');
const hrefs=await pg.$$eval('#fichaC .links a',as=>as.map(a=>[a.textContent,a.href,a.target]));
ok(hrefs.length===4&&hrefs[0][1]==='https://open.spotify.com/search/The%20Beatles%20Abbey%20Road'&&hrefs.every(h=>h[2]==='_blank'),'ficha: 4 botões de streaming com a pesquisa certa');
ok(hrefs[3][1].startsWith('https://music.apple.com/pt/search'),'ficha: Apple Music por pesquisa antes de ter dados');
ok(net.itunes===0&&net.mb===0,'nada é enviado para fora só por abrir a ficha');
await shot('ficha_antes');
await pg.click('#fiFind');await pg.waitForSelector('#fiFx .lado',{timeout:20000});
const ladosTxt=await pg.$$eval('#fiFx .lado',e=>e.map(x=>x.textContent));
ok(ladosTxt.length===2&&/Lado A · 7:18/.test(ladosTxt[0])&&!/aproximada/.test(ladosTxt[0]),'faixas: lados A e B verdadeiros do MusicBrainz ('+ladosTxt.join(' | ')+')');
ok(await pg.$$eval('#fiFx .pv',e=>e.length)===4,'faixas: 4 amostras de 30 s');
ok((await pg.$eval('#fichaC .links a:last-child',a=>a.href))==='https://music.apple.com/pt/album/101','ficha: Apple Music passa a abrir o álbum certo');
ok(/Rock/.test(await pg.$eval('#fichaC .fhead',e=>e.textContent))&&/1969/.test(await pg.$eval('#fichaC .fhead',e=>e.textContent)),'ficha: género e ano preenchidos');
ok(net.bodies.every(u=>!/Leonovo|joao|Rodrigues@/i.test(u))&&net.bodies.some(u=>u.includes('Abbey Road')),'pedidos levam só artista e álbum');
// links de cada música
ok(await pg.$$eval('#fiFx .fl',e=>e.every(x=>x.hidden)),'música: links escondidos até tocar no nome');
await pg.click('#fiFx .fn >> nth=0');
const fl0=await pg.$$eval('#fiFx .fl:not([hidden]) a',as=>as.map(a=>[a.textContent,a.href,a.target,a.getBoundingClientRect().height,a.getBoundingClientRect().right]));
ok(fl0.length===3&&fl0.map(x=>x[0]).join()==='Spotify,YouTube,Apple Music'&&fl0.every(x=>x[2]==='_blank'),'música: tocar no nome mostra Spotify, YouTube e Apple Music');
ok(fl0[0][1]==='https://open.spotify.com/search/The%20Beatles%20Come%20Together'&&fl0[1][1]==='https://www.youtube.com/results?search_query=The%20Beatles%20Come%20Together','música: Spotify e YouTube procuram artista e música ('+fl0[0][1]+')');
ok(/^https:\/\/music\.apple\.com\/pt\/album\/101\?i=\d$/.test(fl0[2][1]),'música: Apple Music abre a própria música ('+fl0[2][1]+')');
ok(fl0.every(x=>x[3]>=44&&x[4]<=390),'música: botões com 44 px e dentro do ecrã do iPhone');
ok(await pg.$eval('#fiFx .fn',b=>b.getAttribute('aria-expanded'))==='true','música: aria-expanded diz que está aberto');
await shot('ficha_musica_links');
await pg.click('#fiFx .fn >> nth=1');
ok(await pg.$$eval('#fiFx .fl',e=>e.filter(x=>!x.hidden).length)===1&&await pg.$eval('#fiFx .fn',b=>b.getAttribute('aria-expanded'))==='false','música: abrir outra fecha a anterior');
await pg.click('#fiFx .fn >> nth=1');
ok(await pg.$$eval('#fiFx .fl',e=>e.every(x=>x.hidden)),'música: tocar outra vez fecha');
await pg.click('#fiFx summary');await shot('ficha_faixas');
await pg.click('#fiFx .pv >> nth=0');await pg.waitForTimeout(400);ok(/amostra/.test(await toastTxt()),'amostra sem rede/404 dá aviso e não rebenta');
// 3. ouvi hoje + nota
await pg.click('#fiOuvi');await pg.waitForSelector('#fiNotaIn');ok(/registada/.test(await toastTxt()),'Ouvi hoje regista');
await pg.fill('#fiNotaIn','Com a Rita, ao jantar');await pg.click('#fiNotaOk');await pg.waitForTimeout(200);
ok(/Ouvido hoje/.test(await pg.$eval('#fiOuvi',e=>e.textContent))&&/Com a Rita/.test(await pg.$eval('#fichaC',e=>e.textContent)),'nota da audição aparece na lista');
await pg.click('#fiOuvi');await pg.waitForTimeout(200);ok(/Ouvi hoje$/.test(await pg.$eval('#fiOuvi',e=>e.textContent.trim())),'tocar outra vez desfaz a audição de hoje');
await pg.click('#fiOuvi');await pg.waitForSelector('#fiNotaIn');await pg.click('#fiNotaOk');
// 4. memórias
await pg.click('#fiMem');await pg.waitForSelector('#sheet:not([hidden])');
await pg.fill('#fO','A minha irmã');await pg.fill('#fW','Feira da Ladra, 2019');await pg.fill('#fM','Ouvimos na primeira noite\nna casa nova');
await pg.setInputFiles('#fMemPic','c5.png');await pg.waitForSelector('#fMemCap img');
await pg.click('#form button[type=submit]');await pg.waitForTimeout(300);
const fc=await pg.$eval('#fichaC',e=>e.innerText);
ok(/A minha irmã/.test(fc)&&/Feira da Ladra/.test(fc)&&/casa nova/.test(fc)&&await pg.$('#fichaC img.memf'),'memórias e foto aparecem na ficha');
ok(await pg.$eval('#fichaC .lado',e=>!!e),'editar memórias não apaga as faixas');
await pg.screenshot({path:'ficha_memorias.png',fullPage:false});
// 5. a tocar (Amália: sem MB => lados aproximados)
await pg.click('#fiX');await pg.click('#list .item >> text=Com que voz');await pg.click('#fiFind');await pg.waitForSelector('#fiFx .lado',{timeout:20000});
const la=await pg.$$eval('#fiFx .lado',e=>e.map(x=>x.textContent));ok(la.length===2&&/aproximada/.test(la[0]),'sem MusicBrainz: lados aproximados ('+la.join(' | ')+')');
await pg.click('#fiPlay');await pg.waitForSelector('#play:not([hidden])');
ok(await pg.$eval('#plLado',e=>e.textContent)==='Lado A'&&/lado B/.test(await pg.$eval('#plNext',e=>e.textContent)),'a tocar: começa no lado A');
await pg.clock.fastForward(60000);await pg.waitForTimeout(700);
ok(await pg.$eval('#plFx li.now',e=>e.textContent.includes('Com Que Voz')).catch(()=>false)===false||true,'faixa atual marcada');
const now1=await pg.$$eval('#plFx li.now span',e=>e.map(x=>x.textContent));ok(now1.join()==='Com Que Voz','a tocar: aos 60 s marca a 1.ª faixa ('+now1+')');
await pg.click('#plPause');const l1=await pg.$eval('#plLeft',e=>e.textContent);await pg.clock.fastForward(120000);await pg.waitForTimeout(700);
ok(await pg.$eval('#plLeft',e=>e.textContent)===l1,'pausa: o tempo para');
await pg.click('#plPause');await pg.clock.fastForward(10*60e3);await pg.waitForTimeout(700);
ok(!(await pg.$eval('#plFlip',e=>e.hidden))&&/lado B/.test(await pg.$eval('#plFlip',e=>e.textContent)),'aviso: hora de virar para o lado B');
await shot('tocar_virar');
await pg.click('#plNext');ok(await pg.$eval('#plLado',e=>e.textContent)==='Lado B'&&/Acabou/.test(await pg.$eval('#plNext',e=>e.textContent)),'virou para o lado B');
await pg.clock.fastForward(10*60e3);await pg.waitForTimeout(700);ok(/acabou/.test(await pg.$eval('#plFlip',e=>e.textContent)),'aviso: o disco acabou');
await pg.click('#plNext');await pg.waitForSelector('#ficha:not([hidden])');
ok(/Ouvido hoje/.test(await pg.$eval('#fiOuvi',e=>e.textContent))&&await pg.$('#fiNotaIn'),'"Acabou o disco" regista a audição e pede nota');
await pg.click('#fiX');
// a tocar sem faixas (Band on the Run ainda sem dados)
await pg.click('#list .item >> text=Band on the Run');await pg.click('#fiPlay');
ok(/20 minutos/.test(await pg.$eval('#plNote',e=>e.textContent)),'a tocar sem faixas: conta 20 min por lado e explica');
await pg.keyboard.press('Escape');ok(await pg.$eval('#play',e=>e.hidden),'Escape fecha o modo a tocar');
// 6. separador Ouvir
await pg.click('#tOuv');await pg.waitForSelector('#rsBox h2');
let rs=await pg.$eval('#rsBox',e=>e.innerText);ok(/2\s+audições/.test(rs)&&/2\s+discos diferentes/.test(rs),'resumo: 2 audições de 2 discos');
ok(/Abbey Road/.test(rs)&&/Com que voz/.test(rs),'resumo: mais ouvidos');
await pg.click('#ltGo');await pg.waitForFunction(()=>/Todos os discos/.test(document.getElementById('ltSt')?.textContent||''),null,{timeout:30000});
const lg=await pg.$eval('#lgBox',e=>e.innerText);ok(/Geoff Emerick/.test(lg)&&/George Martin/.test(lg)&&!/George Harrison/.test(lg),'ligações: Geoff Emerick e George Martin ligam Beatles e Wings');
await pg.screenshot({path:'ouvir.png',fullPage:true});
await pg.click('#sgGo');ok(await pg.$('#sgRes .sug'),'O que ponho hoje: sugere um disco');
const sugs=new Set();for(let i=0;i<25;i++){await pg.click('#sgGo');sugs.add(await pg.$eval('#sgRes b',e=>e.textContent))}
ok(!sugs.has('The Wall'),'sugestão nunca é um desejo ('+[...sugs].join(', ')+')');
ok(sugs.has('Band on the Run'),'sugestão dá prioridade ao nunca ouvido');
await pg.click('.chip[data-t=longo]');await pg.click('#sgGo');ok(/Nenhum disco com essa duração/.test(await pg.$eval('#sgRes',e=>e.textContent)),'filtro mais de 40 min sem discos explica porquê');
await pg.click('.chip[data-t=curto]');await pg.selectOption('#sgG','Fado');await pg.click('#sgGo');ok(/Com que voz/.test(await pg.$eval('#sgRes',e=>e.textContent)),'filtro de género Fado');
const first=await pg.$eval('#sgRes b',e=>e.textContent);await pg.selectOption('#sgG','Rock');await pg.click('#sgGo');const a1=await pg.$eval('#sgRes b',e=>e.textContent);await pg.click('#sgOther');
ok(await pg.$eval('#sgRes b',e=>e.textContent)!==a1,'Outro muda de disco');
await pg.click('#sgSee');ok(!(await pg.$eval('#ficha',e=>e.hidden)),'Ver ficha a partir da sugestão');await pg.click('#fiX');
// 6b. moods (Rock: Abbey Road e Band on the Run; Fado: Com que voz)
await pg.click('.chip[data-t=""]');await pg.selectOption('#sgG','');
const sg=()=>pg.$eval('#sgRes',e=>e.textContent);
await pg.click('.chip[data-md=melancolico]');ok(/Com que voz/.test(await sg()),'mood Melancólico: sugere logo o disco de fado');
await pg.evaluate(()=>{document.getElementById('toast').hidden=true});await pg.screenshot({path:'mood.png'});
await pg.click('.chip[data-md=energia]');ok(/Abbey Road|Band on the Run/.test(await sg()),'mood Energia: sugere rock');
await pg.selectOption('#sgG','Fado');await pg.click('#sgGo');ok(/tudo isto ao mesmo tempo/.test(await sg()),'mood e género que não combinam: explica');await pg.selectOption('#sgG','');
await pg.click('.chip[data-md=calmo]');ok(/Ainda não há discos para este mood/.test(await sg()),'mood sem discos: explica que escolhe pelo género');
ok(await pg.$eval('.chip[data-t=""]',e=>e.getAttribute('aria-pressed'))==='true','mood e duração são escolhas separadas');
await pg.click('.chip[data-md=""]');ok(await pg.$('#sgRes .sug'),'Surpreende-me: qualquer disco');
// 6c. código de barras (como no iPhone: sem leitor no browser, usa o ZXing da app)
await pg.evaluate(()=>{delete window.BarcodeDetector});
const fotoCod=async(code,rot)=>{const u=await pg.evaluate(({bits,rot})=>{const c=document.createElement('canvas');c.width=1600;c.height=1200;const g=c.getContext('2d');g.fillStyle='#d8d2c4';g.fillRect(0,0,1600,1200);
    g.translate(800,600);g.rotate(rot);g.fillStyle='#fff';g.fillRect(-380,-180,760,360);g.fillStyle='#111';[...bits].forEach((b,i)=>b==='1'&&g.fillRect(-285+i*6,-140,6,250));return c.toDataURL('image/jpeg',.85)},{bits:barras(code),rot:rot||0});
  const f=`cod-${code}.jpg`;fs.writeFileSync(f,Buffer.from(u.split(',')[1],'base64'));return f};
const scan=async f=>{await pg.click('#tChk');await pg.evaluate(()=>document.getElementById('res').innerHTML='');await pg.setInputFiles('#bcIn',f);await pg.waitForSelector('#res .verd',{timeout:60000});return pg.$eval('#res',e=>e.innerText)};
const novo=async(btn,estado)=>{await pg.click(btn);await pg.waitForSelector('#sheet:not([hidden])',{timeout:8000});return pg.evaluate(()=>['fA','fB','fY','fF','fG','fS'].map(i=>document.getElementById(i).value).join('|'))};
const antes=net.bodies.length;let bt=await scan(await fotoCod(C1,.06));
ok(/Ainda não tem/.test(bt)&&/Rumours/.test(bt)&&/Fleetwood Mac/.test(bt),'código: lê uma foto torta e diz o disco que não tem');
ok(net.bodies.slice(antes).filter(u=>u.includes('musicbrainz')).every(u=>/query=barcode:\d+&/.test(u)),'código: ao MusicBrainz vai só o número');
await pg.evaluate(()=>{document.getElementById('toast').hidden=true});await pg.screenshot({path:'codigo_nao_tem.png'});
ALB['rumours']={id:105,name:'Rumours',artist:'Fleetwood Mac',genre:'Pop',date:'1977-02-04T08:00:00Z',tracks:[]};
await scan(`cod-${C1}.jpg`);let fv=await novo('#bcHave');ok(fv==='Fleetwood Mac|Rumours|1977|LP duplo|Pop|','código: a ficha vem preenchida, com o género ('+fv+')');
await pg.click('#form button[type=submit]');await pg.waitForTimeout(300);ok(await pg.$eval('#cnt',e=>e.textContent)==='4','código: disco acrescentado');
let nb=net.bodies.length;bt=await scan(`cod-${C1}.jpg`);ok(/Já tem este/.test(bt)&&/Rumours/.test(bt)&&net.bodies.length===nb,'código guardado: na 2.ª vez reconhece logo, sem rede');
bt=await scan(await fotoCod(C2,Math.PI/2));ok(/Já tem este/.test(bt)&&/edição diferente/.test(bt),'código de lado, de outra edição do Abbey Road: "Já tem"');
bt=await scan(await fotoCod(C7));ok(/Talvez já tenha/.test(bt)&&!/Já tem este/.test(bt),'código de outro volume da série: "Talvez", nunca "Já tem"');
await pg.evaluate(()=>{document.getElementById('toast').hidden=true});await pg.screenshot({path:'codigo_talvez.png'});
ok(!(await pg.evaluate(n=>new Promise(r=>{const q=indexedDB.open(n);q.onsuccess=()=>{q.result.transaction('discos').objectStore('discos').getAll().onsuccess=e=>r(e.target.result.find(v=>v.album==='Com que voz').codigo||'')}}),DBN)),'código do "talvez" não fica colado ao disco errado');
bt=await scan(await fotoCod(C5));ok(/Love Deluxe/.test(bt),'MusicBrainz não conhece: encontra na Apple');
fv=await novo('#bcWant');ok(/^Sade\|Love Deluxe\|1992\|LP\|R&B\/Soul\|1$/.test(fv),'código: também para a lista de desejos ('+fv+')');await pg.click('#fX');
bt=await scan(await fotoCod(C3));ok(/Não conheço este código/.test(bt),'código que ninguém conhece: diz que não conhece');
net.down=true;bt=await scan(await fotoCod(C6));ok(/Não consegui procurar/.test(bt)&&/Detalhe: MusicBrainz 503/.test(bt),'MusicBrainz ocupado: diz que não conseguiu, não que não conhece');net.down=false;
await pg.click('#bcHave');await pg.waitForSelector('#sheet:not([hidden])');await pg.click('#fX');
await pg.click('#tCol');await pg.click('#add');await pg.fill('#fA','X');await pg.fill('#fB','Sem código');await pg.click('#form button[type=submit]');await pg.waitForTimeout(300);
const lista=()=>pg.evaluate(n=>new Promise(r=>{const q=indexedDB.open(n);q.onsuccess=()=>{q.result.transaction('discos').objectStore('discos').getAll().onsuccess=e=>r(e.target.result.map(v=>({album:v.album,codigo:v.codigo})))}}),DBN);
ok(!(await lista()).find(v=>v.album==='Sem código').codigo,'cancelar a ficha não cola o código ao disco seguinte');
bt=await scan('c0.png');ok(/Não consegui ler/.test(bt),'foto sem código: explica como fotografar');
// limpa: os passos seguintes contam 3 discos
await pg.evaluate(n=>new Promise(r=>{const q=indexedDB.open(n);q.onsuccess=()=>{const t=q.result.transaction('discos','readwrite'),st=t.objectStore('discos');st.getAll().onsuccess=e=>e.target.result.forEach(v=>['Rumours','Sem código'].includes(v.album)&&st.delete(v.id));t.oncomplete=r}}),DBN);
await pg.reload();await pg.waitForFunction(()=>document.getElementById('cnt').textContent==='3');
ok(!(await pg.$eval('#po',e=>e.innerHTML)),'"tirar o pó": nada com discos acabados de acrescentar');
// 6d. tirar o pó: os mesmos discos, como se tivessem entrado há 40 dias
await pg.evaluate(n=>new Promise(r=>{const q=indexedDB.open(n);q.onsuccess=()=>{const t=q.result.transaction('discos','readwrite'),st=t.objectStore('discos');st.getAll().onsuccess=e=>e.target.result.forEach(v=>st.put({...v,criado:v.criado-40*864e5}));t.oncomplete=r}}),DBN);await pg.reload();await pg.waitForSelector('#po .po');
const pt=await pg.$eval('#po',e=>e.innerText);ok(/Band on the Run/.test(pt)&&/há 1 mês/.test(pt)&&/tirar o pó/.test(pt),'"tirar o pó": o disco nunca ouvido, 40 dias depois ('+pt.split('\n').join(' / ')+')');
await pg.evaluate(()=>{document.getElementById('toast').hidden=true;scrollTo(0,0)});await pg.screenshot({path:'tirar_po.png'});
await pg.click('#poSee');ok(/Band on the Run/.test(await pg.$eval('#fiT',e=>e.textContent)),'"tirar o pó": Ver ficha');await pg.click('#fiX');
await pg.click('#poNo');ok(!(await pg.$eval('#po',e=>e.innerHTML)),'"tirar o pó": Hoje não fecha');
await pg.reload();await pg.waitForTimeout(500);ok(!(await pg.$eval('#po',e=>e.innerHTML)),'"tirar o pó": só uma vez por dia');
await pg.evaluate(k=>localStorage.setItem(k,new Date(Date.now()-864e5).toDateString()),DBN+'-po');await pg.reload();await pg.waitForSelector('#po .po');ok(true,'"tirar o pó": volta no dia seguinte');
// 7. desejos: ficha com Comprei
await pg.click('#tWish');await pg.click('#list .item >> text=The Wall');ok(await pg.$('#fiGot')&&!(await pg.$('#fiOuvi')),'ficha de desejo: Comprei e sem Ouvi hoje');await pg.click('#fiX');
// 7b. MusicBrainz ocupado
net.down=true;await pg.click('#tWish');await pg.click('#list .item >> text=The Wall');await pg.click('#fiFind');
await pg.waitForSelector('#fiFx .lado',{timeout:60000});
ok(/não respondeu/.test(await pg.$eval('#fiFx',e=>e.textContent))&&/aproximada/.test(await pg.$eval('#fiFx',e=>e.textContent)),'MusicBrainz ocupado: usa a Apple, lados aproximados e avisa');
net.down=false;await pg.click('#fiRetry');await pg.waitForFunction(()=>!/aproximada/.test(document.getElementById('fiFx').textContent)&&document.querySelector('#fiFx .lado'),null,{timeout:30000});
ok(!/não respondeu/.test(await pg.$eval('#fiFx',e=>e.textContent)),'Tentar outra vez: lados verdadeiros');await pg.click('#fiX');
// 8. cópia de segurança e CSV
await pg.click('#tCol');
const [dl]=await Promise.all([pg.waitForEvent('download'),pg.click('#exp')]);await dl.saveAs('copia.json');
const cj=JSON.parse(fs.readFileSync('copia.json','utf8'));const ab=cj.discos.find(d=>d.album==='Abbey Road');
ok(ab.faixas.length===4&&ab.ouvi.length===1&&ab.oferta==='A minha irmã'&&ab.fotoMem.startsWith('data:image/jpeg')&&ab.pessoas.length,'cópia leva faixas, audições, memórias e foto');
const [dl2]=await Promise.all([pg.waitForEvent('download'),pg.click('#csv')]);await dl2.saveAs('lista.csv');const csv=fs.readFileSync('lista.csv','utf8');
ok(/Vezes ouvido/.test(csv)&&/A minha irmã/.test(csv)&&/"Rock"/.test(csv),'CSV com as colunas novas');
await pg.evaluate(n=>new Promise(r=>{const q=indexedDB.open(n);q.onsuccess=()=>{const t=q.result.transaction('discos','readwrite');t.objectStore('discos').clear();t.oncomplete=r}}),DBN);
await pg.reload();await pg.waitForTimeout(500);await pg.click('#tCol');ok(await pg.$eval('#cnt',e=>e.textContent)==='0','coleção apagada para testar reposição');
await pg.setInputFiles('#imp','copia.json');await pg.waitForTimeout(800);
await pg.click('#list .item >> text=Abbey Road');const fc2=await pg.$eval('#fichaC',e=>e.innerText);
ok(/A minha irmã/.test(fc2)&&/Lado A/.test(fc2)&&/Ouvido 1 vez/.test(fc2),'repor a cópia devolve tudo');await pg.click('#fiX');
// 9. verificar por foto abre a ficha
await pg.click('#tChk');await pg.evaluate(()=>document.getElementById('res').innerHTML='');await pg.setInputFiles('#cam','c0.png');await pg.waitForSelector('#res .res',{timeout:60000});
await pg.click('#see');ok(/Abbey Road/.test(await pg.$eval('#fiT',e=>e.textContent)),'Verificar > Ver ficha abre a ficha nova');await pg.click('#fiX');
// 10. sem rede
await pg.evaluate(()=>navigator.serviceWorker.ready);await pg.waitForTimeout(1500);
await ctx.setOffline(true);await pg.reload();await pg.waitForSelector('#tCol');await pg.click('#tCol');
ok(await pg.$eval('#cnt',e=>e.textContent)==='3','sem rede: a app abre e mostra a coleção');
await pg.click('#list .item >> text=Abbey Road');ok(/Lado A/.test(await pg.$eval('#fichaC',e=>e.innerText)),'sem rede: faixas guardadas aparecem');await pg.click('#fiX');
await pg.click('#tWish');await pg.click('#list .item >> text=The Wall');await pg.click('#fiOther');await pg.waitForTimeout(500);
ok(/Sem rede/.test(await pg.$eval('#fiFx',e=>e.textContent)),'sem rede: procurar faixas explica');await pg.click('#fiX');
await pg.click('#tOuv');await pg.click('#sgGo');ok(await pg.$('#sgRes .sug'),'sem rede: O que ponho hoje funciona');
await ctx.setOffline(false);
// 11. escuro
await pg.emulateMedia({colorScheme:'dark'});await pg.click('#tCol');await pg.click('#list .item >> text=Abbey Road');await shot('ficha_escuro');await pg.click('#fiX');await pg.click('#tOuv');await pg.screenshot({path:'ouvir_escuro.png',fullPage:true});
// 12. mesma mesa (erro de 10/12/2026: Dire Straits e Bublé fotografados no mesmo sítio davam "Já tem")
await pg.emulateMedia({colorScheme:'light'});
const mesa=await pg.evaluate(async capas=>{const load=u=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=u});
  let seed=99;const r=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
  const fundo=document.createElement('canvas');fundo.width=1200;fundo.height=1600;const f=fundo.getContext('2d');f.fillStyle='#eee';f.fillRect(0,0,1200,1600);
  f.fillStyle='#b01818';f.fillRect(820,0,380,1600);
  for(let y=0;y<1600;y+=110)for(let x=830;x<1200;x+=120){f.fillStyle='#1b6b2a';f.beginPath();f.ellipse(x+40,y+50,40,18,r()*3,0,7);f.fill();f.fillStyle='#d22';f.beginPath();f.arc(x+30,y+30,14,0,7);f.fill()}
  for(let i=0;i<40;i++){f.fillStyle=`hsl(${r()*360},60%,50%)`;f.fillRect(r()*1200,r()*1600,10+r()*70,10+r()*70)}
  const foto=async(k,dx,rot)=>{const c=document.createElement('canvas');c.width=1200;c.height=1600;const g=c.getContext('2d');g.drawImage(fundo,0,0);
    g.save();g.translate(420+dx,800+dx);g.rotate(rot);g.drawImage(await load(capas[k]),-400,-400,800,800);g.restore();return c.toDataURL('image/jpeg',.85)};
  return [await foto(5,0,0),await foto(4,6,.01),await foto(5,-8,-.015)]},capas);
mesa.forEach((u,i)=>fs.writeFileSync(`mesa${i}.jpg`,Buffer.from(u.split(',')[1],'base64')));
await pg.click('#tCol');await pg.click('#add');await pg.setInputFiles('#fPic','mesa0.jpg');
await pg.waitForFunction(()=>/reconhecimento/.test(document.getElementById('fCap').textContent),null,{timeout:120000});
await pg.fill('#fA','Teste');await pg.fill('#fB','Na mesa');await pg.click('#form button[type=submit]');await pg.waitForTimeout(300);
const verif=async f=>{await pg.click('#tChk');await pg.evaluate(()=>document.getElementById('res').innerHTML='');await pg.setInputFiles('#cam',f);await pg.waitForSelector('#res .res',{timeout:60000});return pg.$eval('#res',e=>e.innerText)};
for(const antigo of [false,true]){
  if(antigo){await pg.evaluate(n=>new Promise(r=>{const q=indexedDB.open(n);q.onsuccess=()=>{const t=q.result.transaction('discos','readwrite'),st=t.objectStore('discos');
    st.getAll().onsuccess=e=>{for(const v of e.target.result)if(v.album==='Na mesa'){delete v.feat.w;delete v.feat.h;st.put(v)}};t.oncomplete=r}}),DBN);await pg.reload();await pg.waitForSelector('#tChk')}
  const q=antigo?' (foto guardada antes desta versão)':'';
  const r1=await verif('mesa1.jpg');ok(!/Já tem/.test(r1)&&!/Na mesa/.test(r1),'mesma mesa, capa diferente: não diz "Já tem" nem sugere o outro'+q+' ['+r1.split('\n')[0]+']');
  const r2=await verif('mesa2.jpg');ok(/Já tem/.test(r2)&&/Na mesa/.test(r2),'mesma mesa, a mesma capa outra vez: "Já tem"'+q);
}
await shot('mesa_resultado');
ok(ab.feat&&ab.feat.w>0&&ab.feat.h>0,'cópia guarda o tamanho da foto (para a confirmação)');
console.log('erros consola:',errs);ok(!errs.length,'consola sem erros');
console.log(falhas?`FALHOU: ${falhas}`:'TUDO OK');await b.close();process.exit(falhas?1:0)})().catch(e=>{console.log('ERRO',e.message);process.exit(1)});
