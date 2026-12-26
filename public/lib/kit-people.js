/* 共用 3D 引擎（2/3 人物）：程式產生的擬真比例角色。
   一個人＝一個 SkinnedMesh（一次繪製），有五官、眨眼、視線、說話嘴型、走路與坐姿。身體一律面向 -z。
   Kit.person(選項) → Group；group.userData.rig.state 控制動作；引擎每格自動更新。 */
(function(){
'use strict';
const T=THREE,K=window.Kit,{clamp,lerp,rnd,pick}=K;
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
const g2=(x,y,a,b,s,q)=>Math.exp(-((x-a)*(x-a)/(s*s)+(y-b)*(y-b)/(q*q)));
const col=(c,k=1)=>{const x=new T.Color(c);return [x.r*k,x.g*k,x.b*k];};
const mix3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const B={hips:0,chest:1,head:2,lids:3,mouth:4,eyeL:5,eyeR:6,auL:7,alL:8,auR:9,alR:10,luL:11,llL:12,luR:13,llR:14,brow:15};
const BP=[['hips',-1,0,.84,0],['chest',0,0,1.02,0],['head',1,0,1.385,.005],['lids',2,0,1.513,-.0745],['mouth',2,0,1.449,-.086],['eyeL',2,-.0315,1.513,-.0745],['eyeR',2,.0315,1.513,-.0745],
 ['auL',1,-.168,1.305,0],['alL',7,-.196,1.05,0],['auR',1,.168,1.305,0],['alR',9,.196,1.05,0],['luL',0,-.082,.84,0],['llL',11,-.088,.45,0],['luR',0,.082,.84,0],['llR',13,.088,.45,0],['brow',2,0,1.54,-.085]];

class Build{
 constructor(D=1){this.D=D;this.p=[];this.c=[];this.si=[];this.sw=[];this.r=[];this.ix=[];this.n=0;}
 v(x,y,z,c,w,r){this.p.push(x,y,z);this.c.push(c[0],c[1],c[2]);this.r.push(r);const a=w[0],b=w[1]||[0,0];this.si.push(a[0],b[0],0,0);this.sw.push(a[1],b[1],0,0);return this.n++;}
 // rings: [cx,cy,cz,rx,rz,weights,color?]
 loft(rings,seg,c,r,{fold=0,cap0=false,cap1=false,sq=1}={}){
  seg=Math.max(6,Math.round(seg*this.D));const s0=this.n,ph=Math.random()*9;
  rings.forEach((q,i)=>{for(let j=0;j<=seg;j++){const a=j/seg*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a),f=1+fold*(Math.sin(a*3+q[1]*26+ph)*.6+Math.sin(a*7-q[1]*41+ph)*.4);
   const e=sq===1?1:Math.pow(Math.pow(Math.abs(ca),2*sq)+Math.pow(Math.abs(sa),2*sq),-.5/sq);
   this.v(q[0]+ca*q[3]*f*e,q[1],q[2]+sa*q[4]*f*e,q[6]||c,q[5],r);}});
  const w=seg+1,up=rings[rings.length-1][1]>rings[0][1];
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<seg;j++){const a=s0+i*w+j,b=a+1,d=a+w,e=d+1;up?this.ix.push(a,d,b,b,d,e):this.ix.push(a,b,d,b,e,d);}
  [[cap0,0,!up],[cap1,rings.length-1,up]].forEach(([on,i,u])=>{if(!on)return;const q=rings[i],m=this.v(q[0],q[1],q[2],q[6]||c,q[5],r);for(let j=0;j<seg;j++){const a=s0+i*w+j;u?this.ix.push(a,m,a+1):this.ix.push(a,a+1,m);}});
 }
 // fn(方位角 0=正面, 仰角 y) → 位置＋顏色，正面網格較密
 globe(nu,nv,fn,w,r){nu=Math.max(10,Math.round(nu*this.D));nv=Math.max(8,Math.round(nv*this.D));const s0=this.n;for(let i=0;i<=nv;i++){const th=i/nv*Math.PI,y=Math.cos(th),h=Math.sin(th);for(let j=0;j<=nu;j++){let s=j/nu*2-1;s=s*(.42+.58*s*s);const a=s*Math.PI,q=fn(Math.sin(a)*h,y,-Math.cos(a)*h,a,y);this.v(q[0],q[1],q[2],q[3],q[4]||w,q[5]??r);}}
  const W=nu+1;for(let i=0;i<nv;i++)for(let j=0;j<nu;j++){const a=s0+i*W+j;this.ix.push(a,a+1,a+W,a+1,a+W+1,a+W);}}
 geo(g,m,c,w,r){if(this.D<.6)g=g===SPH?SPH2:g===BALL?BALL2:g===CAP?CAP2:g;const p=g.attributes.position,s0=this.n,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);this.v(v.x,v.y,v.z,typeof c==='function'?c(v,i):c,w,r);}const x=g.index;for(let i=0;i<x.count;i++)this.ix.push(s0+x.getX(i));}
 done(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('aR',new T.Float32BufferAttribute(this.r,1));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.sw,4));g.setIndex(this.ix);g.computeVertexNormals();
  // 接縫法線合併，避免身體側面出現一條線
  const p=g.attributes.position,n=g.attributes.normal,map=new Map();for(let i=0;i<p.count;i++){const k=(p.getX(i)*4096|0)+','+(p.getY(i)*4096|0)+','+(p.getZ(i)*4096|0);const o=map.get(k);if(o)o.push(i);else map.set(k,[i]);}
  for(const l of map.values())if(l.length>1){let x=0,y=0,z=0;l.forEach(i=>{x+=n.getX(i);y+=n.getY(i);z+=n.getZ(i);});const d=Math.hypot(x,y,z)||1;if(d>.3)l.forEach(i=>n.setXYZ(i,x/d,y/d,z/d));}
  g.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),1.5);return g;}
}
const M4=(x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
const SPH=new T.SphereGeometry(1,12,9),BALL=new T.SphereGeometry(1,16,10),CAP=new T.CapsuleGeometry(1,2.4,2,6),SPH2=new T.SphereGeometry(1,7,5),BALL2=new T.SphereGeometry(1,10,7),CAP2=new T.CapsuleGeometry(1,2.4,1,4);

const HR=[.0775,.115,.096];
function headShape(x,y,z,face){ // 單位方向 → 頭部表面
 const f=-z;let rx=HR[0],ry=HR[1],rz=HR[2];
 rx*=1-(.30*face.jaw)*ss(-.1,-1,y);if(z>0)rz*=1-.22*ss(-.1,-.9,y);if(z>0)rz*=1.04;rz*=1-.06*ss(.2,-.2,z)*ss(.9,.2,Math.abs(y));
 let o=0;if(f>0){const X=Math.abs(x);
  o-=.0085*g2(X,y,.40,.02,.17,.13);o+=.0035*g2(X,y,.36,.27,.3,.09);
  o+=(.0165*face.nose)*g2(x,y,0,-.2,.105,.10)+.0085*g2(x,y,0,-.06,.085,.16)+.004*g2(X,y,.12,-.235,.06,.05);
  o+=.0045*g2(X,y,.48,-.28,.2,.18);const y0=y;y-=1.1*x*x;o+=.0062*g2(x,y,0,-.50,.2,.052)+.0062*g2(x,y,0,-.60,.17,.048);o-=.0048*g2(x,y,0,-.555,.2,.018);
  y=y0;o+=.0065*g2(x,y,0,-.86,.25,.13);}
 const l=1+o/.09;return [x*rx*l,1.505+y*ry*(1+o*2),z*rz*l-(y<-.5?.006*(-y-.5):0)];
}
const SKIN=['#eec19d','#e6b48d','#f3cdae','#d9a279','#c98f66'],HAIR=['#17120f','#211813','#2c2019','#120f0e','#38271c'];
// 髮型：瀏海高度、側邊、後面、厚度、亂度、後髮
const STYLES={short:{f:.42,s:.12,b:-.42,th:.017,top:.012,n:.13},crop:{f:.54,s:.2,b:-.36,th:.009,top:.006,n:.07},side:{f:.36,s:.05,b:-.45,th:.018,top:.018,n:.15,part:.5},spiky:{f:.47,s:.16,b:-.4,th:.015,top:.022,n:.2,sp:1},
 bob:{f:.22,s:-.35,b:-.6,th:.017,top:.008,n:.07,tail:'bob'},long:{f:.27,s:-.3,b:-.6,th:.015,top:.008,n:.1,tail:'long',part:.2},pony:{f:.34,s:.02,b:-.45,th:.011,top:.006,n:.12,tail:'pony'},bun:{f:.5,s:.1,b:-.45,th:.011,top:.008,n:.08,tail:'bun'}};
K.HAIR_BOY=['short','crop','side','spiky'];K.HAIR_GIRL=['bob','long','pony'];

let bodyMat=null;
function material(){
 if(bodyMat)return bodyMat;
 bodyMat=new K.Mat({vertexColors:true,roughness:1});
 bodyMat.onBeforeCompile=s=>{
  s.vertexShader='attribute float aR;varying float vR;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=aR;');
  s.fragmentShader='varying float vR;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vR,.08,1.);')
   // 皮膚（粗糙度 .5～.6）邊緣微透紅；布料邊緣有絨毛亮邊
   .replace('#include <output_fragment>','float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);float sk=step(.5,vR)*step(vR,.6);outgoingLight+=diffuseColor.rgb*rim*mix(vec3(.10),vec3(.34,.12,.08),sk);\n#include <output_fragment>');};
 return bodyMat;
}

function build(o){
 const lo=o.detail<.6,b=new Build(o.detail),sk=col(o.skin),hr=col(o.hair),sh=col(o.shirt),ac=col(o.accent),pt=col(o.pants),st=STYLES[o.style],wh=col('#f4f2ec');
 const face={jaw:rnd(.85,1.15),nose:rnd(.8,1.15)},fem=!!st.tail,W=i=>[[i,1]],WB=(i,j,k)=>[[i,1-k],[j,k]];
 // ---- 頭 ----
 const lip=mix3(sk,col('#b8483f'),fem?.62:.42),blush=mix3(sk,col('#d9614e'),.32),shade=mix3(sk,col('#7a4630'),.35);
 b.globe(44,30,(x,y,z)=>{const p=headShape(x,y,z,face),X=Math.abs(x);let c=sk;if(z<0){c=mix3(c,blush,.75*g2(X,y,.5,-.26,.2,.15)+.3*g2(x,y,0,-.2,.1,.08));c=mix3(c,shade,.55*g2(X,y,.4,.02,.2,.12));const ym=y-1.1*x*x;c=mix3(c,lip,clamp(1.25*(g2(x,ym,0,-.50,.2,.05)+g2(x,ym,0,-.605,.17,.05)),0,1));c=mix3(c,shade,.85*g2(x,ym,0,-.555,.21,.014)+.35*g2(X,y,.07,-.29,.035,.022));}
  return [p[0],p[1],p[2],c];},W(B.head),.55);
 [-1,1].forEach(s=>b.geo(SPH,M4(s*.0775,1.497,.008,.0095,.029,.018,-.15,s*.35,0),mix3(sk,blush,.4),W(B.head),.55));
 b.loft([[0,1.32,.006,.06,.058,W(B.chest)],[0,1.36,.006,.047,.05,WB(B.chest,B.head,.35)],[0,1.40,.004,.044,.05,W(B.head)],[0,1.44,.006,.046,.054,W(B.head)]],14,mix3(sk,shade,.18),.55);
 // ---- 眼睛、眼皮、眉毛、嘴 ----
 const er=.0162;
 [[-1,B.eyeL],[1,B.eyeR]].forEach(([s,bi])=>{const m=M4(s*.0315,1.513,-.0745,er);
  b.geo(new T.SphereGeometry(1,lo?10:16,lo?8:12).rotateX(Math.PI/2),m,(v)=>{const dx=(v.x-s*.0315)/er,dy=(v.y-1.513)/er,q=Math.hypot(dx,dy);if(v.z>-.0745)return col('#efe9e2');if(q<.27)return [.004,.003,.003];if(q<.56)return col(o.iris);if(q<.62)return [.01,.007,.005];return col('#f1ece6');},W(bi),.12);
  b.geo(new T.SphereGeometry(er*1.12,lo?8:14,lo?3:6,0,Math.PI*2,0,Math.PI*.40),M4(s*.0315,1.513,-.0745,1,1,1,-.02,0,s*-.05),(v,i)=>i>=(lo?9*2:15*5)?[.012,.008,.007]:mix3(sk,shade,.3),W(B.lids),.55);
  if(!lo)b.geo(new T.SphereGeometry(er*1.07,14,4,0,Math.PI*2,0,Math.PI*.3),M4(s*.0315,1.5125,-.0745,1,1,1,Math.PI+.12,0,0),mix3(sk,shade,.08),W(B.head),.55);
  b.geo(CAP,M4(s*.0335,1.5425,-.0875,.0028,.0062,.0021,-.2,s*-.36,Math.PI/2-s*.13),mix3(hr,sk,.12),W(B.brow),.8);
 });
 b.geo(SPH,M4(0,1.4455,-.0875,.0165,.0032,.004),[.09,.018,.016],W(B.mouth),.4);
 // ---- 頭髮 ----
 const ph=Math.random()*20,hl=mix3(hr,col('#8a6a50'),.22),R2=(a,k)=>Math.sin(a*k+ph)*.5+Math.sin(a*k*2.3+ph*1.7)*.3+Math.sin(a*k*4.1+ph*.6)*.2;
 b.globe(60,26,(x,y,z,az)=>{const A=Math.abs(az);const p=headShape(x,y,z,{jaw:1,nose:0});
  let line=lerp(st.f,st.s,ss(.75,1.25,A));line=lerp(line,st.s-.12,ss(1.25,1.55,A));line=lerp(line,st.b,ss(1.6,2.1,A));line+=st.n*R2(az,6)*(A<1.3?1:.45);if(st.part)line-=.12*Math.cos(az*2-st.part);
  const on=ss(line-.05,line+.09,y);const strand=.0022*Math.sin(az*46+Math.sin(y*7+ph)*2.5)+.0016*Math.sin(az*83+y*5);
  let th=on*(st.th+st.top*ss(.2,1,y)+strand*(1-ss(.93,1,y)))-.005*(1-on);if(st.sp)th+=on*.012*Math.max(0,Math.sin(az*9+ph)*Math.sin(y*11+ph));
  const l=1+th/.09;return [p[0]*l,1.505+(p[1]-1.505)*l,p[2]*l,mix3(hr,hl,clamp(.35+strand*150,0,1)*.8)];},W(B.head),.42);
 if(o.hat)b.globe(24,14,(x,y,z)=>{const q=y<.22?.22:y;return [x*.103,1.512+q*.15,z*.121,wh];},W(B.head),.9);
 if(st.tail==='long'||st.tail==='bob'){const L=st.tail==='long';b.loft((L?[[1.56,.082,.05,.045],[1.50,.094,.062,.04],[1.42,.092,.058,.045],[1.33,.088,.045,.062],[1.24,.074,.03,.078],[1.17,.045,.014,.085]]:[[1.56,.084,.06,.035],[1.49,.097,.078,.026],[1.43,.098,.078,.024],[1.385,.09,.066,.026],[1.375,.07,.05,.026]]).map(([y,rx,rz,z],i)=>[0,y,z,rx,rz,y<1.3?WB(B.chest,B.head,.45):W(B.head),i%2?hr:mix3(hr,hl,.5)]),26,hr,.42,{fold:.03,cap1:true,cap0:true});}
 if(st.tail==='pony')b.loft([[0,1.565,.092,.012,.012],[0,1.572,.118,.026,.022],[0,1.52,.143,.032,.026],[0,1.44,.148,.03,.024],[0,1.36,.14,.02,.016],[0,1.30,.134,.005,.004]].map(q=>[...q,W(B.head)]),12,mix3(hr,hl,.3),.42,{fold:.05});
 if(st.tail==='bun')b.geo(BALL,M4(0,1.60,.085,.034,.032,.03),mix3(hr,hl,.3),W(B.head),.42);
 if(o.glasses){const g=new T.TorusGeometry(.0205,.0016,5,20);[-1,1].forEach(s=>{b.geo(g,M4(s*.0325,1.51,-.0985),[.012,.012,.015],W(B.head),.3);b.geo(CAP,M4(s*.068,1.514,-.052,.0013,.021,.0013,Math.PI/2,s*.32,0),[.012,.012,.015],W(B.head),.3);});b.geo(CAP,M4(0,1.513,-.1,.0013,.004,.0013,0,0,Math.PI/2),[.012,.012,.015],W(B.head),.3);}
 if(o.mask)b.geo(BALL,M4(0,1.452,-.052,.058,.041,.058),col('#a9d3de'),W(B.head),.9);
 // ---- 上衣、領子 ----
 const Ch=W(B.chest),Hp=W(B.hips),bd=o.adult&&fem?.95:1;
 b.loft([[0,.775,0,.166,.121,Hp],[0,.80,0,.170,.124,Hp],[0,.88,0,.160,.117,Hp],[0,.96,-.002,.147*bd,.107,WB(B.hips,B.chest,.35)],[0,1.04,-.004,.147*bd,.107,WB(B.hips,B.chest,.75)],[0,1.13,-.006,.158,.115,Ch],[0,1.21,-.004,.168,.116,Ch],[0,1.27,0,.170,.106,Ch],[0,1.312,.002,.156,.09,Ch],[0,1.336,.004,.116,.075,Ch],[0,1.355,.004,.066,.062,Ch]].map((q,i)=>o.vest&&i<9?[...q,i>2?sh:sh]:q),26,sh,.9,{fold:.014,sq:1.12});
 b.loft([[0,1.343,.003,.069,.066,Ch],[0,1.372,.006,.060,.060,Ch],[0,1.378,.006,.064,.064,Ch],[0,1.35,.002,.086,.08,Ch],[0,1.335,.001,.094,.083,Ch]],20,o.collar?col(o.collar):ac,.88);
 b.geo(new T.BoxGeometry(1,1,1),M4(0,1.29,-.1085,.024,.09,.006,-.08),mix3(sh,[0,0,0],.12),Ch,.9);
 if(!lo)[1.315,1.285,1.255].forEach(y=>b.geo(SPH,M4(0,y,-.1135+(y-1.285)*-.09,.0042,.0042,.002),wh,Ch,.4));
 if(!o.adult){b.geo(new T.BoxGeometry(1,1,1),M4(-.075,1.225,-.114,.062,.017,.003,0,.2),wh,Ch,.5);b.geo(new T.BoxGeometry(1,1,1),M4(-.075,1.225,-.1158,.044,.005,.002,0,.2),col('#23365e'),Ch,.5);}
 if(o.lanyard){[-1,1].forEach(s=>b.geo(CAP,M4(s*.036,1.235,-.114,.0028,.03,.002,-.03,0,s*-.27),col(o.lanyard),Ch,.7));b.geo(new T.BoxGeometry(1,1,1),M4(0,1.125,-.125,.056,.076,.004),wh,Ch,.35);}
 // ---- 手臂 ----
 const LS=!!o.long;
 [[-1,B.auL,B.alL],[1,B.auR,B.alR]].forEach(([s,U,L])=>{const ax=y=>s*lerp(.168,.206,clamp((1.305-y)/.48,0,1));
  const sl=LS?ac:o.raglan?ac:sh,w=y=>y>1.31?WB(B.chest,U,.45):y>1.085?W(U):y>1.02?WB(U,L,.5):W(L);
  b.loft((LS?[[1.345,.014],[1.335,.034],[1.302,.052],[1.2,.053],[1.1,.05],[1.05,.047],[1.0,.045],[.9,.039],[.835,.036],[.838,.027]]:[[1.345,.014],[1.335,.034],[1.305,.052],[1.24,.056],[1.166,.058],[1.165,.0585],[1.148,.0592],[1.147,.0592],[1.125,.061],[1.123,.058],[1.15,.043]]).map(([y,r],i,a)=>[ax(y)-s*(y>1.33?.016:0),y,0,r,r*1.02,w(y),!LS&&o.raglan&&(i===5||i===6)?wh:sl]),14,sl,.9,{fold:.018,cap0:true});
  b.loft([[1.18,.039],[1.1,.037],[1.05,.034],[.98,.0345],[.9,.028],[.845,.0215,.0235],[.82,.0195,.026],[.80,.019,.033],[.775,.0175,.0385],[.75,.0165,.0385],[.732,.0125,.035]].map(([y,r,z])=>[ax(y),y,z?-.001:0,r,z||r,w(y)]),12,sk,.55,{cap1:true});
  // 手：手掌＋手指＋拇指
  const hx=ax(.8);
  [-1.5,-.5,.5,1.5].forEach((q,i)=>b.geo(CAP,M4(hx-s*.003,.712+(Math.abs(q)>1?.008:0),q*.0168-.001,.0082,.0165,.0084,0,0,s*-.10),mix3(sk,blush,.2),W(L),.55));
  b.geo(CAP,M4(hx-s*.008,.775,-.041,.0085,.0115,.0085,.55,0,s*-.1),mix3(sk,blush,.2),W(L),.55);
 });
 // ---- 褲子、鞋子 ----
 b.loft([[0,.785,0,.09,.075,Hp],[0,.80,0,.150,.108,Hp],[0,.88,0,.153,.110,Hp],[0,.98,0,.138,.098,Hp]],20,pt,.9,{cap0:true});
 [[-1,B.luL,B.llL],[1,B.luR,B.llR]].forEach(([s,U,L])=>{const lx=y=>s*lerp(.082,.09,(.84-y)/.75),S=!!o.shorts;
  const w=y=>y>.86?WB(B.hips,U,.3):y>.8?WB(B.hips,U,.75):y>.51?W(U):y>.41?WB(U,L,y>.47?.3:y>.44?.5:.75):W(L);
  b.loft((S?[[.89,.06],[.83,.078],[.75,.082],[.62,.082],[.50,.080],[.49,.078],[.52,.06]]:[[.89,.06],[.83,.078],[.75,.080],[.62,.073],[.52,.064],[.48,.063],[.45,.062],[.42,.061],[.35,.062],[.22,.059],[.1,.06],[.065,.063],[.07,.05]]).map(([y,r])=>[lx(y),y,y<.46&&!S?.006:0,r,r*1.05,w(y)]),18,pt,.9,{fold:.022});
  if(!S&&!o.adult)b.loft([[.79,.081],[.62,.0745],[.48,.0645],[.42,.0625],[.22,.0605],[.075,.0635]].map(([y,r])=>[lx(y)+s*(r+.0008),y,y<.46?.006:0,.0018,.0085,w(y)]),6,wh,.85);
  if(S)b.loft([[.56,.05],[.48,.044],[.45,.042],[.4,.043],[.32,.045],[.2,.034],[.14,.032],[.139,.036],[.06,.036]].map(([y,r])=>[lx(y),y,.004,r,r*1.08,w(y),y<.1395?wh:sk]),14,sk,.6);
  const sx=lx(.05),sc=col(o.shoe);b.globe(20,14,(x,y,z)=>{const t=z<0?1.0:.62;let Y=.046+y*(z<-.35?.034:.05);if(Y<.004)Y=.004;const nar=1-.18*ss(.2,1,Math.abs(z));return [sx+x*.047*nar,Y,-.04+z*.128*t-(z>0?.0:0),Y<.022?wh:sc];},W(L),.6);
 });
 // ---- 書包 ----
 if(o.bag){const bc=col(o.bag),bk=mix3(bc,[0,0,0],.35);b.globe(20,16,(x,y,z)=>{const e=v=>Math.sign(v)*Math.pow(Math.abs(v),.42);return [e(x)*.142,1.11+e(y)*.2,.19+e(z)*.075,bc];},Ch,.85);b.globe(16,10,(x,y,z)=>{const e=v=>Math.sign(v)*Math.pow(Math.abs(v),.45);return [e(x)*.105,1.03+e(y)*.085,.268+e(z)*.026,bk];},Ch,.85);
  [-1,1].forEach(s=>b.loft([[1.0,-.110],[1.1,-.122],[1.2,-.126],[1.28,-.112],[1.33,-.075],[1.35,-.02],[1.34,.06],[1.3,.12]].map(([y,z])=>[s*.098,y,z,.018,.007,Ch]),6,bk,.85));}
 return b.done();
}

const people=K.people=[],_v=new T.Vector3(),_w=new T.Vector3();
K.person=function(o={}){
 const girl=o.girl??(o.style?/bob|long|pony|bun/.test(o.style):Math.random()<.5),adult=!!o.adult;
 const q=Object.assign({skin:pick(SKIN),hair:pick(HAIR),style:pick(girl?K.HAIR_GIRL:K.HAIR_BOY),shirt:'#f3f1ea',accent:'#2c5b8f',raglan:!adult,pants:adult?'#3a3d48':'#22304f',shoe:adult?'#2a2522':pick(['#e9e7e1','#d9dde4','#30343c','#b9463c']),iris:pick(['#3a2214','#2c1a10','#4a2d19']),detail:1,glasses:Math.random()<(adult?.25:.22)},o);
 if(adult&&!o.accent)q.accent=q.shirt;
 const g=new T.Group(),bones=BP.map(()=>new T.Bone());
 BP.forEach(([n,p,x,y,z],i)=>{const P=p<0?null:BP[p];bones[i].position.set(x-(P?P[2]:0),y-(P?P[3]:0),z-(P?P[4]:0));if(P)bones[p].add(bones[i]);});
 // 近看精細、遠看精簡，共用同一副骨架
 const seed=Math.random()*1e9|0,mk=d=>{const M=Math.random;Math.random=K.seeded(seed);try{return new T.SkinnedMesh(build({...q,detail:d}),material());}finally{Math.random=M;}};
 const m=mk(q.detail),m2=mk(.42),inner=new T.Group();inner.add(bones[0],m,m2);inner.updateMatrixWorld(true);const sk=new T.Skeleton(bones);for(const x of [m,m2]){x.bind(sk);x.castShadow=x.receiveShadow=true;x.userData.__s=1;}m.visible=false;
 if(o.face===1)inner.rotation.y=Math.PI; // 某些場景的角色以 +z 為正面
 g.add(inner);g.scale.setScalar(q.scale||1);
 const by={};BP.forEach(([n],i)=>by[n]=bones[i]);
 const rig={g,inner,mesh:m,lo:m2,b:by,face:o.face===1?1:-1,seated:!!o.seated,ph:Math.random()*6.28,seed:Math.random()*100,hs:adult?1.05:1.11,blink:rnd(1,5),w:0,yaw:0,pit:0,ge:0,
  state:{speed:0,talk:0,look:null,gesture:null,mood:0,sitY:.53,idleLook:.35}};
 g.userData.rig=rig;g.userData.head=by.head;people.push(rig);pose(rig,.016,0,null,true);return g;
};
function pose(r,dt,t,cam,snap){
 const b=r.b,s=r.state,k=snap?1:Math.min(1,dt*8),T0=t+r.seed;
 r.w=lerp(r.w,clamp(s.speed/1.2,0,1.35),snap?1:Math.min(1,dt*6));r.ph+=dt*(s.speed||0)*4.6;const w=r.seated?0:r.w,S=Math.sin(r.ph),Cc=Math.cos(r.ph),br=Math.sin(T0*1.7);
 const set=(o,x,y=0,z=0)=>{o.rotation.x=lerp(o.rotation.x,x,k);o.rotation.y=lerp(o.rotation.y,y,k);o.rotation.z=lerp(o.rotation.z,z,k);};
 b.hips.position.y=(r.seated?s.sitY:.84-.012*w+Math.abs(Cc)*.022*w);b.hips.position.x=r.seated?0:Math.sin(T0*.45)*.008*(1-w);
 b.hips.rotation.y=S*.09*w;b.hips.rotation.z=r.seated?0:Math.sin(T0*.45)*.012*(1-w);
 b.chest.rotation.x=-(r.seated?.07:.03+.05*w)-br*.008;b.chest.rotation.y=-S*.16*w;b.chest.scale.setScalar(1+br*.006);
 if(r.seated){b.luL.rotation.set(1.5,.05,-.06);b.luR.rotation.set(1.5,-.05,.06);b.llL.rotation.x=-1.42+Math.sin(r.seed)*.12;b.llR.rotation.x=-1.42-Math.sin(r.seed*2)*.14;}
 else{b.luL.rotation.x=S*.52*w;b.luR.rotation.x=-S*.52*w;b.llL.rotation.x=-(.06+Math.max(0,Math.sin(r.ph+1.9))*1.0)*w-.02;b.llR.rotation.x=-(.06+Math.max(0,Math.sin(r.ph+1.9+Math.PI))*1.0)*w-.02;}
 // 手勢
 const g=s.gesture,tk=s.talk,tgt={};const real=set,put=(o,...v)=>{tgt[o.uuid]=[o,v];};
 if(r.seated&&!g){const f=Math.sin(T0*.6)*.03;put(b.auL,.55+f,-.18,-.02);put(b.alL,1.02,0,.55);put(b.auR,.55-f,.18,.02);put(b.alR,1.02+f,0,-.55);}
 else{const q=Math.sin(T0*3.1),q2=Math.sin(T0*2.3+1);
  if(w>.08||!tk){put(b.auL,-S*.48*w+.03,0,-.04);put(b.auR,S*.48*w+.03,0,.04);put(b.alL,.18+.35*w,0,0);put(b.alR,.18+.35*w,0,0);}
  else{put(b.auL,.32+q*.12,0,-.10);put(b.alL,1.25+q2*.22,0,.28);put(b.auR,.38+q2*.16,0,.12);put(b.alR,1.35+q*.28,0,-.25);}
  if(g==='wave'){put(b.auR,.35,0,2.35);put(b.alR,.25,0,.45+Math.sin(T0*8)*.42);}
  if(g==='write'){put(b.auR,2.0+Math.sin(T0*3)*.10,0,.18);put(b.alR,.55+Math.sin(T0*7)*.12,0,Math.sin(T0*5)*.12);}
  if(g==='note'){put(b.auR,.62,.15,.02);put(b.alR,1.0+Math.sin(T0*6)*.03,0,-.42+Math.sin(T0*2.3)*.07);put(b.auL,.55,-.18,-.02);put(b.alL,1.02,0,.6);}
  if(g==='dribble'){put(b.auR,.55+Math.sin(T0*6.4)*.22,0,.12);put(b.alR,.95+Math.sin(T0*6.4)*.35,0,0);}
  if(g==='raise'){put(b.auR,3.0,0,.12);put(b.alR,.12,0,0);}
  if(g==='tap'){put(b.auR,.55,.18,.02);put(b.alR,1.05+Math.max(0,Math.sin(T0*21))*.12,0,-.5);put(b.auL,.55,-.18,-.02);put(b.alL,1.02,0,.55);}
  if(g==='eat'){const u=Math.max(0,Math.sin(T0*1.6));put(b.auR,.6+u*.25,.1,.1);put(b.alR,1.1+u*1.05,0,-.45);put(b.auL,.55,-.18,-.02);put(b.alL,1.05,0,.55);}
  if(g==='laugh'){put(b.auR,.75,.1,.05);put(b.alR,2.0,0,-.7);b.chest.rotation.x=-.12+Math.abs(Math.sin(T0*9))*-.05;}
  if(g==='serve'){const u=Math.sin(T0*2.2);put(b.auR,.8+u*.18,-.2+u*.2,.05);put(b.alR,.75,0,-.15);put(b.auL,.6,0,0);put(b.alL,.95,0,.2);}
  if(g==='hold'){put(b.auL,.35,0,-.05);put(b.alL,1.45,0,.55);put(b.auR,.35,0,.05);put(b.alR,1.45,0,-.55);}
 }
 for(const u in tgt)real(tgt[u][0],...tgt[u][1]);
 // 頭與視線
 let ty=Math.sin(T0*.37)*s.idleLook+Math.sin(T0*.91)*.12,tp=Math.sin(T0*.53)*.05-(r.seated?.10:0);
 if(s.look){r.g.getWorldPosition(_v);_w.copy(s.look);const wy=Math.atan2(-(_w.x-_v.x),-(_w.z-_v.z));let d=wy-r.g.rotation.y-(r.face===1?Math.PI:0);d=Math.atan2(Math.sin(d),Math.cos(d));ty=clamp(d,-1.25,1.25);tp=clamp(Math.atan2(_w.y-(r.seated?1.2:1.5),Math.hypot(_w.x-_v.x,_w.z-_v.z)),-.6,.5);if(!r.seated)b.chest.rotation.y+=clamp(ty,-.4,.4)*.5;}
 const hk=snap?1:Math.min(1,dt*4.5);r.yaw+=(ty-r.yaw)*hk;r.pit+=(tp-r.pit)*hk;
 b.head.scale.setScalar(r.hs);b.head.rotation.set(r.pit*.8+Math.sin(T0*5.3)*.025*tk,r.yaw*.86,Math.sin(T0*.41)*.03);
 const ey=clamp((ty-r.yaw*.86)*.9,-.45,.45)+Math.sin(Math.floor(T0*1.3)*7.1)*.06;b.eyeL.rotation.set(tp*.25,ey,0);b.eyeR.rotation.set(tp*.25,ey,0);
 // 眨眼、嘴型、眉毛
 r.blink-=dt;let bl=0;if(r.blink<.16){bl=1-Math.abs(r.blink-.08)/.08;if(r.blink<0)r.blink=rnd(1.8,5.5);}
 const lg=g==='laugh'?1:0;b.lids.rotation.x=-clamp(bl,0,1)*1.05-lg*.5;
 const mo=lg?1.9+Math.sin(T0*9)*.5:tk*(1.2+Math.sin(T0*13)*.9+Math.sin(T0*21)*.6);b.mouth.scale.set(1+lg*.35,Math.max(.25,mo*1.25+.25),1+Math.max(0,mo)*.4);
 b.brow.position.y=(1.54-1.385)+lg*.003+tk*Math.sin(T0*2.1)*.0022+s.mood*.003;
}
const cp=new T.Vector3(),LOD=[2.4,3.6,5.5];
K.tickPeople=function(dt,t,cam){cam.getWorldPosition(cp);for(const r of people){if(!r.g.visible||!r.g.parent)continue;r.g.getWorldPosition(_v);const d=_v.distanceTo(cp);const nr=d<LOD[K.tier]*(r.mesh.visible?1.15:1);r.mesh.visible=nr;r.lo.visible=!nr;if(d>45)continue;
  // 遠處的人隔格更新
  if(d>14){r.skip=(r.skip||0)+dt;if((r.f=(r.f||0)+1)%3)continue;pose(r,Math.min(r.skip,.1),t,cam);r.skip=0;}else pose(r,dt,t,cam);}};
})();
