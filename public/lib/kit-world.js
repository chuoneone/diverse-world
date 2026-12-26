/* 共用 3D 引擎（3/3 場景）：貼圖、倒角傢俱、校舍外牆、樹木、草地、合併繪製。 */
(function(){
'use strict';
const T=THREE,K=window.Kit,{clamp,lerp}=K,Mat=K.Mat;
const C=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c;};
const tex=(c,rx=1,ry=1,lin)=>{const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);if(lin)t.encoding=T.LinearEncoding;return t;};
K.canvas=C;K.tex=tex;
const R=K.seeded(11),r=(a,b)=>a+R()*(b-a),pk=a=>a[R()*a.length|0];
// 以高度圖產生法線貼圖（可無縫拼接）
K.normalFrom=function(c,k=2){const w=c.width,h=c.height,s=c.getContext('2d').getImageData(0,0,w,h).data;return C(w,h,g=>{const o=g.createImageData(w,h),H=(x,y)=>s[(((y+h)%h)*w+(x+w)%w)*4]/255;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(H(x-1,y)-H(x+1,y))*k,dy=(H(x,y-1)-H(x,y+1))*k,l=Math.hypot(dx,dy,1),i=(y*w+x)*4;o.data[i]=(dx/l*.5+.5)*255;o.data[i+1]=(-dy/l*.5+.5)*255;o.data[i+2]=(1/l*.5+.5)*255;o.data[i+3]=255;}g.putImageData(o,0,0);});};
const speck=(g,w,h,n,cs,a,b,al=[.3,.9])=>{for(let i=0;i<n;i++){g.fillStyle=pk(cs);g.globalAlpha=r(...al);const s=r(a,b);g.beginPath();g.ellipse(R()*w,R()*h,s,s*r(.45,1),R()*3,0,7);g.fill();}g.globalAlpha=1;};
const lib={};const once=(k,f)=>lib[k]||(lib[k]=f());
const mk=(c,rx,ry,o={},nk)=>{const p=Object.assign({map:tex(c,rx,ry)},o);if(nk){const n=once(nk.id,()=>K.normalFrom(nk.c,nk.k));p.normalMap=tex(n,rx,ry,true);p.normalScale=new T.Vector2(nk.s||1,nk.s||1);}return new Mat(p);};
K.mat={
 // 磨石子地：60 公分一格，銅條分隔
 terrazzo(rx,ry){const c=once('tz',()=>C(1024,1024,(g,w,h)=>{g.fillStyle='#c9c3b5';g.fillRect(0,0,w,h);speck(g,w,h,9000,['#8d8a82','#ece8de','#737c76','#b29d86','#5c5a55','#a8aea4','#dbd2c2','#9c6f58'],1,6.5);for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle=`rgba(${R()<.5?'255,250,235':'70,60,45'},${r(.01,.05)})`;g.fillRect(i*256,j*256,256,256);}g.strokeStyle='#8f7b4d';g.lineWidth=3;for(let i=0;i<4;i++){g.beginPath();g.moveTo(i*256+1,0);g.lineTo(i*256+1,h);g.moveTo(0,i*256+1);g.lineTo(w,i*256+1);g.stroke();}}));return mk(c,rx,ry,{roughness:.34});},
 // 木地板
 floor(rx,ry){const c=once('fl',()=>C(1024,1024,(g,w,h)=>{for(let i=0;i<8;i++){let x=-R()*300;while(x<w){const L=r(260,520),b=r(.86,1.08);g.fillStyle=`rgb(${190*b|0},${142*b|0},${92*b|0})`;g.fillRect(x,i*128,L,128);g.save();g.beginPath();g.rect(x,i*128,L,128);g.clip();for(let j=0;j<46;j++){g.strokeStyle=`rgba(${R()<.6?'84,48,20':'235,190,130'},${r(.03,.16)})`;g.lineWidth=r(.6,2.4);const y=i*128+R()*128;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+L*.3,y+r(-9,9),x+L*.6,y+r(-9,9),x+L,y+r(-5,5));g.stroke();}g.restore();g.fillStyle='rgba(48,26,10,.55)';g.fillRect(x,i*128,2.5,128);x+=L;}g.fillRect(0,i*128,w,2.5);}}));return mk(c,rx,ry,{roughness:.42});},
 wood(col='#b98d5e',o={}){const c=once('wd'+col,()=>C(512,512,(g,w,h)=>{g.fillStyle=col;g.fillRect(0,0,w,h);for(let j=0;j<150;j++){g.strokeStyle=`rgba(${R()<.62?'60,32,12':'255,225,175'},${r(.03,.15)})`;g.lineWidth=r(.5,3);const y=R()*h,a=r(4,16);g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.3,y+a,w*.6,y-a,w,y);g.stroke();}}));return mk(c,1,1,Object.assign({roughness:.5},o));},
 plaster(col='#ece6d8',rx=1,ry=1){const c=once('pl',()=>C(512,512,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);speck(g,w,h,900,['#f4f1ea','#fdfcf9','#efebe2'],10,44,[.03,.07]);}));const b=once('plb',()=>C(256,256,(g,w,h)=>{g.fillStyle='#888';g.fillRect(0,0,w,h);speck(g,w,h,2600,['#777','#999','#8d8d8d'],1,4,[.2,.6]);}));return mk(c,rx,ry,{color:col,roughness:.93},{id:'pln',c:b,k:1,s:.22});},
 // 校舍外牆：二丁掛磁磚
 tile(col='#dccbb0',rx=1,ry=1){const c=once('ti',()=>C(512,512,(g,w,h)=>{g.fillStyle='#b9ad9b';g.fillRect(0,0,w,h);for(let y=0;y<16;y++)for(let x=-1;x<5;x++){const v=r(216,255)|0;g.fillStyle=`rgb(${v},${v-r(0,7)|0},${v-r(2,14)|0})`;g.fillRect(x*128+(y%2)*64+2,y*32+2,124,28);}speck(g,w,h,240,['#8b7d69'],8,60,[.015,.05]);}));const b=once('tib',()=>C(512,512,(g,w,h)=>{g.fillStyle='#333';g.fillRect(0,0,w,h);for(let y=0;y<16;y++)for(let x=-1;x<5;x++){g.fillStyle='#ccc';g.fillRect(x*128+(y%2)*64+3,y*32+3,122,26);}}));return mk(c,rx,ry,{color:col,roughness:.58},{id:'tin',c:b,k:1.6,s:.8});},
 // 連鎖磚步道
 paver(rx,ry,col='#ffffff'){const c=once('pv',()=>C(512,512,(g,w,h)=>{g.fillStyle='#857d72';g.fillRect(0,0,w,h);const cs=['#b9a897','#c4b6a6','#a99a8b','#b3897a','#bfb2a2'];for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=(x+y)%2;g.fillStyle=pk(cs);if(v){g.fillRect(x*64+2,y*64+2,60,28);g.fillStyle=pk(cs);g.fillRect(x*64+2,y*64+34,60,28);}else{g.fillRect(x*64+2,y*64+2,28,60);g.fillStyle=pk(cs);g.fillRect(x*64+34,y*64+2,28,60);}}speck(g,w,h,3000,['#5f584f','#e5dccf'],.6,2,[.05,.25]);}));const b=once('pvb',()=>C(512,512,(g,w,h)=>{g.fillStyle='#222';g.fillRect(0,0,w,h);g.fillStyle='#bbb';for(let y=0;y<8;y++)for(let x=0;x<8;x++){if((x+y)%2){g.fillRect(x*64+3,y*64+3,58,26);g.fillRect(x*64+3,y*64+35,58,26);}else{g.fillRect(x*64+3,y*64+3,26,58);g.fillRect(x*64+35,y*64+3,26,58);}}}));return mk(c,rx,ry,{color:col,roughness:.88},{id:'pvn',c:b,k:1.6,s:.9});},
 concrete(rx,ry,col='#fff'){const c=once('cc',()=>C(512,512,(g,w,h)=>{g.fillStyle='#b3b0a7';g.fillRect(0,0,w,h);speck(g,w,h,200,['#8f8b81','#c9c6bd'],20,90,[.03,.09]);speck(g,w,h,6000,['#7d796f','#d5d2c9'],.5,1.6,[.08,.3]);}));return mk(c,rx,ry,{color:col,roughness:.92});},
 grass(rx,ry){const c=once('gr',()=>C(512,512,(g,w,h)=>{g.fillStyle='#64853d';g.fillRect(0,0,w,h);speck(g,w,h,120,['#4f7131','#87984a'],20,80,[.05,.16]);for(let i=0;i<9000;i++){g.strokeStyle=pk(['#4c6e2c','#7d9c49','#5b7f36','#93a857']);g.globalAlpha=r(.2,.7);g.lineWidth=1.2;const x=R()*w,y=R()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+r(-3,3),y-r(3,9));g.stroke();}g.globalAlpha=1;}));return mk(c,rx,ry,{roughness:1});},
 metal(col,o={}){return new Mat(Object.assign({color:col,metalness:.75,roughness:.36},o));}
};
// 倒角方塊：邊緣會吃到光，不再是死板的直角
const rc={};
K.rbox=function(w,h,d,q){q=Math.min(q??.012,w*.48,h*.48,d*.48);const k=[w,h,d,q].map(v=>v.toFixed(4)).join();if(rc[k])return rc[k];
 const g=new T.BoxGeometry(w,h,d,3,3,3),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,H=[w/2,h/2,d/2],v=[0,0,0];
 for(let i=0;i<p.count;i++){for(let j=0;j<3;j++){let x=p.array[i*3+j];if(Math.abs(x)<H[j]*.9)x=Math.sign(x)*(H[j]-q);v[j]=x;}
  const I=v.map((x,j)=>clamp(x,-(H[j]-q),H[j]-q)),D=v.map((x,j)=>x-I[j]),l=Math.hypot(...D);if(l>1e-7){for(let j=0;j<3;j++){n.array[i*3+j]=D[j]/l;p.array[i*3+j]=I[j]+D[j]/l*q;}}}
 return rc[k]=g;};
// 靜態物件合併：上千個零件併成幾次繪製，平板才跑得動
K.batch=function(scene,keep=new Set()){
 const G=new Map(),dead=[];scene.updateMatrixWorld(true);
 scene.children.slice().forEach(m=>{if(!m.isMesh||m.isInstancedMesh||m.isSkinnedMesh||keep.has(m)||m.userData.keep||m.userData.it||m.userData.sky||m.children.length)return;const q=m.material;if(Array.isArray(q)||!(q instanceof Mat||q.isMeshBasicMaterial)||q.transparent||q.alphaTest||q.userData.solo||!m.geometry.index||!m.visible)return;
  const id=[q.map?q.uuid:'',q.normalMap?q.uuid:'',q.roughness,q.metalness,q.side,q.shadowSide,q.type,q.emissive?q.emissive.getHex()+'_'+q.emissiveIntensity:'',m.userData.cast===false].join();(G.get(id)||G.set(id,[]).get(id)).push(m);});
 for(const l of G.values()){if(l.length<2)continue;let nv=0,ni=0;l.forEach(m=>{nv+=m.geometry.attributes.position.count;ni+=m.geometry.index.count;});
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),Q=new Float32Array(nv*3),I=new Uint32Array(ni);let o=0,k=0;const v=new T.Vector3(),nm=new T.Matrix3();
  l.forEach(m=>{const g=m.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,c=m.material.color;nm.getNormalMatrix(m.matrixWorld);const flip=m.matrixWorld.determinant()<0;
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);P.set([v.x,v.y,v.z],(o+i)*3);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();N.set([v.x,v.y,v.z],(o+i)*3);if(u)U.set([u.getX(i),u.getY(i)],(o+i)*2);Q.set([c.r,c.g,c.b],(o+i)*3);}
   const x=g.index;for(let i=0;i<x.count;i+=3){I[k++]=o+x.getX(i);I[k++]=o+x.getX(i+(flip?2:1));I[k++]=o+x.getX(i+(flip?1:2));}o+=p.count;dead.push(m);});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setAttribute('color',new T.BufferAttribute(Q,3));g.setIndex(new T.BufferAttribute(I,1));
  const s=l[0].material,mm=s.clone();mm.color.set('#fff');mm.vertexColors=true;const M=new T.Mesh(g,mm);M.userData.cast=l[0].userData.cast;M.raycast=()=>{};scene.add(M);}
 dead.forEach(m=>scene.remove(m));return dead.length;};
// 樹：樹幹＋上千片葉簇，隨風搖
const wind={value:0};K.wind=wind;
K.trees=function(scene,list,o={}){
 const blobs=[],bark=K.mat.wood('#7a6048',{roughness:.95});
 list.forEach(([X,Z,s=1,gy=0,hue=0])=>{const H=2.5*s,V=(x,y,z)=>new T.Vector3(x,y,z),tr=[];
  for(let i=0;i<5;i++)tr.push([Math.sin(i*1.7+X)*.05*s,i/4*H,.17*s*(1-i*.14)*(i?1:1.35)]);
  for(let i=0;i<4;i++)limb(scene,V(X+tr[i][0],gy+tr[i][1],Z),V(X+tr[i+1][0],gy+tr[i+1][1],Z),tr[i][2],tr[i+1][2],bark);
  const mid=V(X,gy+H+s*.45,Z);
  for(let i=0;i<7;i++){const a=i/7*6.28+X,c=V(X+Math.cos(a)*s*r(.6,1.05),gy+H+s*r(.1,.9),Z+Math.sin(a)*s*r(.6,1.05));limb(scene,V(X+tr[3][0],gy+H*.78,Z),c,.07*s,.025*s,bark);blobs.push({c,rad:s*r(.78,1.08),mid,s,hue});}
  blobs.push({c:V(X,gy+H+s*1.25,Z),rad:s*1.1,mid,s,hue});});
 return leaves(scene,blobs,o.n||64,.045);};
function leaves(scene,blobs,cnt,sw){
 const lc=once('leaf',()=>C(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<30;i++){const a=R()*6.28,d=R()*82,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d,L=r(26,44),b=r(.62,1.12);g.save();g.translate(x,y);g.rotate(r(0,6.28));g.fillStyle=`rgb(${118*b|0},${156*b|0},${66*b|0})`;g.beginPath();g.moveTo(-L*.5,0);g.quadraticCurveTo(0,-L*.34,L*.5,0);g.quadraticCurveTo(0,L*.34,-L*.5,0);g.fill();g.strokeStyle='rgba(225,240,165,.35)';g.lineWidth=1.2;g.beginPath();g.moveTo(-L*.45,0);g.lineTo(L*.45,0);g.stroke();g.restore();}}));
 const P=[],N=[],U=[],Q=[],I=[],v=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3(),n=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),col=new T.Color();
 blobs.forEach(B=>{for(let i=0;i<cnt;i++){const u=R()*2-1,a=R()*6.28,h=Math.sqrt(1-u*u),d=B.rad*Math.pow(R(),.36);v.set(Math.cos(a)*h,u*(B.sy||.82),Math.sin(a)*h).multiplyScalar(d).add(B.c);
  n.copy(v).sub(B.mid).normalize();n.y+=.25;n.normalize();e.set(R()*6.28,R()*6.28,R()*6.28);q.setFromEuler(e);const sz=B.s*r(.26,.44);x.set(1,0,0).applyQuaternion(q).multiplyScalar(sz);y.set(0,1,0).applyQuaternion(q).multiplyScalar(sz);
  const dep=clamp(v.distanceTo(B.mid)/(B.sw||B.s*1.7),0,1),lt=.42+.62*dep*(.72+.28*n.y);col.setHSL(.24+(B.hue||0)+r(-.02,.03),.12,1).multiplyScalar(lt*r(.85,1.12));if(B.flower&&R()<.16)col.set(B.flower).multiplyScalar(2.2);
  const b=P.length/3;[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>{P.push(v.x+x.x*i+y.x*j,v.y+x.y*i+y.y*j,v.z+x.z*i+y.z*j);N.push(n.x,n.y,n.z);U.push((i+1)/2,(j+1)/2);Q.push(col.r,col.g,col.b);});I.push(b,b+1,b+2,b,b+2,b+3);}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(Q,3));g.setIndex(I);
 const m=new Mat({map:new T.CanvasTexture(lc),alphaTest:.45,side:T.DoubleSide,vertexColors:true,roughness:.75});sway(m,sw);
 // 葉片正反面用同一個球面法線，避免一片亮一片黑
 const pre=m.onBeforeCompile;m.onBeforeCompile=s=>{pre(s);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;').replace('#include <output_fragment>','outgoingLight+=diffuseColor.rgb*vec3(.10,.13,.03);\n#include <output_fragment>');};
 const M=new T.Mesh(g,m);M.raycast=()=>{};scene.add(M);return M;}
function limb(scene,a,b,r0,r1,m){const d=b.clone().sub(a),L=d.length(),g=new T.CylinderGeometry(r1,r0,L,9,1);const o=new T.Mesh(g,m);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());scene.add(o);}
function sway(m,k){m.onBeforeCompile=s=>{s.uniforms.wT=wind;s.uniforms.wK={value:k};s.vertexShader='uniform float wT,wK;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nfloat wp=wT*1.4+position.x*.7+position.z*.5;transformed+=vec3(sin(wp)+.5*sin(wp*2.7+position.y*3.),.3*sin(wp*1.9),cos(wp*1.2+position.y))*wK;`);};}
// 草叢與灌木（實例化）
K.grass=function(scene,rects,n=900,o={}){
 const g=new T.BufferGeometry(),P=[],N=[],Q=[],I=[];for(let i=0;i<7;i++){const a=R()*6.28,d=R()*.05,h=r(.10,.2)*(o.h||1),w=.007,l=r(.02,.08),x=Math.cos(a)*d,z=Math.sin(a)*d,dx=Math.cos(a+1.57)*w,dz=Math.sin(a+1.57)*w,b=P.length/3;P.push(x-dx,0,z-dz,x+dx,0,z+dz,x+Math.cos(a)*l*.4-dx*.7,h*.6,z+Math.sin(a)*l*.4-dz*.7,x+Math.cos(a)*l*.4+dx*.7,h*.6,z+Math.sin(a)*l*.4+dz*.7,x+Math.cos(a)*l,h,z+Math.sin(a)*l);for(let j=0;j<5;j++){N.push(0,1,0);const k=[.35,.35,.8,.8,1.15][j];Q.push(k,k,k);}I.push(b,b+1,b+2,b+1,b+3,b+2,b+2,b+3,b+4);}
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(Q,3));g.setIndex(I);
 const m=new Mat({vertexColors:true,side:T.DoubleSide,roughness:.9});sway(m,.012);const M=new T.InstancedMesh(g,m,n),d=new T.Object3D(),c=new T.Color();const A=rects.map(q=>(q[2]-q[0])*(q[3]-q[1])),S=A.reduce((a,b)=>a+b,0);
 for(let i=0;i<n;i++){let u=R()*S,k=0;while(u>A[k]&&k<A.length-1)u-=A[k++];const q=rects[k];d.position.set(r(q[0],q[2]),q[4]||0,r(q[1],q[3]));d.rotation.y=R()*6.28;d.scale.setScalar(r(.7,1.4));d.updateMatrix();M.setMatrixAt(i,d.matrix);c.setHSL(r(.2,.27),r(.42,.6),r(.26,.4));M.setColorAt(i,c);}
 M.userData.cast=false;M.frustumCulled=false;M.raycast=()=>{};scene.add(M);return M;};
// 灌木叢：和樹共用葉簇，只是沒有樹幹
K.bushes=function(scene,list){leaves(scene,list.map(([x,z,w=1,y=0,f])=>({c:new T.Vector3(x,y+.3*w,z),rad:.46*w,mid:new T.Vector3(x,y+.05,z),s:w*.62,flower:f,sy:.8})),90,.015);};
// 窗：鋁框、可透視的玻璃；axis='x' 表示玻璃面朝 x
const frame=()=>once('fr',()=>new Mat({color:'#c9cdcd',metalness:.55,roughness:.38}));
const glass=()=>once('gl',()=>new Mat({color:'#dff0f7',transparent:true,opacity:.13,roughness:.04,metalness:.1,depthWrite:false,side:T.DoubleSide}));
K.window=function(scene,x,y,z,w,h,axis='x'){const f=frame(),B=(a,b,c,dx,dy,dz)=>{const m=new T.Mesh(axis==='x'?K.rbox(c,b,a,.006):K.rbox(a,b,c,.006),f);axis==='x'?m.position.set(x+dz,y+dy,z+dx):m.position.set(x+dx,y+dy,z+dz);scene.add(m);};
 B(w,.05,.09,0,h/2-.025,0);B(w,.05,.12,0,-h/2+.025,0);[-1,1].forEach(s=>B(.05,h,.09,s*(w/2-.025),0,0));B(.045,h-.08,.05,-.02,0,.02);B(.045,h-.08,.05,.02,0,-.02);
 const g=new T.Mesh(new T.PlaneGeometry(w-.08,h-.08),glass());g.position.set(x,y,z);if(axis==='x')g.rotation.y=Math.PI/2;g.raycast=()=>{};g.userData.noShadow=1;scene.add(g);};
// 會微微飄動的窗簾
K.curtain=function(scene,x,y,z,w,h,axis='x',col='#d8cba6'){const g=new T.PlaneGeometry(w,h,24,10),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)/w*34)*.035);g.computeVertexNormals();const m=once('cu'+col,()=>{const m=new Mat({color:col,side:T.DoubleSide,roughness:1,emissive:col,emissiveIntensity:.06});m.onBeforeCompile=s=>{s.uniforms.wT=wind;s.vertexShader='uniform float wT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat hg=clamp(.5-uv.y+.5,0.,1.);transformed.z+=(sin(wT*1.1+position.x*2.)*.05+sin(wT*.7)*.04)*hg*hg;');};return m;});const M=new T.Mesh(g,m);M.position.set(x,y,z);if(axis==='x')M.rotation.y=Math.PI/2;scene.add(M);return M;};
// 日光燈：格柵燈座＋發光燈管（回傳的 mat 可以控制閃爍）
K.lamp=function(scene,x,y,z,rot=0,own){const c=Math.cos(rot),s=Math.sin(rot),P=(m,a,b,o)=>{m.position.set(x+a*c+o*s,y+b,z-a*s+o*c);scene.add(m);};
 const h=new T.Mesh(K.rbox(1.34,.06,.34,.01),once('lh',()=>new Mat({color:'#f2f1ec',roughness:.6})));h.rotation.y=rot;P(h,0,.02,0);
 const m=own?new T.MeshBasicMaterial({color:new T.Color(3.2,3.15,3)}):once('lt',()=>new T.MeshBasicMaterial({color:new T.Color(3.2,3.15,3)}));if(own)m.userData.solo=1;
 const g=once('ltg',()=>new T.CylinderGeometry(.018,.018,1.22,8).rotateZ(Math.PI/2));[-.08,.08].forEach(o=>{const t=new T.Mesh(g,m);t.rotation.y=rot;t.userData.cast=false;P(t,0,-.03,o);});return {m};};
// 課桌椅（鋼管＋木紋，台灣教室款）
K.desk=function(scene,x,z,o={}){const top=once('dt',()=>K.mat.wood('#c69a68',{roughness:.42})),st=once('ds',()=>new Mat({color:'#7d8a92',metalness:.6,roughness:.4})),tray=once('dy',()=>new Mat({color:'#8b979d',metalness:.35,roughness:.5}));
 const add=(g,m,a,b,c)=>{const q=new T.Mesh(g,m);q.position.set(x+a,b,z+c);scene.add(q);return q;};const w=o.w||.68,H=o.h||.75;
 let t=null;if(!o.noTop)t=add(K.rbox(w,.028,.46,.01),top,0,H,0);add(K.rbox(w-.06,.12,.38,.01),tray,0,H-.085,0);
 const tb=K.tube(H-.02,.013);[-1,1].forEach(s=>{add(tb,st,s*(w/2-.05),(H-.02)/2,-.17);add(tb,st,s*(w/2-.05),(H-.02)/2,.17);add(K.rbox(.024,.024,.36,.01),st,s*(w/2-.05),.1,0);});
 const sz=o.chair||.54,B=(o.seat||.45);add(K.rbox(.38,.022,.37,.01),top,0,B,sz);add(K.rbox(.37,.17,.018,.008),top,0,B+.33,sz+.2);
 [-1,1].forEach(s=>{add(K.tube(B,.012),st,s*.165,B/2,sz-.15);add(K.tube(B+.4,.012),st,s*.165,(B+.4)/2,sz+.185);add(K.rbox(.02,.02,.33,.008),st,s*.165,B-.02,sz+.02);});return t;};
const tc={};K.tube=(h,rr)=>tc[h+'_'+rr]||(tc[h+'_'+rr]=new T.CylinderGeometry(rr,rr,h,8));
// 桌上的書、水壺
K.stuff=function(scene,x,y,z){const q=R();const m=c=>once('sf'+c,()=>new Mat({color:c,roughness:.6}));const cs=['#b9483c','#2f6fa8','#3e8a5c','#d79a35','#5b4a86','#dfd8c8'];
 if(q<.75){let h=y;for(let i=0;i<1+R()*3;i++){const b=new T.Mesh(K.rbox(.18,.02,.25,.004),m(pk(cs)));b.position.set(x-.14+r(-.02,.02),h+.01,z+r(-.03,.03));b.rotation.y=r(-.2,.2);scene.add(b);h+=.021;}}
 if(q>.35){const b=new T.Mesh(new T.CylinderGeometry(.032,.034,.19,14),m(pk(['#7fb6c9','#d98c8c','#9ec39a','#e3e0d8'])));b.position.set(x+.25,y+.095,z-.12);scene.add(b);const c=new T.Mesh(new T.CylinderGeometry(.022,.026,.035,12),m('#3a3f45'));c.position.set(x+.25,y+.205,z-.12);scene.add(c);}
 if(q<.5){const b=new T.Mesh(K.rbox(.2,.045,.07,.018),m(pk(cs)));b.position.set(x+.08,y+.024,z-.14);b.rotation.y=r(-.3,.3);scene.add(b);}};
// ---- 黑板：板擦粉痕、粉筆顆粒、鋁框、粉筆溝（三關共用）----
const BR=K.seeded(77),br=(a,b)=>a+BR()*(b-a),HAND='"LXGW WenKai TC","Kaiti TC","DFKai-SB",serif';
// 底：w×h 畫布；side=-1 窗在左、1 窗在右
K.boardBase=function(w,h,side=1){return once('bb'+w+'_'+h+side,()=>C(w,h,g=>{
 g.fillStyle='#31483f';g.fillRect(0,0,w,h);
 // 沒擦乾淨的舊字
 g.save();g.filter='blur(2.5px)';g.fillStyle='rgba(225,235,225,.055)';g.font='700 '+h*.13+'px '+HAND;['主詞＋動詞','3x + 5 = 20','x = 5','聯絡簿','第 12 頁','小考範圍'].forEach((t,i)=>g.fillText(t,w*(.05+.33*(i%3))+br(-20,30),h*(.36+.42*(i/3|0))));g.restore();
 // 板擦來回抹的寬帶：每一道都有細條紋
 for(let i=0;i<34;i++){const x=br(-.1,.95)*w,y=br(.02,.98)*h,L=br(.16,.5)*w,b=h*br(.09,.15),a=br(-.22,.22),bow=br(-.08,.08)*h,k=br(.03,.085);g.save();g.translate(x,y);g.rotate(a);for(let j=0;j<26;j++){const v=(j/25-.5)*b;g.strokeStyle=`rgba(222,232,222,${k*br(.2,1.7)})`;g.lineWidth=b/22;g.beginPath();g.moveTo(br(-8,8),v);g.quadraticCurveTo(L/2,v+bow,L+br(-14,14),v);g.stroke();}g.strokeStyle=`rgba(232,240,232,${k*1.5})`;g.lineWidth=2;g.beginPath();g.moveTo(L,-b/2);g.lineTo(L+br(-6,6),b/2);g.stroke();g.restore();}
 // 濕抹布留下的深色水痕、下緣積粉、細刮痕
 for(let i=0;i<5;i++){const x=br(0,1)*w;const q=g.createLinearGradient(x-70,0,x+70,0);q.addColorStop(0,'rgba(14,26,21,0)');q.addColorStop(.5,'rgba(14,26,21,.17)');q.addColorStop(1,'rgba(14,26,21,0)');g.fillStyle=q;g.fillRect(x-70,0,140,h);}
 let q=g.createLinearGradient(0,h*.72,0,h);q.addColorStop(0,'rgba(226,234,226,0)');q.addColorStop(1,'rgba(226,234,226,.15)');g.fillStyle=q;g.fillRect(0,0,w,h);
 q=g.createLinearGradient(side>0?w:0,0,side>0?0:w,0);q.addColorStop(0,'rgba(226,238,240,.13)');q.addColorStop(.45,'rgba(200,215,210,.03)');q.addColorStop(1,'rgba(6,14,10,.17)');g.fillStyle=q;g.fillRect(0,0,w,h);
 for(let i=0;i<26;i++){g.strokeStyle=`rgba(${BR()<.5?'235,240,235':'15,26,20'},${br(.04,.12)})`;g.lineWidth=.8;const x=BR()*w,y=BR()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+br(-60,60),y+br(-14,14));g.stroke();}
 const n=g.getImageData(0,0,w,h),d=n.data;for(let i=0;i<d.length;i+=4){const v=(BR()-.5)*13;d[i]+=v;d[i+1]+=v;d[i+2]+=v;}g.putImageData(n,0,0);
 // 兩片板子的接縫
 g.fillStyle='rgba(8,14,11,.55)';g.fillRect(w/2-1,0,2,h);g.fillStyle='rgba(230,238,230,.10)';g.fillRect(w/2+1,0,1.5,h);}));};
// 粉筆字：有顆粒、有缺口、筆畫邊緣掉粉
let grain=null;const mkGrain=()=>{if(!grain)grain=C(512,512,c=>{const d=c.createImageData(512,512);for(let y=0;y<512;y++)for(let x=0;x<512;x++){const v=BR(),st=BR()*.5+.5*Math.abs(Math.sin(x*.41+y*.93));d.data[(y*512+x)*4+3]=v<.24?235*st:v<.55?90*st:0;}c.putImageData(d,0,0);});return grain;};
K.grain=(g,w,h)=>{g.save();g.globalCompositeOperation='destination-out';g.globalAlpha=1;g.fillStyle=g.createPattern(mkGrain(),'repeat');g.fillRect(0,0,w,h);g.restore();};
K.chalk=function(g,t,x,y,size,color='#eef0e6',align='left',weight=500){
 g.font=`${weight} ${size}px ${HAND}`;const w=Math.ceil(g.measureText(t).width)+size,h=Math.ceil(size*1.7);
 const o=C(w,h,c=>{c.font=`${weight} ${size}px ${HAND}`;c.textBaseline='top';c.fillStyle=color;let px=size/2;for(const ch of t){const cw=c.measureText(ch).width;c.save();c.translate(px+cw/2,size*.75+br(-.02,.02)*size);c.rotate(br(-.022,.022));c.scale(1,br(.97,1.03));c.fillText(ch,-cw/2,-size*.5);c.globalAlpha=.4;c.fillText(ch,-cw/2+size*.014,-size*.5+size*.01);c.restore();px+=cw;}
  K.grain(c,w,h);});
 const X=(align==='center'?x-(w-size)/2:align==='right'?x-(w-size):x)-size/2,Y=y-size*.25;
 g.save();g.globalAlpha=.16;g.filter=`blur(${size*.05}px)`;g.drawImage(o,X+size*.02,Y+size*.05);g.restore();g.globalAlpha=.95;g.drawImage(o,X,Y);g.globalAlpha=1;};
// 掛在 z 面上、朝 +z；回傳板面網格
K.board=function(scene,map,x,y,z,w=4.2,h=1.26){
 const al=once('bal',()=>new Mat({color:'#b9bdbb',metalness:.7,roughness:.42})),B=(a,b,c,dx,dy,dz,m=al)=>{const q=new T.Mesh(K.rbox(a,b,c,.005),m);q.position.set(x+dx,y+dy,z+dz);scene.add(q);return q;};
 B(w+.06,h+.06,.03,0,0,.015,once('bbk',()=>new Mat({color:'#4a4f4c'})));for(const s of [-1,1]){B(w+.09,.04,.05,0,s*(h/2+.02),.03);B(.04,h+.08,.05,s*(w/2+.025),0,.03);}
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new Mat({map,roughness:.6,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.05}));m.position.set(x,y,z+.034);m.userData.cast=false;scene.add(m);
 // 粉筆溝與粉筆灰
 const ty=-h/2-.075;B(w-.1,.012,.1,0,ty,.08);B(w-.1,.035,.01,0,ty+.012,.13);
 const dust=C(1024,32,g=>{for(let i=0;i<1500;i++){g.fillStyle=`rgba(245,245,238,${br(.05,.5)})`;const u=BR()*1024;g.fillRect(u,br(2,30),br(1,9),br(.6,2.5));}});const dm=new T.Mesh(new T.PlaneGeometry(w-.12,.085),new Mat({map:new T.CanvasTexture(dust),transparent:true,roughness:1,depthWrite:false}));dm.rotation.x=-Math.PI/2;dm.position.set(x,y+ty+.0085,z+.08);dm.userData.noShadow=1;scene.add(dm);
 const g=once('ck',()=>new T.CylinderGeometry(.0055,.0055,.075,8).rotateZ(Math.PI/2)),g2=once('ck2',()=>new T.CylinderGeometry(.0055,.0055,.03,8).rotateZ(Math.PI/2));
 ['#f7f6ef','#f7f6ef','#f0dd86','#eda49c','#f7f6ef','#9cc3dc'].forEach((c,i)=>{const q=new T.Mesh(i%2?g2:g,once('ckm'+c,()=>new Mat({color:c,roughness:1})));q.position.set(x-w*.3+i*.13+br(-.03,.03),y+ty+.013,z+.075+br(-.02,.02));q.rotation.y=br(-.5,.5);scene.add(q);});
 for(const [dx,c] of [[w*.24,'#2f5c8c'],[w*.31,'#7a4a34']]){B(.14,.028,.055,dx,ty+.034,.08,once('er'+c,()=>new Mat({color:c,roughness:.7})));B(.138,.016,.053,dx,ty+.014,.08,once('erf',()=>new Mat({color:'#c9c8c0',roughness:1})));}
 return m;};
// 牆：貼圖用公尺計算，大片牆面不會被拉長
K.wbox=function(w,h,d,m=2){const g=new T.BoxGeometry(w,h,d),u=g.attributes.uv,D=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let i=0;i<24;i++){const q=D[i>>2];u.setXY(i,u.getX(i)*q[0]/m,u.getY(i)*q[1]/m);}return g;};
// 建築工具：牆（可開窗開門）、天花板、地板；三關共用
K.arch=function(scene,push,lam){
const mkT=(a,b,f)=>new T.CanvasTexture(C(a,b,f));
function box(w,h,d,x,y,z,mat,collide=true){
  const m=new T.Mesh(mat&&mat.map?K.wbox(w,h,d):K.rbox(w,h,d,.008),typeof mat==='number'?lam(mat):mat);
  m.position.set(x,y,z);scene.add(m);
  if(collide) push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
  return m;
}
const ds=m=>{m.shadowSide=T.DoubleSide;return m;},plc={};const pl=c=>plc[c]||(plc[c]=ds(K.mat.plaster(c)));
const tlc={};const tl=c=>tlc[c]||(tlc[c]=ds(K.mat.tile(c)));
const WALL=0xebe6d8, WAIN=0x7c9e95, TRIM=0x8a6f52, SKIRT=0x4f4a44;
// 牆：可以開窗、開門。holes:{s,e,y0,y1,win:片數,door}
function wall(ax,a1,a2,c,o={}){
  const t=o.t||.2,h=o.h||3.2,y00=o.y||0,lo=o.lo??pl(WAIN),up=o.up??pl(WALL),D=1.05,X=ax==='x';
  const put=(s,e,y0,y1,m,tt=t)=>{if(e-s<.02||y1-y0<.02)return;const L=e-s,cc=(s+e)/2;box(X?L:tt,y1-y0,X?tt:L,X?cc:c,(y0+y1)/2,X?c:cc,m,false);};
  const col=(s,e,y0,y1)=>{put(s,e,y0,Math.min(y1,D),lo);put(s,e,Math.max(y0,D),y1,up);if(!o.plain){if(y0<D&&y1>=D)put(s,e,D-.03,D+.03,lam(TRIM),t+.03);if(y0<.05)put(s,e,0,.1,lam(SKIRT),t+.024);}};
  let p=a1,run=a1;const hs=(o.holes||[]).slice().sort((a,b)=>a.s-b.s);
  const cl=(s,e)=>{if(e-s>.02&&!o.noCol)push(X?{minX:s,maxX:e,minZ:c-t/2,maxZ:c+t/2}:{minX:c-t/2,maxX:c+t/2,minZ:s,maxZ:e});};
  for(const q of hs){col(p,q.s,y00,h);col(q.s,q.e,y00,q.y0);col(q.s,q.e,q.y1,h);p=q.e;
    if(q.door){cl(run,q.s);run=q.e;const f=lam(q.frame||0x6f5a44);for(const s of [q.s+.03,q.e-.03])put(s-.04,s+.04,0,q.y1,f,t+.06);put(q.s,q.e,q.y1-.06,q.y1+.03,f,t+.06);}
    if(q.win){const n=q.win,w=(q.e-q.s)/n,H=q.y1-q.y0;for(let i=0;i<n;i++){const u=q.s+w*(i+.5);K.window(scene,X?u:c,q.y0+H/2,X?c:u,w,H,X?'z':'x');}put(q.s-.05,q.e+.05,q.y0-.04,q.y0+.012,lam(0xd9d3c4),t+.12);}
  }
  col(p,a2,y00,h);cl(run,a2);
}
function floor(x1,x2,z1,z2,mat,y=0){const m=new T.Mesh(new T.PlaneGeometry(x2-x1,z2-z1),typeof mat==='number'?lam(mat):mat);m.rotation.x=-Math.PI/2;m.position.set((x1+x2)/2,y,(z1+z2)/2);m.userData.cast=false;scene.add(m);return m;}
let ceilTex=null;
function ceil(x1,x2,z1,z2,c=0xffffff,y=3.2){
  if(!ceilTex)ceilTex=mkT(256,256,(g,w,h)=>{g.fillStyle='#efeee8';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle='rgba(90,88,80,'+K.rnd(.05,.3)+')';g.fillRect(K.rnd(8,w-8),K.rnd(8,h-8),1.6,1.6);}g.strokeStyle='#c9c7be';g.lineWidth=6;g.strokeRect(0,0,w,h);});
  const t=ceilTex.clone();t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set((x2-x1)/.6,(z2-z1)/.6);t.needsUpdate=true;
  const m=new T.Mesh(new T.PlaneGeometry(x2-x1,z2-z1),new K.Mat({map:t,color:c,roughness:.95,emissive:c,emissiveMap:t,emissiveIntensity:.3}));m.rotation.x=Math.PI/2;m.position.set((x1+x2)/2,y,(z1+z2)/2);scene.add(m);
  const r=box(x2-x1+.7,.12,z2-z1+.7,(x1+x2)/2,y+.07,(z1+z2)/2,once('roof',()=>{const m=new Mat({color:0x9a968c});m.shadowSide=T.DoubleSide;return m;}),false);r.userData.roof=1;
}
function cyl(r0,r1,h,x,y,z,mat,seg=16){const m=new T.Mesh(new T.CylinderGeometry(r0,r1,h,seg),typeof mat==='number'?lam(mat):mat);m.position.set(x,y,z);scene.add(m);return m;}
return {box,wall,floor,ceil,cyl,pl,tl};};
K.tick=(dt,t,cam)=>{wind.value=t;K.tickPeople&&K.tickPeople(dt,t,cam);};
})();
