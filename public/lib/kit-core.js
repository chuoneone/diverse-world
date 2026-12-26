/* 認識多元的世界：共用 3D 引擎（1/3 畫面）
   線性 HDR 流程：MSAA 場景 → 環境遮蔽＋體積光 → 地板反射 → 多層泛光 → 合成（色調、感官特效）。
   四個頁面共用；改這裡會同時影響首頁與三關。 */
(function(){
'use strict';
const T=THREE;T.ColorManagement.legacyMode=false;
const K=window.Kit={};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
K.clamp=clamp;K.lerp=lerp;
K.rnd=(a,b)=>a+Math.random()*(b-a);K.pick=a=>a[Math.random()*a.length|0];
// 固定亂數：每次進來的校園長得一樣
K.seeded=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};

// ---- 材質與貼圖：Lambert／Phong 一律升級成 PBR，畫布貼圖一律 sRGB ----
const Std=T.MeshStandardMaterial,mats=K.mats=new Set();
const STRIP=['shininess','specular','reflectivity','refractionRatio','combine','specularMap'];
class Up extends Std{constructor(p){const q=Object.assign({roughness:.82},p||{});STRIP.forEach(k=>delete q[k]);super(q);mats.add(this);}}
T.MeshLambertMaterial=Up;T.MeshPhongMaterial=Up;T.MeshStandardMaterial=Up;K.Mat=Up;
const CT=T.CanvasTexture;
T.CanvasTexture=class extends CT{constructor(...a){super(...a);this.encoding=T.sRGBEncoding;this.anisotropy=8;}};

// ---- 畫質分級 ----
const coarse=matchMedia('(pointer:coarse)').matches;
const TIERS=[
 {name:'low',pr:.8,msaa:0,ao:false,ssr:false,vol:false,shadow:1024},
 {name:'mid',pr:1,msaa:4,ao:true,ssr:false,vol:false,shadow:1024},
 {name:'high',pr:1.3,msaa:4,ao:true,ssr:true,vol:true,shadow:2048}];
const asked=new URLSearchParams(location.search).get('q');
K.tier=asked?Math.max(0,TIERS.findIndex(t=>t.name===asked)):coarse?1:2;
K.autoTier=!asked;

// ---- 天空：漸層、太陽、流雲、遠山 ----
K.sky=function(scene,o={}){
 const C=Object.assign({top:'#2f6fb8',mid:'#8fc0e4',low:'#f2e3c8',sun:[.45,.62,.5],sunC:'#fff0cf',cloud:.55,hill:'#6f8fa3',hill2:'#4f7a66'},o);
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new T.Color(C.top)},b:{value:new T.Color(C.mid)},c:{value:new T.Color(C.low)},sd:{value:new T.Vector3(...C.sun).normalize()},sc:{value:new T.Color(C.sunC)},h1:{value:new T.Color(C.hill)},h2:{value:new T.Color(C.hill2)},cl:{value:C.cloud},t:{value:0}},
 vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
 fragmentShader:`varying vec3 d;uniform vec3 a,b,c,sd,sc,h1,h2;uniform float cl,t;
 float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 float fb(vec2 p){float s=0.,k=.5;for(int i=0;i<5;i++){s+=k*n(p);p=p*2.03+7.;k*=.5;}return s;}
 void main(){vec3 v=normalize(d);float y=max(v.y,0.);
  vec3 col=mix(c,b,smoothstep(0.,.22,y));col=mix(col,a,smoothstep(.15,.85,y));
  float s=max(dot(v,sd),0.);
  vec2 q=v.xz/(y+.16)*1.1+t*.004;float f=fb(q*1.4),g=fb(q*1.4+sd.xz*.22);
  float m=smoothstep(.62-cl*.3,.86-cl*.16,f)*smoothstep(.02,.16,y);
  vec3 cc=mix(vec3(.62,.68,.78),vec3(1.25,1.2,1.1),clamp(.55+(f-g)*4.,0.,1.));
  col=mix(col,cc,m*.92);
  col+=sc*(pow(s,900.)*18.+pow(s,60.)*.35+pow(s,6.)*.12)*(1.-m*.8);
  float az=atan(v.z,v.x);
  float r1=.075+.075*fb(vec2(az*2.6+3.,1.))+.02*n(vec2(az*22.,2.)),r2=.03+.055*fb(vec2(az*3.7+9.,4.))+.008*n(vec2(az*60.,5.));
  col=mix(col,mix(h1,c,.45-.3*smoothstep(0.,r1,v.y)),smoothstep(.004,-.004,v.y-r1));
  col=mix(col,mix(h2,c,.28),smoothstep(.003,-.003,v.y-r2));
  gl_FragColor=vec4(col,1.);}`});
 const s=new T.Mesh(new T.SphereGeometry(1,48,32),m);s.frustumCulled=false;s.renderOrder=-10;s.raycast=()=>{};s.userData.sky=1;scene.add(s);scene.background=null;K._sky=s;
 return s;
};
// 用天空生成環境光（反射與間接光）
K.env=function(renderer,scene,o={}){
 const s=new T.Scene(),C=Object.assign({sky:'#a9c8e6',hor:'#fff1dc',gnd:'#8a7a64',k:1,panel:3},o);
 const g=new T.SphereGeometry(20,24,16),p=g.attributes.position,c=new Float32Array(p.count*3),A=new T.Color(C.sky),B=new T.Color(C.hor),D=new T.Color(C.gnd),x=new T.Color();
 for(let i=0;i<p.count;i++){const y=p.getY(i)/20;x.copy(B).lerp(y>0?A:D,Math.min(1,Math.abs(y)*2.2)).multiplyScalar(C.k);c.set([x.r,x.g,x.b],i*3);}
 g.setAttribute('color',new T.BufferAttribute(c,3));s.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
 for(let i=-1;i<2;i++){const m=new T.Mesh(new T.PlaneGeometry(2,7),new T.MeshBasicMaterial({color:new T.Color(C.panel,C.panel,C.panel*.95),side:T.DoubleSide}));m.position.set(i*6,8,0);m.rotation.x=Math.PI/2;s.add(m);}
 const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(s,.03).texture;pm.dispose();
};
let envK=1;
K.setAmbient=k=>{if(Math.abs(k-envK)<.004)return;envK=k;for(const m of mats)m.envMapIntensity=k*(m.userData.env??1);};

// ---- 後製管線 ----
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const REC=`uniform sampler2D tDepth;uniform mat4 uPI,uP,uV,uVI;uniform vec2 uRes;uniform vec3 uCam;varying vec2 vUv;
 vec3 vp(vec2 uv){float d=texture2D(tDepth,uv).x;vec4 p=uPI*vec4(vec3(uv,d)*2.-1.,1.);return p.xyz/p.w;}
 float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
K.pipeline=function(renderer,scene,o={}){
 const O=Object.assign({bloom:.09,expo:1,sat:1.06,con:1.05,vig:.3,ao:1.1,vol:.35,volC:'#ffe2b0',tint:[1.02,1,.975],floor:null,indoor:null,indoorY:3.2,range:18},o);
 const sun=O.sun;let tier=TIERS[K.tier],W=0,H=0;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputEncoding=T.LinearEncoding;renderer.toneMapping=T.NoToneMapping;renderer.autoClear=true;
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),sc=new T.Scene(),quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;sc.add(quad);
 const mk=(u,f)=>new T.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:f,depthTest:false,depthWrite:false});
 const rec=()=>({tDepth:{value:null},uPI:{value:new T.Matrix4()},uP:{value:new T.Matrix4()},uV:{value:new T.Matrix4()},uVI:{value:new T.Matrix4()},uRes:{value:new T.Vector2()},uCam:{value:new T.Vector3()}});
 const boxU=b=>new T.Vector4(...(b||[1e6,1e6,1e6+1,1e6+1]));
 const aoM=mk({...rec(),uAO:{value:1},uVol:{value:0},tSM:{value:null},uSM:{value:new T.Matrix4()},uIn:{value:boxU(O.indoor)},uInY:{value:O.indoorY}},REC+`
  uniform float uAO,uVol,uInY;uniform sampler2D tSM;uniform mat4 uSM;uniform vec4 uIn;
  float up(vec4 v){return dot(v,vec4(255./256./16777216.,255./256./65536.,255./256./256.,255./256.));}
  void main(){float d=texture2D(tDepth,vUv).x;vec3 p=vp(vUv);float ao=1.,vol=0.;float nz=ign(floor(gl_FragCoord.xy));
   if(d<.99999){
    vec2 e=1./uRes;vec3 r=vp(vUv+vec2(e.x,0.))-p,l=p-vp(vUv-vec2(e.x,0.)),u=vp(vUv+vec2(0.,e.y))-p,b=p-vp(vUv-vec2(0.,e.y));
    vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(b.z)?u:b));
    float R=.5,sr=R*uP[1][1]*.5/-p.z,s=0.;sr=min(sr,.22);float an=nz*6.2832;
    for(int i=0;i<12;i++){float k=(float(i)+.5)/12.,a=an+float(i)*2.39996;vec2 of=vec2(cos(a)*uP[0][0]/uP[1][1],sin(a))*sr*k;
     vec3 v=vp(vUv+of)-p;float vv=dot(v,v),vn=dot(v,n);float f=max(R*R-vv,0.)/(R*R);s+=f*max((vn-.012-.002*-p.z)/(sqrt(vv)+.02),0.);}
    ao=clamp(1.-uAO*s/12.*2.6,0.,1.);ao=mix(ao,1.,smoothstep(18.,40.,-p.z));
   }
   if(uVol>.001){vec3 w=(uVI*vec4(p,1.)).xyz,rd=w-uCam;float L=min(length(rd),16.);rd=normalize(rd);
    for(int i=0;i<18;i++){vec3 q=uCam+rd*L*(float(i)+nz)/18.;
     if(q.x<uIn.x||q.x>uIn.z||q.z<uIn.y||q.z>uIn.w||q.y>uInY)continue;
     vec4 c=uSM*vec4(q,1.);vec3 s=c.xyz/c.w;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)continue;
     vol+=step(s.z-.002,up(texture2D(tSM,s.xy)));}
    vol*=L/18.*uVol*.12;}
   gl_FragColor=vec4(ao,vol,0.,1.);}`);
 const blM=mk({...rec(),t:{value:null},d:{value:new T.Vector2()}},REC+`uniform sampler2D t;uniform vec2 d;
  void main(){float z=vp(vUv).z;vec4 s=vec4(0.);float w=0.;for(int i=-3;i<=3;i++){vec2 u=vUv+d*float(i);float k=exp(-float(i*i)*.12)*max(0.001,1.-abs(vp(u).z-z)*4./(1.+.1*-z));s+=texture2D(t,u)*k;w+=k;}gl_FragColor=s/w;}`);
 const srM=mk({...rec(),t:{value:null},uFl:{value:boxU(O.floor)}},REC+`uniform sampler2D t;uniform vec4 uFl;
  void main(){gl_FragColor=vec4(0.);float d=texture2D(tDepth,vUv).x;if(d>.99999)return;
   vec3 p=vp(vUv),w=(uVI*vec4(p,1.)).xyz;if(abs(w.y)>.006+.0008*-p.z||w.x<uFl.x||w.x>uFl.z||w.z<uFl.y||w.z>uFl.w)return;
   vec3 rd=normalize(w-uCam);float fr=.035+.6*pow(1.-max(-rd.y,0.),4.);rd.y=-rd.y;
   float s=.1+.12*ign(floor(gl_FragCoord.xy)),ds=.12;vec4 c;vec2 u;float hit=0.;
   for(int i=0;i<34;i++){vec3 q=w+rd*s;c=uP*uV*vec4(q,1.);u=c.xy/c.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||c.w<0.)break;
    float sz=vp(u).z,qz=-c.w,df=sz-qz;if(df>.0&&df<ds*2.2+.12){hit=1.;break;}s+=ds;ds*=1.13;}
   if(hit<.5)return;vec2 e=smoothstep(vec2(0.),vec2(.12),u)*smoothstep(vec2(0.),vec2(.12),1.-u);
   gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(4.)),1.)*fr*e.x*e.y;}`);
 const dnM=mk({t:{value:null},e:{value:new T.Vector2()}},'uniform sampler2D t;uniform vec2 e;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*4.;c+=texture2D(t,vUv+e).rgb+texture2D(t,vUv-e).rgb+texture2D(t,vUv+vec2(e.x,-e.y)).rgb+texture2D(t,vUv-vec2(e.x,-e.y)).rgb;gl_FragColor=vec4(min(c/8.,vec3(24.)),1.);}');
 const upM=mk({t:{value:null},b:{value:null},e:{value:new T.Vector2()}},'uniform sampler2D t,b;uniform vec2 e;varying vec2 vUv;void main(){vec3 c=vec3(0.);c+=texture2D(t,vUv+vec2(-e.x*2.,0.)).rgb+texture2D(t,vUv+vec2(e.x*2.,0.)).rgb+texture2D(t,vUv+vec2(0.,e.y*2.)).rgb+texture2D(t,vUv-vec2(0.,e.y*2.)).rgb;c+=2.*(texture2D(t,vUv+e).rgb+texture2D(t,vUv-e).rgb+texture2D(t,vUv+vec2(e.x,-e.y)).rgb+texture2D(t,vUv-vec2(e.x,-e.y)).rgb);gl_FragColor=vec4(mix(texture2D(b,vUv).rgb,c/12.,.55),1.);}');
 const NW=6;
 const cu={...rec(),t:{value:null},tA:{value:null},tR:{value:null},tB:{value:null},tD1:{value:null},tD2:{value:null},hasA:{value:0},hasR:{value:0},bk:{value:O.bloom},expo:{value:O.expo},sat:{value:O.sat},con:{value:O.con},vig:{value:O.vig},tint:{value:new T.Vector3(...O.tint)},volC:{value:new T.Color(O.volC)},time:{value:0},
  uL:{value:0},uFlash:{value:0},uShut:{value:0},uHP:{value:0},uPulse:{value:0},uFP:{value:new T.Vector4(0,0,0,1)},uFK:{value:0},uW:{value:Array.from({length:NW},()=>new T.Vector4())},uWA:{value:new Float32Array(NW)},uWC:{value:Array.from({length:NW},()=>new T.Color())}};
 const cpM=mk(cu,REC+`uniform sampler2D t,tA,tR,tB,tD1,tD2;uniform float hasA,hasR,bk,expo,sat,con,vig,time,uL,uFlash,uShut,uHP,uPulse,uFK;uniform vec3 tint,volC;uniform vec4 uFP,uW[${NW}];uniform float uWA[${NW}];uniform vec3 uWC[${NW}];
  vec3 neutral(vec3 c){float s=.76,x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float d=1.-s,q=1.-d*d/(p+d-s);c*=q/p;float g=1.-1./(.15*(p-q)+1.);return mix(c,vec3(q),g);}
  vec3 S(vec2 u){vec3 c=texture2D(t,u).rgb;if(hasR>.5){vec4 r=texture2D(tR,u);c=c*(1.-r.a)+r.rgb;}if(hasA>.5){vec4 a=texture2D(tA,u);c=c*mix(vec3(.10,.08,.09),vec3(1.),a.r)+volC*a.g;}return c;}
  void main(){vec2 uv=vUv;vec2 c0=uv-.5;float d=length(c0*vec2(1.,.8));float L=uL;
   vec3 wp=(uVI*vec4(vp(vUv),1.)).xyz;vec3 wg=vec3(0.);float wsum=0.;
   for(int i=0;i<${NW};i++){if(uWA[i]<.003)continue;float x=distance(wp,uW[i].xyz)-uW[i].w;float sh=exp(-x*x*9.)+.45*exp(-(x+.7)*(x+.7)*14.)+.2*exp(-(x+1.35)*(x+1.35)*18.);sh*=uWA[i];wg+=uWC[i]*sh;wsum+=sh;}
   uv+=normalize(c0+1e-5)*wsum*.016;
   uv+=vec2(sin(uv.y*22.+time*3.1),cos(uv.x*19.+time*2.7))*.003*L*L*L;
   vec2 c=uv-.5;float ca=(.0012+.016*L*L+.012*wsum)*(.25+d);
   vec3 col=vec3(S(uv+c*ca).r,S(uv).g,S(uv-c*ca).b);
   float per=clamp(d*1.7-.15,0.,1.)*L*L;float fd=0.;
   if(uFK>.003){float x=distance(wp,uFP.xyz);fd=smoothstep(uFP.w,uFP.w*2.6,x)*uFK;}
   float b=clamp(max(per,fd)+uHP*.18*smoothstep(.2,.7,d)+uShut*.8,0.,1.);
   if(b>.01){vec3 b1=texture2D(tD1,uv).rgb,b2=texture2D(tD2,uv).rgb;col=mix(col,mix(b1,b2,clamp(b*2.-1.,0.,1.)),min(b*2.,1.));}
   vec3 bl=texture2D(tB,uv).rgb;col=mix(col,bl,bk+.14*L*L);
   col+=wg*(.10+.55*dot(col,vec3(.33)));
   float lum=dot(col,vec3(.2126,.7152,.0722));col+=col*smoothstep(.45,1.2,lum)*L*L*1.1;
   col*=expo*tint;col=neutral(col);
   lum=dot(col,vec3(.2126,.7152,.0722));
   col=mix(vec3(lum),col,sat*(1.-.3*L*L)*(1.-uShut*.85)*(1.-uHP*.22)*(1.-fd*.72));
   col*=1.-fd*.34;
   col=pow(max(col,0.),vec3(1./2.2));col=(col-.5)*con+.5;
   col*=1.-(vig+L*.75)*smoothstep(.32-.1*L,.95,d);
   col*=1.-uShut*.5*smoothstep(.0,.6,d)-uShut*.2;
   col=mix(col,col*vec3(1.,.66,.62),uPulse*.7*smoothstep(.2,.75,d));
   col=mix(col,vec3(1.),uFlash);
   col+=(fract(sin(dot(vUv*uRes+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*(.012+.07*L*L);
   gl_FragColor=vec4(clamp(col,0.,1.),1.);}`);
 let A,a1,a2,r1,r2,dn=[],up=[];const all=()=>[A,a1,a2,r1,r2,...dn,...up].filter(Boolean);
 const HF={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false};
 function size(){
  const w=Math.max(2,innerWidth),h=Math.max(2,innerHeight);tier=TIERS[K.tier];
  renderer.setPixelRatio(tier.pr<=1?tier.pr*Math.min(devicePixelRatio||1,1.1):Math.min(devicePixelRatio||1,tier.pr));renderer.setSize(w,h,false);
  const v=renderer.getDrawingBufferSize(new T.Vector2());W=v.x|0;H=v.y|0;all().forEach(t=>t.dispose());dn=[];up=[];
  const dt=new T.DepthTexture(W,H,T.UnsignedIntType);
  A=new T.WebGLRenderTarget(W,H,{...HF,depthBuffer:true,depthTexture:dt,samples:tier.msaa});
  const hw=W>>1,hh=H>>1;a1=a2=r1=r2=null;
  if(tier.ao){a1=new T.WebGLRenderTarget(hw,hh,HF);a2=new T.WebGLRenderTarget(hw,hh,HF);}
  if(tier.ssr&&O.floor){r1=new T.WebGLRenderTarget(hw,hh,HF);r2=new T.WebGLRenderTarget(hw,hh,HF);}
  let x=W,y=H;for(let i=0;i<6;i++){x=Math.max(2,x>>1);y=Math.max(2,y>>1);dn.push(new T.WebGLRenderTarget(x,y,HF));if(i<5)up.push(new T.WebGLRenderTarget(x,y,HF));}
  if(sun&&sun.shadow.mapSize.x!==tier.shadow){sun.shadow.mapSize.set(tier.shadow,tier.shadow);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
 }
 // 太陽陰影跟著鏡頭
 let off=null;const tp=new T.Vector3(),fw=new T.Vector3();
 if(sun){sun.castShadow=true;sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;sun.shadow.radius=2.5;const c=sun.shadow.camera,R=O.range;c.left=c.bottom=-R;c.right=c.top=R;c.near=.5;c.far=R*7;c.updateProjectionMatrix();if(!sun.target.parent)scene.add(sun.target);}
 function follow(cm){
  if(!sun||O.follow===false)return;if(!off)off=sun.position.clone().sub(sun.target.position).normalize();
  cm.getWorldPosition(tp);cm.getWorldDirection(fw);fw.y=0;fw.normalize();tp.addScaledVector(fw,O.range*.55);tp.y=0;
  const s=O.range*2/tier.shadow*4;tp.x=Math.round(tp.x/s)*s;tp.z=Math.round(tp.z/s)*s;
  sun.target.position.copy(tp);sun.position.copy(tp).addScaledVector(off,O.range*3);sun.target.updateMatrixWorld();
 }
 function pass(m,to){quad.material=m;renderer.setRenderTarget(to||null);renderer.render(sc,cam);}
 const sense={load:0,flash:0,shut:0,hp:0,pulse:0,focusK:0,focusP:cu.uFP.value};
 const waves=[];let wn=0;
 const zone={amb:1,expo:1};
 function scan(){scene.traverse(q=>{if(!q.isMesh||q.userData.__s)return;q.userData.__s=1;const m=Array.isArray(q.material)?q.material[0]:q.material;if(!m||m.isMeshBasicMaterial||m.isShaderMaterial||q.userData.noShadow)return;q.receiveShadow=true;if(!(m.transparent&&m.opacity<.9))q.castShadow=q.userData.cast!==false;});}
 let fr=0,acc=0,cnt=0,slow=0,lastT=performance.now(),tried=0;
 const pipe={sense,O,uniforms:cu,resize:size,
  // 聲音化成看得見的波：沿著牆面、地板、人物掃過去
  wave(p,{amp=1,speed=9,max=26,color='#ffb27a',delay=0}={}){waves.push({p:new T.Vector3(p.x,p.y,p.z),amp,speed,max,color:new T.Color(color),t:-delay});if(waves.length>NW)waves.shift();},
  setZone(amb,expo=1){zone.amb=amb;zone.expo=expo;},
  render(camera,dt){
   const now=performance.now(),real=now-lastT;lastT=now;
   if(fr++%40===0)scan();
   if(K._sky)K._sky.material.uniforms.t.value=now/1000;
   if(K.tick)K.tick(dt,now/1000,camera);
   K.setAmbient(lerp(envK,zone.amb,Math.min(1,dt*2.5)));cu.expo.value=lerp(cu.expo.value,O.expo*zone.expo,Math.min(1,dt*2.5));
   camera.updateMatrixWorld();
   // 中低畫質隔格更新陰影
   renderer.shadowMap.autoUpdate=K.tier===2;if(K.tier<2&&fr%(3-K.tier)===0){follow(camera);renderer.shadowMap.needsUpdate=true;}else if(K.tier===2)follow(camera);
   renderer.setRenderTarget(A);renderer.render(scene,camera);
   for(const m of [aoM,blM,srM,cpM]){const u=m.uniforms;u.tDepth.value=A.depthTexture;u.uPI.value.copy(camera.projectionMatrixInverse);u.uP.value.copy(camera.projectionMatrix);u.uV.value.copy(camera.matrixWorldInverse);u.uVI.value.copy(camera.matrixWorld);u.uRes.value.set(m===cpM?W:W>>1,m===cpM?H:H>>1);camera.getWorldPosition(u.uCam.value);}
   if(a1){const u=aoM.uniforms;u.uAO.value=O.ao;const sm=sun&&sun.shadow.map;u.uVol.value=tier.vol&&sm&&O.indoor?O.vol:0;if(sm){u.tSM.value=sm.texture;u.uSM.value.copy(sun.shadow.matrix);}
    pass(aoM,a1);blM.uniforms.t.value=a1.texture;blM.uniforms.d.value.set(2/W,0);pass(blM,a2);blM.uniforms.t.value=a2.texture;blM.uniforms.d.value.set(0,2/H);pass(blM,a1);}
   if(r1){srM.uniforms.t.value=A.texture;pass(srM,r1);blM.uniforms.t.value=r1.texture;blM.uniforms.d.value.set(2/W,0);pass(blM,r2);blM.uniforms.t.value=r2.texture;blM.uniforms.d.value.set(0,3/H);pass(blM,r1);}
   let src=A;for(const t of dn){dnM.uniforms.t.value=src.texture;dnM.uniforms.e.value.set(1/src.width,1/src.height);pass(dnM,t);src=t;}
   for(let i=4;i>=0;i--){upM.uniforms.t.value=src.texture;upM.uniforms.b.value=dn[i].texture;upM.uniforms.e.value.set(.5/src.width,.5/src.height);pass(upM,up[i]);src=up[i];}
   cu.t.value=A.texture;cu.tB.value=up[0].texture;cu.tD1.value=up[1].texture;cu.tD2.value=up[3].texture;cu.hasA.value=a1?1:0;cu.hasR.value=r1?1:0;if(a1)cu.tA.value=a1.texture;if(r1)cu.tR.value=r1.texture;
   cu.time.value=now/1000%1000;cu.uL.value=clamp(sense.load,0,1);cu.uFlash.value=clamp(sense.flash,0,.92);cu.uShut.value=sense.shut;cu.uHP.value=sense.hp;cu.uPulse.value=sense.pulse;cu.uFK.value=sense.focusK;
   for(let i=waves.length-1;i>=0;i--){const w=waves[i];w.t+=dt;if(w.t*w.speed>w.max)waves.splice(i,1);}
   for(let i=0;i<NW;i++){const w=waves[i];if(w&&w.t>0){const R=w.t*w.speed;cu.uW.value[i].set(w.p.x,w.p.y,w.p.z,R);cu.uWA.value[i]=w.amp*Math.pow(1-R/w.max,1.4);cu.uWC.value[i].copy(w.color);}else cu.uWA.value[i]=0;}
   pass(cpM,null);
   // 自動降畫質：連續偏慢才降；降了也沒變快（例如瀏覽器或省電模式鎖 30fps）就還原，不再動
   if(K.autoTier&&!document.hidden&&fr>90&&real<250){acc+=real;if(++cnt===75){const a=acc/cnt;pipe.ms=a;acc=cnt=0;
    if(tried){if(a>tried*.88&&a<45){K.tier++;K.autoTier=false;size();}tried=0;}
    else if(a>27){if(++slow>=2&&K.tier>0){K.tier--;slow=0;tried=a;size();}}else slow=0;}}
  }};
 size();addEventListener('resize',size);K.pipe=pipe;return pipe;
};
})();
