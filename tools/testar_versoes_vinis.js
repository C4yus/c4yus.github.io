// Confirma que a versão de Testes da app dos vinis (t-q7m2xk9vbe/) nunca mexe na de Casa (v-oljj43beuj/):
// base de dados, chaves guardadas e cache sem rede separadas, mesmo com as duas abertas no mesmo telemóvel.
// Como se corre (raiz do repo): python3 -m http.server 8765  e noutro terminal  node tools/testar_versoes_vinis.js
const {chromium,devices}=require('playwright');
const H='http://localhost:8765/';
let falhas=0;const ok=(c,t)=>{console.log((c?'ok     ':'FALHOU ')+t);if(!c)falhas++};
const conta=(pg,n)=>pg.evaluate(n=>new Promise(r=>{const q=indexedDB.open(n);q.onupgradeneeded=()=>q.result.createObjectStore('discos',{keyPath:'id'});
  q.onsuccess=()=>{const g=q.result.transaction('discos').objectStore('discos').count();g.onsuccess=()=>r(g.result)}}),n);
(async()=>{
const b=await chromium.launch();
const ctx=await b.newContext({...devices['iPhone 13']});
await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
const pg=await ctx.newPage();
// Casa: abre, guarda um disco e a chave do Gemini, espera pela cache sem rede
await pg.goto(H+'v-oljj43beuj/');await pg.waitForFunction(()=>navigator.serviceWorker.controller||new Promise(r=>navigator.serviceWorker.ready.then(()=>r(true))));
await pg.evaluate(()=>new Promise(r=>{const q=indexedDB.open('vinis',1);q.onsuccess=()=>{const t=q.result.transaction('discos','readwrite');t.objectStore('discos').put({id:'casa-1',artista:'Amália',album:'Com Que Voz'});t.oncomplete=r}}));
await pg.evaluate(()=>localStorage.setItem('vinis-gemini','CHAVE-DA-CASA'));
await pg.waitForFunction(()=>caches.keys().then(k=>k.some(x=>/^vinis-v\d+$/.test(x))),null,{timeout:120000});
// Testes: abre no mesmo telemóvel
await pg.goto(H+'t-q7m2xk9vbe/');
await pg.waitForFunction(()=>caches.keys().then(k=>k.some(x=>/^teste-vinis-v\d+$/.test(x))),null,{timeout:120000});
await pg.waitForTimeout(1500);
ok(await pg.evaluate(()=>document.title)==='Vinis (testes)','Testes tem título próprio');
ok(/TESTES/.test(await pg.$eval('h1',e=>e.innerText)),'Testes mostra a etiqueta TESTES');
ok(await conta(pg,'teste-vinis')===0,'Testes começa sem discos (não vê os da Casa)');
ok(await pg.evaluate(()=>localStorage.getItem('teste-vinis-gemini'))===null,'Testes não usa a chave do Gemini da Casa');
ok(await pg.evaluate(()=>caches.keys().then(k=>k.some(x=>/^vinis-v\d+$/.test(x)))),'cache sem rede da Casa continua lá depois de abrir os Testes');
// volta à Casa: tudo como estava
await pg.goto(H+'v-oljj43beuj/');await pg.waitForTimeout(1500);
ok(await conta(pg,'vinis')===1,'Casa continua com o seu disco');
ok(await pg.evaluate(()=>localStorage.getItem('vinis-gemini'))==='CHAVE-DA-CASA','Casa continua com a sua chave do Gemini');
ok(await pg.evaluate(()=>caches.keys().then(k=>k.some(x=>/^teste-vinis-v\d+$/.test(x)))),'cache dos Testes continua lá depois de voltar à Casa');
await b.close();
console.log(falhas?`FALHOU (${falhas})`:'TUDO OK');process.exit(falhas?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
