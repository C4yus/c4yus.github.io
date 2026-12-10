// Núcleo de reconhecimento (partilhado entre o teste em node e a app)
function vinylCore(cv){
  const N=700;
  const orb=new cv.ORB(N);
  function features(gray){ // gray: cv.Mat CV_8UC1 já reduzida
    const kp=new cv.KeyPointVector(), des=new cv.Mat(), mask=new cv.Mat();
    orb.detectAndCompute(gray,mask,kp,des);
    const n=kp.size(), pts=new Float32Array(n*2);
    for(let i=0;i<n;i++){const k=kp.get(i);pts[2*i]=k.pt.x;pts[2*i+1]=k.pt.y}
    const d=new Uint8Array(des.data); kp.delete();des.delete();mask.delete();
    return {n,pts,desc:d,w:gray.cols,h:gray.rows};
  }
  const bf=new cv.BFMatcher(cv.NORM_HAMMING,false);
  // Tamanho da foto reduzida. As fotos guardadas antes de 10/12/2026 não o têm: dá-se as medidas
  // habituais (o lado maior é sempre 640; 3:4, 1:1, 9:16, 2:3, 4:5, ecrã) que cabem nos pontos, e a confirmação fica com a que melhor bate.
  function tamanhos(f){if(f.w)return [[f.w,f.h]];let mx=0,my=0;for(let i=0;i<f.n;i++){if(f.pts[2*i]>mx)mx=f.pts[2*i];if(f.pts[2*i+1]>my)my=f.pts[2*i+1]}
    const l=[[480,640],[640,480],[640,640],[360,640],[640,360],[427,640],[640,427],[512,640],[640,512],[295,640],[640,295]].filter(([w,h])=>w>mx&&h>my);return l.length?l:[[Math.ceil(mx)+31,Math.ceil(my)+31]]}
  function detalhe(a,b){
    if(a.n<10||b.n<10)return {inl:0,H:null};
    const da=cv.matFromArray(a.n,32,cv.CV_8U,a.desc), db=cv.matFromArray(b.n,32,cv.CV_8U,b.desc), m=new cv.DMatchVectorVector();
    bf.knnMatch(da,db,m,2);
    const src=[],dst=[];
    for(let i=0;i<m.size();i++){const v=m.get(i); if(v.size()<2)continue; const x=v.get(0),y=v.get(1);
      if(x.distance<0.75*y.distance){src.push(a.pts[2*x.queryIdx],a.pts[2*x.queryIdx+1]);dst.push(b.pts[2*x.trainIdx],b.pts[2*x.trainIdx+1])}}
    da.delete();db.delete();m.delete();
    const g=src.length/2; if(g<8)return {inl:g>>2,H:null};
    const s=cv.matFromArray(g,1,cv.CV_32FC2,src), t=cv.matFromArray(g,1,cv.CV_32FC2,dst), mk=new cv.Mat();
    const H=cv.findHomography(s,t,cv.RANSAC,8,mk);
    let inl=0;const Hm=H.empty()?null:Array.from(H.data64F);
    if(Hm) for(let i=0;i<mk.rows;i++) inl+=mk.data[i];
    s.delete();t.delete();mk.delete();H.delete();
    return {inl,H:Hm};
  }
  const CONF_NAO=.45,CONF_OK=.8; // ver ajusta()
  // Confirma com as miniaturas (200x200, quadrado central de 90% do lado menor, como thumb() da app):
  // leva cada ponto da miniatura guardada (b) para a foto nova (a) com a homografia e compara os tons.
  // Devolve {r}: a mediana das correlações por bloco (-1..1) na zona central, onde está a capa; r é null se a
  // capa for quase lisa (não há desenho para comparar). Devolve null se não houver homografia ou pontos que cheguem.
  function confere(Hm,a,b,ta,tb){
    if(!Hm||!ta||!tb)return null;let melhor=null;
    const nota=c=>c.r??CONF_NAO; // "não dá para confirmar" vale mais do que uma capa que não bate
    for(const A of tamanhos(a))for(const B of tamanhos(b)){const c=confere1(Hm,A,B,ta,tb);if(c&&(!melhor||nota(c)>nota(melhor)))melhor=c}
    return melhor}
  function confere1(Hm,[wa,ha],[wb,hb],ta,tb){
    const [h0,h1,h2,h3,h4,h5,h6,h7,h8]=Hm;
    const det=h0*(h4*h8-h5*h7)-h1*(h3*h8-h5*h6)+h2*(h3*h7-h4*h6);if(Math.abs(det)<1e-12)return null;
    const I=[(h4*h8-h5*h7)/det,(h2*h7-h1*h8)/det,(h1*h5-h2*h4)/det,(h5*h6-h3*h8)/det,(h0*h8-h2*h6)/det,(h2*h3-h0*h5)/det,(h3*h7-h4*h6)/det,(h1*h6-h0*h7)/det,(h0*h4-h1*h3)/det];
    const sa=.9*Math.min(wa,ha),sb=.9*Math.min(wb,hb),oxa=(wa-sa)/2,oya=(ha-sa)/2,oxb=(wb-sb)/2,oyb=(hb-sb)/2;
    const cinza=(t,x,y)=>{x=Math.round(x);y=Math.round(y);let s=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const k=4*((y+dy)*t.width+x+dx);s+=t.data[k]*.299+t.data[k+1]*.587+t.data[k+2]*.114}return s/25};
    // Grelha de 24x24 pontos na zona central (20% a 80%), em 16 blocos de 6x6. A correlação de cada bloco
    // conta à parte: se a capa for outra, os blocos da capa discordam mesmo que o fundo à volta coincida.
    const G=24,lo=.2,hi=.8,X=[],Y=[],blk=[];
    for(let i=0;i<G;i++)for(let j=0;j<G;j++){
      const u=tb.width*(lo+(hi-lo)*j/(G-1)),v=tb.height*(lo+(hi-lo)*i/(G-1));
      const xb=oxb+u*sb/tb.width,yb=oyb+v*sb/tb.height;
      const w=I[6]*xb+I[7]*yb+I[8];if(Math.abs(w)<1e-9)continue;
      const xa=(I[0]*xb+I[1]*yb+I[2])/w,ya=(I[3]*xb+I[4]*yb+I[5])/w;
      const ua=(xa-oxa)*ta.width/sa,va=(ya-oya)*ta.height/sa;
      if(ua<3||va<3||ua>ta.width-4||va>ta.height-4)continue;
      X.push(cinza(ta,ua,va));Y.push(cinza(tb,u,v));blk.push((i/6|0)*4+(j/6|0))}
    if(X.length<G*G*.3)return null;
    // Correlação e contraste de cada bloco. A correlação não vê a diferença entre um bloco com desenho forte e
    // um quase liso (as bordas da capa, no mesmo sítio, dão sempre a mesma forma): por isso o contraste, já
    // corrigido pela luz geral da foto, também tem de bater (no máximo 3 vezes mais forte numa do que na outra).
    const est=ix=>{const n=ix.length;let mx=0,my=0;for(const k of ix){mx+=X[k];my+=Y[k]}mx/=n;my/=n;
      let sxy=0,sxx=0,syy=0;for(const k of ix){const dx=X[k]-mx,dy=Y[k]-my;sxy+=dx*dy;sxx+=dx*dx;syy+=dy*dy}
      return {n,sxy,sx:Math.sqrt(sxx/n),sy:Math.sqrt(syy/n)}};
    const g=est(X.map((_,m)=>m)),luz=g.sy>0?g.sx/g.sy:1;
    const corr=ix=>{const e=est(ix);
      if(e.sx<3&&e.sy<3)return null; // liso nas duas: não há desenho para comparar
      const q=(e.sx/Math.max(e.sy,.5))/luz;if(q>3||q<1/3)return 0; // desenho numa, quase nada na outra
      return e.sxy/(e.n*e.sx*e.sy)};
    const rs=[];for(let k=0;k<16;k++){const ix=[];blk.forEach((b,m)=>{if(b===k)ix.push(m)});if(ix.length>=18){const r=corr(ix);if(r!=null)rs.push(r)}}
    if(rs.length<4)return {r:null,blocos:rs.length}; // capa quase lisa: não há como confirmar, fica só a contagem
    rs.sort((a,b)=>a-b);
    return {r:rs[rs.length>>1],blocos:rs.length};
  }
  function score(a,b){return detalhe(a,b).inl}
  // Depois da confirmação: capa diferente (r < 0,45) deixa de contar; duvidosa (até 0,8) fica no máximo em "talvez".
  // Evita dar como iguais dois discos fotografados no mesmo sítio (a toalha e os objetos à volta coincidiam).
  function ajusta(v,c,sure){if(!c||c.r==null)return v;if(c.r<CONF_NAO)return 0;if(c.r<CONF_OK)return Math.min(v,sure-1);return v}
  return {features,score,detalhe,confere,ajusta};
}
if(typeof module!=='undefined')module.exports=vinylCore;
