// Prova que atualizar a app de Casa não perde nada: abre a versão que está no ar, cria discos com ela,
// troca para a versão de Testes já convertida em Casa (como faz o "promover") e compara tudo.
// Cobre também a janela em que o telemóvel já tem a página nova mas ainda a cache antiga, e fica sem rede.
// Como se corre (raiz do repo): node tools/testar_atualizacao_vinis.js [ref do git que está no ar; por omissão origin/main]
const {chromium,devices}=require('playwright'),{execSync}=require('child_process'),http=require('http'),fs=require('fs'),os=require('os'),path=require('path');
const RAIZ=path.join(__dirname,'..'),REF=process.argv[2]||'origin/main',CASA='v-oljj43beuj',TMP=fs.mkdtempSync(path.join(os.tmpdir(),'vinis-atualizar-'));
const VELHA=path.join(TMP,'velha'),NOVA=path.join(TMP,'nova');
for(const d of [VELHA,NOVA]){fs.mkdirSync(d);execSync(`git archive ${REF} ${CASA} | tar -x -C ${d}`,{cwd:RAIZ})}
fs.cpSync(path.join(RAIZ,'t-q7m2xk9vbe'),path.join(NOVA,'t-q7m2xk9vbe'),{recursive:true});fs.mkdirSync(path.join(NOVA,'tools'));fs.copyFileSync(path.join(RAIZ,'tools/vinis_versoes.py'),path.join(NOVA,'tools/vinis_versoes.py'));
console.log(execSync('python3 tools/vinis_versoes.py promover',{cwd:NOVA}).toString().trim());
let falhas=0;const ok=(c,t)=>{console.log((c?'ok     ':'FALHOU ')+t);if(!c)falhas++};
let raiz=VELHA,swNovo=true;
const TIPO={'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(raiz,p);
  if((raiz===NOVA&&!swNovo&&p.endsWith('/sw.js'))||!f.startsWith(raiz)||!fs.existsSync(f)){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':TIPO[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'});fs.createReadStream(f).pipe(r)});
const dump=pg=>pg.evaluate(()=>new Promise(r=>{const q=indexedDB.open('vinis');q.onsuccess=()=>{q.result.transaction('discos').objectStore('discos').getAll().onsuccess=e=>
  r({v:q.result.version,d:JSON.stringify(e.target.result.map(v=>({...v,feat:v.feat?{n:v.feat.n,w:v.feat.w,h:v.feat.h,pts:[...v.feat.pts],desc:[...v.feat.desc]}:null})))})}}));
const guardado=pg=>pg.evaluate(()=>JSON.stringify(['vinis-gemini','vinis-copia','vinis-rapido'].map(k=>localStorage.getItem(k))));
const caches_=pg=>pg.evaluate(()=>caches.keys());
// espera em Node: o waitForFunction do Playwright não espera por promessas
const espera=async(f,t)=>{for(let i=0;i<240;i++){if(await f())return ok(true,t);await new Promise(r=>setTimeout(r,500))}ok(false,t)};
(async()=>{
await new Promise(r=>srv.listen(0,r));const URL_=`http://localhost:${srv.address().port}/${CASA}/`;
const b=await chromium.launch(),ctx=await b.newContext({...devices['iPhone 13']});await ctx.route(/fonts\.|musicbrainz|itunes/,r=>r.abort());
const pg=await ctx.newPage(),errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(URL_);const velha=(await pg.content());ok(!velha.includes('id="bcIn"'),'versão que está no ar: ainda sem as novidades');
await espera(()=>pg.evaluate(()=>caches.keys().then(async k=>k.length&&(await (await caches.open(k[0])).keys()).length>10)),'a versão que está no ar guardou-se para usar sem rede');
const cVelha=(await caches_(pg))[0];
// discos criados pela app antiga, com foto e reconhecimento
const capa=await pg.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=600;const g=c.getContext('2d');let s=5;const r=()=>(s=(s*1103515245+12345)%2147483648)/2147483648;
  for(let i=0;i<60;i++){g.fillStyle=`hsl(${r()*360},70%,${20+r()*60}%)`;g.fillRect(r()*600,r()*600,r()*220,r()*220)}g.fillStyle='#fff';g.font='bold 70px Arial';g.fillText('FADO',200,300);return c.toDataURL('image/png').split(',')[1]});
const foto=path.join(TMP,'capa.png');fs.writeFileSync(foto,Buffer.from(capa,'base64'));
await pg.click('#tCol');await pg.click('#add');await pg.setInputFiles('#fPic',foto);await pg.waitForFunction(()=>/pronta/.test(document.getElementById('fCap').textContent),null,{timeout:120000});
await pg.fill('#fA','Amália Rodrigues');await pg.fill('#fB','Com Que Voz');await pg.fill('#fO','A avó');await pg.fill('#fM','No Natal');await pg.click('#form button[type=submit]');await pg.waitForTimeout(300);
await pg.evaluate(()=>new Promise(r=>{const q=indexedDB.open('vinis');q.onsuccess=()=>{const t=q.result.transaction('discos','readwrite'),st=t.objectStore('discos'),D=864e5,n=Date.now();
  st.put({id:'a',artista:'The Beatles',album:'Abbey Road',ano:'1969',formato:'LP duplo',notas:'riscado',genero:'Rock',capa:'',feat:null,criado:n-400*D,ouvi:[{t:n-200*D,nota:'com a Rita'}],faixas:[{t:'Something',ms:182000}],musicaEm:1});
  st.put({id:'b',artista:'',album:'',capa:'',feat:null,criado:n-9*D,formato:'LP'});st.put({id:'c',artista:'Pink Floyd',album:'The Wall',quero:true,capa:'',feat:null,criado:n-90*D});t.oncomplete=r}}));
await pg.evaluate(()=>{localStorage.setItem('vinis-gemini','CHAVE');localStorage.setItem('vinis-copia','{"data":1,"mud":3}');localStorage.setItem('vinis-rapido','1')});
const antes=await dump(pg),ls=await guardado(pg);
// 1) página nova com a cache antiga
raiz=NOVA;swNovo=false;await pg.reload();await pg.waitForSelector('#po .po');
ok((await caches_(pg)).join()===cVelha,'página nova aberta ainda com a cache antiga ('+await caches_(pg)+')');
ok((await dump(pg)).d===antes.d&&(await dump(pg)).v===antes.v,'todos os discos iguais, campo a campo, depois de atualizar');
ok(await guardado(pg)===ls,'chave do Gemini, data da cópia e registo rápido continuam');
ok(/Abbey Road/.test(await pg.$eval('#po',e=>e.innerText)),'"tirar o pó" já usa as audições antigas dela');
await ctx.setOffline(true);await pg.reload();await pg.waitForFunction(()=>document.getElementById('cnt').textContent==='3');ok(true,'sem rede a meio da atualização: a app abre com os 3 discos');
await pg.click('#tOuv');await pg.click('.chip[data-md=energia]');ok(/Abbey Road/.test(await pg.$eval('#sgRes',e=>e.textContent)),'sem rede a meio da atualização: os moods funcionam');
await ctx.setOffline(false);
// 2) atualização completa
swNovo=true;await pg.reload();await espera(async()=>{const k=await caches_(pg);return k.length===1&&k[0]!==cVelha},'cache nova instalada e a antiga apagada');console.log('       '+cVelha+' -> '+await caches_(pg));
ok((await dump(pg)).d===antes.d,'discos iguais depois da atualização completa');
await ctx.setOffline(true);await pg.reload();await pg.waitForFunction(()=>document.getElementById('cnt').textContent==='3');
ok(await pg.evaluate(()=>new Promise(r=>{const s=document.createElement('script');s.src='zxing.min.js';s.onload=()=>r(!!window.ZXing);s.onerror=()=>r(false);document.body.appendChild(s)})),'sem rede: o leitor do código de barras está no telemóvel');
await pg.setInputFiles('#cam',foto);await pg.waitForSelector('#res .res',{timeout:60000});const t=await pg.$eval('#res',e=>e.innerText);ok(/Já tem este/.test(t)&&/Com Que Voz/.test(t),'sem rede: reconhece pela capa um disco guardado pela versão antiga');
await pg.click('#see');ok(/A avó/.test(await pg.$eval('#fichaC',e=>e.innerText)),'as memórias continuam na ficha');
ok(!errs.length,'sem erros na página '+errs.join(' | '));
await b.close();srv.close();fs.rmSync(TMP,{recursive:true,force:true});console.log(falhas?`FALHOU (${falhas})`:'TUDO OK');process.exit(falhas?1:0);
})().catch(e=>{console.error('ERRO',e.message);process.exit(1)});
