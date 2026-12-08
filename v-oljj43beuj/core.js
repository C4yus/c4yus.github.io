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
    return {n,pts,desc:d};
  }
  const bf=new cv.BFMatcher(cv.NORM_HAMMING,false);
  function score(a,b){
    if(a.n<10||b.n<10)return 0;
    const da=cv.matFromArray(a.n,32,cv.CV_8U,a.desc), db=cv.matFromArray(b.n,32,cv.CV_8U,b.desc), m=new cv.DMatchVectorVector();
    bf.knnMatch(da,db,m,2);
    const src=[],dst=[];
    for(let i=0;i<m.size();i++){const v=m.get(i); if(v.size()<2)continue; const x=v.get(0),y=v.get(1);
      if(x.distance<0.75*y.distance){src.push(a.pts[2*x.queryIdx],a.pts[2*x.queryIdx+1]);dst.push(b.pts[2*x.trainIdx],b.pts[2*x.trainIdx+1])}}
    da.delete();db.delete();m.delete();
    const g=src.length/2; if(g<8)return g>>2;
    const s=cv.matFromArray(g,1,cv.CV_32FC2,src), t=cv.matFromArray(g,1,cv.CV_32FC2,dst), mk=new cv.Mat();
    const H=cv.findHomography(s,t,cv.RANSAC,8,mk);
    let inl=0; if(!H.empty()) for(let i=0;i<mk.rows;i++) inl+=mk.data[i];
    s.delete();t.delete();mk.delete();H.delete();
    return inl;
  }
  return {features,score};
}
if(typeof module!=='undefined')module.exports=vinylCore;
