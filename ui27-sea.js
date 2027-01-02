/* Escena 3D: un mes de columnas de cristal sobre el mar. El nivel del agua es el Budget diario. Necesita THREE (three.min.js). */
(function(root){
'use strict';
const H_MAX=8.6,GAP=1,BW=.34;
const hex=c=>new THREE.Color(c);
function prism(w,d,r){const s=new THREE.Shape(),x=-w,y=-d;s.moveTo(x+r,y);s.lineTo(w-r,y);s.quadraticCurveTo(w,y,w,y+r);s.lineTo(w,d-r);s.quadraticCurveTo(w,d,w-r,d);s.lineTo(x+r,d);s.quadraticCurveTo(x,d,x,d-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const g=new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false,curveSegments:5});g.rotateX(-Math.PI/2);return g}
function envMap(r,day){ // reflejos: cielo, sol y banda de horizonte
  const sc=new THREE.Scene(),add=(c,i,x,y,z,w,h,d)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:hex(c).multiplyScalar(i)}));m.position.set(x,y,z);sc.add(m)};
  sc.background=hex(day?'#bfe3ec':'#0a2c38');
  add(day?'#ffffff':'#ffd58a',day?5:9,6,7,-12,6,6,1);add(day?'#ffffff':'#8fe7ff',day?4:3.2,-12,5,4,1,9,10);add(day?'#fff3d6':'#ff9d6b',day?3:3,12,2,6,1,7,9);add(day?'#ffffff':'#bfefff',2.4,0,14,6,18,1,8);
  const p=new THREE.PMREMGenerator(r),t=p.fromScene(sc,.03).texture;p.dispose();return t}
const WV=`varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
const WF=`precision highp float;varying vec3 w;uniform float t,a,sx;uniform vec3 deep,shal,sun,cam;
float h(vec2 p){return sin(p.x*1.1+t*.9)*.5+sin(p.y*1.7-t*.7+p.x*.35)*.5+sin((p.x+p.y)*2.3+t*1.3)*.28+sin((p.x*.7-p.y)*3.9-t*1.7)*.16+sin(p.x*6.1+p.y*4.3+t*2.1)*.07;}
void main(){vec2 p=w.xz*.55;float e=.05;float d=length(cam-w);float k=clamp(1.-d/120.,.12,1.);
vec3 n=normalize(vec3(-(h(p+vec2(e,0.))-h(p))/e*.085*k,1.,-(h(p+vec2(0.,e))-h(p))/e*.085*k));vec3 v=normalize(cam-w);
float f=pow(1.-max(dot(n,v),0.),3.2);vec3 l=normalize(vec3(sx,7.,-100.)-vec3(w.x,0.,w.z*.2));float s=pow(max(dot(reflect(-l,n),v),0.),160.)*.85+pow(max(dot(reflect(-l,n),v),0.),26.)*.11;
vec3 c=mix(deep,shal,clamp(f*1.25+h(p)*.035+.06,0.,1.))+sun*s;
float far=1.-smoothstep(46.,112.,-w.z);float al=mix(a,.96,clamp(f*1.1+smoothstep(2.,26.,-w.z)*.5,0.,1.));gl_FragColor=vec4(c,clamp(al+s*.5,0.,1.)*far);}`;
function Sea(canvas,opt){
  const T=THREE,r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.NoToneMapping;
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(24,2,.1,220),grp=new T.Group();sc.add(grp);
  const key=new T.DirectionalLight('#ffe2b8',1.25);key.position.set(9,14,-10);const fill=new T.DirectionalLight('#e6f8ff',.95);fill.position.set(-8,10,16);sc.add(key,fill,new T.AmbientLight('#ffffff',.3));
  const U={t:{value:0},a:{value:.5},sx:{value:13},deep:{value:hex('#053a47')},shal:{value:hex('#2f93a0')},sun:{value:hex('#ffd79a')},cam:{value:new T.Vector3()}};
  const water=new T.Mesh(new T.PlaneGeometry(260,170),new T.ShaderMaterial({uniforms:U,vertexShader:WV,fragmentShader:WF,transparent:true,depthWrite:false}));water.rotation.x=-Math.PI/2;water.position.z=-34;sc.add(water);water.renderOrder=5;
  const sun=new T.Mesh(new T.PlaneGeometry(46,46),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:hex('#ffcf7a')},c2:{value:hex('#ff8f4f')},k:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform vec3 c,c2;uniform float k;void main(){float d=length(u);float di=smoothstep(.205,.195,d);float h=pow(max(0.,1.-d),2.6)*.62;vec3 q=mix(c2,c,smoothstep(-.2,.16,u.y));gl_FragColor=vec4(mix(c2,q*1.15,di),max(di,h)*k);}'}));sun.position.set(13,4.6,-112);sun.renderOrder=-5;sc.add(sun);
  const geo=prism(BW,BW*.92,.09);
  const S={day:false,data:null,cols:[],inst:[],ghost:null,plate:null,lv:0,lvT:0,lvV:0,rx:0,ry:0,rxT:0,ryT:0,hot:-1,pin:-1,anim:0,vis:true,raf:0,last:0,frac:1,off:0,n:31,red:opt.reduced};
  const M4=new T.Matrix4(),Q=new T.Quaternion(),V=new T.Vector3(),P=new T.Vector3(),C=new T.Color();
  const mat=(c,gh)=>new T.MeshPhysicalMaterial({color:hex(c),roughness:gh?.1:.26,metalness:0,clearcoat:1,clearcoatRoughness:.12,transparent:!!gh,opacity:gh?.36:1,depthWrite:!gh,emissive:hex(c),emissiveIntensity:gh?.5:.3,envMapIntensity:.4});
  function theme(day){S.day=day;if(S.env)S.env.dispose();S.env=envMap(r,day);sc.environment=S.env;U.deep.value.set(day?'#0d7f97':'#04303d');U.shal.value.set(day?'#a7e2e6':'#2b8996');U.sun.value.set(day?'#fff6dc':'#ffcf86');U.a.value=day?.34:.4;key.intensity=day?1.5:1.25;S.inst.forEach(m=>{m.glow.material.opacity=day?.5:.42});sun.material.uniforms.c.value.set(day?'#fff3c4':'#ffd27d');sun.material.uniforms.c2.value.set(day?'#ffd774':'#ff8a4a');wake()}
  function clear(){S.inst.forEach(m=>{grp.remove(m,m.glow);m.glow.material.dispose();m.material.dispose();m.dispose()});S.inst=[];[S.ghost,S.plate].forEach(m=>{if(m){grp.remove(m);m.material.dispose();m.dispose()}});S.ghost=S.plate=null}
  /* data: {n, stacks:[{c,v[]}], ghost:[], level, plates:[]|null, max, dim:fn} */
  function set(d){
    const old=S.cols,same=S.data&&S.data.key===d.key;S.data=d;S.n=d.n;S.z=d.z||1;
    const mx=Math.max(1,d.max),k=H_MAX*(S.portrait?1.85:1)*(d.z||1)/mx;S.lvT=(d.level||0)*k;if(d.level==null)S.lvT=.12;
    if(!same||S.inst.length!==d.stacks.length){clear();d.stacks.forEach(s=>{const m=new T.InstancedMesh(geo,mat(s.c),d.n);m.frustumCulled=false;grp.add(m);const gl=new T.InstancedMesh(geo,new T.MeshBasicMaterial({color:hex(s.c),transparent:true,opacity:S.day?.5:.42,depthWrite:false}),d.n);gl.frustumCulled=false;gl.renderOrder=6;gl.instanceMatrix=m.instanceMatrix;m.glow=gl;grp.add(gl);S.inst.push(m)});
      S.ghost=new T.InstancedMesh(geo,mat(d.ghostC||'#ffe3a0',true),d.n);S.ghost.frustumCulled=false;S.ghost.renderOrder=6;grp.add(S.ghost);
      S.plate=new T.InstancedMesh(new T.BoxGeometry(.9,.07,.85),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.92}),d.n);S.plate.frustumCulled=false;S.plate.renderOrder=7;grp.add(S.plate)}
    else d.stacks.forEach((s,i)=>{S.inst[i].material.color.set(s.c);S.inst[i].glow.material.color.set(s.c);S.inst[i].material.emissive.set(s.c)});
    S.cols=Array.from({length:d.n},(_,i)=>{const o=same&&old[i]||{h:d.stacks.map(()=>0),v:d.stacks.map(()=>0),g:0,gv:0,p:0,l:0,dl:1};
      o.t=d.stacks.map(s=>Math.max(0,s.v[i]||0)*k);o.gt=Math.max(0,(d.ghost&&d.ghost[i])||0)*k;o.pt=d.plates&&d.plates[i]>0?d.plates[i]*k:0;o.w=S.red?0:(same?.012:.022)*i;return o});
    S.t0=performance.now();S.anim=1;if(S.red)S.cols.forEach(o=>{o.h=o.t.slice();o.g=o.gt;o.p=o.pt});if(S.red)S.lv=S.lvT;fit();wake()}
  function fit(){const w=canvas.clientWidth||800,h=canvas.clientHeight||500,dpr=Math.min(root.devicePixelRatio||1,w>1500?1.5:1.75);r.setPixelRatio(dpr);r.setSize(w,h,false);cam.aspect=w/h;
    const need=(S.n*GAP*(S.n<=12?2.3:1)+2.4)/Math.max(.3,S.frac),t=Math.tan(cam.fov*Math.PI/360),dw=need/2/(t*cam.aspect),dh=(H_MAX+4.2)*(S.z||1)/2/t;S.dist=Math.max(dw,dh);S.w=w;S.h=h;cam.setViewOffset(w,h,-S.off*w/2,-(S.dy||0)*h,w,h);cam.updateProjectionMatrix();wake()}
  function place(){const a=S.ry*.5,e=.17+S.rx*.22,ty=(S.portrait?6:3.15)*(S.z||1);cam.position.set(Math.sin(a)*S.dist*Math.cos(e),ty+Math.sin(e)*S.dist,Math.cos(a)*S.dist*Math.cos(e));cam.lookAt(0,ty,0);cam.updateMatrixWorld();U.cam.value.copy(cam.position)}
  const X=i=>(i-(S.n-1)/2)*GAP*(S.n<=12?2.3:1),WX=()=>S.n<=12?2.4:1;
  function frame(now){
    S.raf=0;const dt=Math.min(.05,(now-(S.last||now))/1000);S.last=now;let mv=false;
    S.ry+=(S.ryT-S.ry)*Math.min(1,dt*6);S.rx+=(S.rxT-S.rx)*Math.min(1,dt*6);if(Math.abs(S.ryT-S.ry)+Math.abs(S.rxT-S.rx)>.0006)mv=true;
    S.lvV+=((S.lvT-S.lv)*38-S.lvV*9)*dt;S.lv+=S.lvV*dt;if(Math.abs(S.lvT-S.lv)>.002)mv=true;water.position.y=S.lv;
    place();const el=(now-S.t0)/1000,ww=WX();
    for(let i=0;i<S.cols.length;i++){const o=S.cols[i],go=el>o.w;let y=0;const hot=i===S.hot||i===S.pin,dimT=S.data.dim&&S.data.dim(i)&&!hot?0:1,l=hot?.38:0;
      o.l+=(l-o.l)*Math.min(1,dt*10);o.dl+=(dimT-o.dl)*Math.min(1,dt*7);if(Math.abs(l-o.l)>.004||Math.abs(dimT-o.dl)>.004)mv=true;
      const sx=ww*(hot?1.16:1);
      for(let s=0;s<o.h.length;s++){if(go){o.v[s]+=((o.t[s]-o.h[s])*60-o.v[s]*11.5)*dt;o.h[s]+=o.v[s]*dt;if(Math.abs(o.t[s]-o.h[s])>.003||Math.abs(o.v[s])>.01)mv=true}else mv=true;
        const hh=Math.max(.0001,o.h[s]-(s?.03:0));V.set(sx,hh,hot?1.16:1);P.set(X(i),y+o.l+(s?.03:0),0);M4.compose(P,Q,hh<.01?V.set(0,0,0):V);S.inst[s].setMatrixAt(i,M4);y+=Math.max(0,o.h[s]);C.setScalar(hot?1.25:.28+.72*o.dl);S.inst[s].setColorAt(i,C);S.inst[s].glow.instanceColor=S.inst[s].instanceColor}
      if(go){o.gv+=((o.gt-o.g)*60-o.gv*11.5)*dt;o.g+=o.gv*dt;if(Math.abs(o.gt-o.g)>.003)mv=true;o.p+=(o.pt-o.p)*Math.min(1,dt*5)}
      {const gh=o.g-y;V.set(sx,Math.max(.0001,gh),1);if(gh<.02)V.set(0,0,0);P.set(X(i),o.l+y+(y>.02?.03:0),0)} /* la previsión se apoya sobre lo ya hecho */M4.compose(P,Q,V);S.ghost.setMatrixAt(i,M4);
      V.set(ww,1,1);if(o.p<.02)V.set(0,0,0);P.set(X(i),o.p,0);M4.compose(P,Q,V);S.plate.setMatrixAt(i,M4);o.top=Math.max(y,o.g)+o.l}
    S.inst.forEach(m=>{m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true});S.ghost.instanceMatrix.needsUpdate=true;S.plate.instanceMatrix.needsUpdate=true;
    U.t.value+=S.red?0:dt;r.render(sc,cam);if(opt.onFrame)opt.onFrame(api);
    if(S.vis&&!document.hidden&&canvas.isConnected){if(mv)S.raf=requestAnimationFrame(frame);else if(!S.red)S.tm=setTimeout(()=>{S.raf=requestAnimationFrame(frame)},34)} // el agua en calma va a ~30 fps
  }
  function wake(){clearTimeout(S.tm);if(!S.raf&&S.data&&S.vis)S.raf=requestAnimationFrame(frame)}
  function proj(i,y){V.set(X(i),y,0).project(cam);return{x:(V.x+1)/2*S.w,y:(1-V.y)/2*S.h}}
  const api={set,theme,fit,wake,S,
    layout(frac,off,dy,sx){S.frac=frac;S.off=off;S.dy=dy;U.sx.value=sx;sun.position.x=sx;fit()},
    pick(x){let b=-1,bd=1e9;for(let i=0;i<S.cols.length;i++){const d=Math.abs(proj(i,1).x-x);if(d<bd){bd=d;b=i}}const st=Math.abs(proj(1,1).x-proj(0,1).x);return bd<st*.75?b:-1},
    top:i=>proj(i,S.cols[i]?S.cols[i].top||0:0),base:i=>proj(i,0),level:()=>proj(0,S.lv),
    hover(i){if(S.hot!==i){S.hot=i;wake()}},pin(i){S.pin=i;wake()},
    orbit(x,y){S.ryT=Math.max(-.9,Math.min(.9,x));S.rxT=Math.max(-.35,Math.min(1.6,y));wake()},
    visible(v){S.vis=v;S.last=0;if(v)wake()},
    dispose(){clearTimeout(S.tm);cancelAnimationFrame(S.raf);clear();r.dispose()}};
  return api;
}
root.Sea27=Sea;
})(window);
