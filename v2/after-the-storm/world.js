import * as THREE from './vendor/three.module.min.js';
// V2.3: actual terrain, route-aligned relief, local physically-lit props, and depth-aware illustrated hazards.
// The game simulation remains the authoritative source of route, pressure, damage and placement.
const canvas=document.getElementById('world3d'),labels=document.getElementById('worldLabels');
const clamp=THREE.MathUtils.clamp, lerp=THREE.MathUtils.lerp, V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const hash=(x,z=0)=>{let n=Math.sin(x*127.1+z*311.7+19.713)*43758.5453;return n-Math.floor(n)};
function noise(x,z){let a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b;u=u*u*(3-2*u);v=v*v*(3-2*v);return lerp(lerp(hash(a,b),hash(a+1,b),u),lerp(hash(a,b+1),hash(a+1,b+1),u),v)}
function fbm(x,z){return .58*noise(x,z)+.27*noise(x*2.17+15,z*2.17-18)+.15*noise(x*4.33-11,z*4.33+31)}
function ridge(x,z,cx,cz,sx,sz,h){return h*Math.exp(-((x-cx)**2/sx**2+(z-cz)**2/sz**2))}
const riverX=z=>-52+7*Math.sin((z+8)*.043)+3*Math.sin(z*.092);
const riverW=z=>5.8+1.4*Math.sin(z*.056+2),riverY=-.62;
const landmarkDefs=[{id:'cottages',label:'Cottages',x:2,y:1,kind:'home'},{id:'school',label:'School',x:7,y:1,kind:'school'},{id:'clinic',label:'Clinic',x:7,y:4,kind:'clinic'},{id:'power',label:'Substation',x:4,y:5,kind:'power'}];
const coords=(x,y)=>[(x-4)*10,(y-3)*10], key=(x,y)=>x+','+y;
function rawHeight(x,z){
 const banks=Math.abs(x-riverX(z)),w=riverW(z);
 let h=1.2+(fbm(x*.028,z*.028)-.43)*5.0+(noise(x*.13,z*.13)-.5)*.75;
 // Terrain rises into layered Great Dividing Range foothills while the game town occupies the floodplain.
 h+=ridge(x,z,-77,-88,49,48,19)+ridge(x,z,15,-112,73,42,36)+ridge(x,z,87,-53,55,60,34)+ridge(x,z,-116,13,43,52,25)+ridge(x,z,103,65,47,48,29)+ridge(x,z,-20,122,85,41,20);
 h+=ridge(x,z,-38,-58,25,24,5)+ridge(x,z,38,46,36,22,4);
 const cut=1-clamp((banks-w)/9,0,1);h=lerp(h,riverY-1.6+(Math.min(banks,w)/w)**2*.48,cut*cut*(3-2*cut));
 return h;
}
function heightAt(x,z){let h=rawHeight(x,z);
 // Level actual plots without making a square board; roads still follow the terrain between them.
 for(const l of landmarkDefs){const [lx,lz]=coords(l.x,l.y),d=Math.hypot(x-lx,z-lz);if(d<5.9){const mix=1-clamp((d-3.9)/2,0,1);h=lerp(h,rawHeight(lx,lz),mix)}}
 return h;
}
function point(x,y,lift=0){const [xx,zz]=coords(x,y);return V3(xx,heightAt(xx,zz)+lift,zz)}
function mixColor(a,b,t){return a.clone().lerp(b,clamp(t,0,1))}
function disposeObject(g){g?.traverse(o=>{if(o.geometry&&!o.userData.sharedGeometry)o.geometry.dispose();if(o.userData.disposeMaterial)o.material?.dispose()})}
function textureCanvas(kind){
 const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');const palettes={grass:['#a9aa7e','#848a59','#b2ab79','#bfc298'],soil:['#a39376','#b4a187','#7d7059','#c2af8c'],rock:['#9b9a92','#b0ac9d','#777c76','#c6c1b0']};const cols=palettes[kind]||palettes.grass;
 ctx.fillStyle=cols[0];ctx.fillRect(0,0,512,512);
 for(let i=0;i<23000;i++){let x=hash(i*3,1)*512,y=hash(i*7,2)*512,l=hash(i*11,3)*3+.6;ctx.globalAlpha=.13+hash(i*13,4)*.35;ctx.strokeStyle=cols[i%4];ctx.lineWidth=.5+hash(i*15,5)*1.2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+l*(kind==='grass'?.8:1.5),y+l*(kind==='grass'?-.9:.2));ctx.stroke()}
 ctx.globalAlpha=1;const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=4;return tex;
}
function subtleNoiseTexture(){const c=document.createElement('canvas');c.width=c.height=128;let x=c.getContext('2d'),d=x.createImageData(128,128);for(let i=0;i<128*128;i++){let v=128+Math.floor((hash(i,13)-.5)*85);d.data.set([v,v,v,255],i*4)}x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
function loadMap(url,repeat=1,ready){const t=new THREE.TextureLoader().load(url,tex=>{tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(repeat,repeat);tex.anisotropy=4;ready?.(tex)},undefined,()=>{});return t}
function simpleColor(hex,rough=.85){return new THREE.MeshStandardMaterial({color:hex,roughness:rough})}
const M={sand:simpleColor(0x9d8870),timber:simpleColor(0x766751),metal:new THREE.MeshStandardMaterial({color:0x8f9997,roughness:.63,metalness:.35}),light:simpleColor(0xd8c7a7),dark:simpleColor(0x394741),orange:simpleColor(0xc29142),water:simpleColor(0x628e8b,.24),soil:simpleColor(0x8a7862),canvas:simpleColor(0xb9ae89)};
const cube=new THREE.BoxGeometry(1,1,1),sphere=new THREE.SphereGeometry(1,10,7),cylinder=new THREE.CylinderGeometry(1,1,1,10);
function mesh(g,m,parent,x,y,z,sx=1,sy=1,sz=1){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;if(g===cube||g===sphere||g===cylinder)o.userData.sharedGeometry=true;parent.add(o);return o}
function box(parent,m,x,y,z,sx,sy,sz){return mesh(cube,m,parent,x,y,z,sx,sy,sz)}
function ball(parent,m,x,y,z,sx,sy,sz){return mesh(sphere,m,parent,x,y,z,sx,sy,sz)}
function cyl(parent,m,x,y,z,r,h,r2=r){let o=mesh(cylinder,m,parent,x,y,z,r,h,r2);return o}
function segment(parent,a,b,r,m){const mid=a.clone().add(b).multiplyScalar(.5),d=b.clone().sub(a);const o=cyl(parent,m,mid.x,mid.y,mid.z,r,d.length());o.quaternion.setFromUnitVectors(V3(0,1,0),d.normalize());return o}
function groupAt(parent,x,z,y=heightAt(x,z)){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g}
function sampled(points,step=2){let a=[];for(let i=0;i<points.length-1;i++){const p=points[i],q=points[i+1],n=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/step));for(let j=0;j<n;j++)a.push(p.clone().lerp(q,j/n))}a.push(points[points.length-1]);return a}
function ribbon(points,width,lift=.05){const ps=sampled(points,1.25),pos=[],uv=[],ix=[];let len=0;
 for(let i=0;i<ps.length;i++){const p=ps[i],a=ps[Math.max(0,i-1)],b=ps[Math.min(ps.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz)||1;if(i)len+=p.distanceTo(ps[i-1]);for(let side of [-1,1]){let x=p.x+side*dz/n*width*.5,z=p.z-side*dx/n*width*.5;pos.push(x,heightAt(x,z)+lift,z);uv.push(side===-1?0:1,len/5)}if(i){let k=i*2;ix.push(k-2,k-1,k,k-1,k+1,k)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
function ringGeom(x,z,r,w=.25,lift=.12){const pos=[],idx=[];for(let i=0;i<=48;i++){let a=i/48*Math.PI*2;for(let q of [r-w/2,r+w/2]){let xx=x+Math.cos(a)*q,zz=z+Math.sin(a)*q;pos.push(xx,heightAt(xx,zz)+lift,zz)}if(i){let k=i*2;idx.push(k-2,k-1,k,k-1,k+1,k)}}let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
const spriteImages={};
function spriteMap(name){if(!spriteImages[name]){const t=new THREE.TextureLoader().load('assets/'+name+'.webp');t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;spriteImages[name]=t}return spriteImages[name]}
function sprite(name,color=0xffffff,opacity=1){const m=new THREE.SpriteMaterial({map:spriteMap(name),color,transparent:true,opacity,alphaTest:.025,depthWrite:false,depthTest:true,fog:true});const o=new THREE.Sprite(m);o.center.set(.5,.12);o.userData.disposeMaterial=true;return o}
function simpleFallbackHouse(kind){const g=new THREE.Group(),w=kind==='home'?6:7.6,d=5,h=3.1;box(g,M.light,0,h/2,0,w,h,d);const roof=mesh(new THREE.ConeGeometry(1,1,4),M.metal,g,0,h+.9,0,w*.74,1.8,d*.85);roof.rotation.y=Math.PI/4;const glow=new THREE.MeshStandardMaterial({color:0xe2ae66,emissive:0x9b5821,emissiveIntensity:.7});for(let x of [-2,2])box(g,glow,x,1.8,d*.51,1.2,1,.05);for(let x of [-w*.45,w*.45])box(g,M.timber,x,1.4,d*.65,.12,2.8,.12);return g}
function makeDistantTree(seed){let g=new THREE.Group(),h=4+hash(seed,2)*5,leaf=new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(.24+hash(seed,3)*.05,.19,.27+hash(seed,4)*.1),roughness:1});segment(g,V3(0,0,0),V3(.25,h*.78,.12),.14,M.timber);for(let j=0;j<6;j++){const a=j*2.39,x=Math.cos(a)*h*.18,z=Math.sin(a)*h*.18,y=h*.6+hash(seed,j)*h*.3;segment(g,V3(.12,h*.48,.05),V3(x,y,z),.075,M.timber);ball(g,leaf,x,y,z,h*.15,h*.09,h*.13)}return g}
class StormWorld{
 constructor(){
  this.ready=false;this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0xa3b6b4);this.scene.fog=new THREE.FogExp2(0xa4b6b4,.0045);
  this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  this.nativeRatio=Math.min(devicePixelRatio||1,1.45);this.renderScale=1;this.budgetFrame=-45;this.renderer.setPixelRatio(this.nativeRatio);this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.11;
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.needsUpdate=true;
  this.camera=new THREE.PerspectiveCamera(46,1,.25,800);this.target=V3(0,2,0);this.camera.position.set(104,91,110);this.camera.lookAt(this.target);this.ray=new THREE.Raycaster();
  this.hemi=new THREE.HemisphereLight(0xd9e8dc,0x65604f,1.34);this.scene.add(this.hemi);
  this.sun=new THREE.DirectionalLight(0xffe6bb,2.45);this.sun.position.set(-62,65,-48);this.sun.castShadow=true;this.sun.shadow.mapSize.set(2048,2048);Object.assign(this.sun.shadow.camera,{left:-80,right:80,top:80,bottom:-80,near:1,far:240});this.sun.shadow.normalBias=.045;this.sun.shadow.bias=-.00015;this.sun.shadow.radius=4;this.scene.add(this.sun,this.sun.target);
  this.fill=new THREE.DirectionalLight(0xc8d9e5,.48);this.fill.position.set(50,35,70);this.scene.add(this.fill);
  this.terrainGroup=new THREE.Group();this.scene.add(this.terrainGroup);this.propGroup=new THREE.Group();this.scene.add(this.propGroup);this.markGroup=new THREE.Group();this.scene.add(this.markGroup);this.workGroup=new THREE.Group();this.scene.add(this.workGroup);this.hazardGroup=new THREE.Group();this.scene.add(this.hazardGroup);this.fxGroup=new THREE.Group();this.scene.add(this.fxGroup);
  this.kit=window.StormProps?.create(THREE);this.works=new Map();this.hazards=new Map();this.fx=new Map();this.lastMarks='';this.lastWork='';this.theme='';this.view='auto';this.frameNo=0;this.camSig='';this.lastState=null;this.metrics={};this.lastTime=0;this.perfEMA=20;this.pan=V3();this.yawOffset=0;this.pitchOffset=0;this.panKeys=new Set();this.panTime=0;this.panDirty=false;this.animTime=0;
  this.makeSky();this.makeTerrain();this.makeRiver();this.makeRoads();this.makeTown();this.makeLandscape();this.mergeStaticProps();this.makeLabels();this.makeHazardMaterials();this.makeWeather();this.makeLivingWeather();
  this.resize();this.ready=true;document.body.classList.add('world-ready');document.getElementById('board').setAttribute('aria-hidden','true');canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.ready=false;document.body.classList.remove('world-ready');document.getElementById('board').removeAttribute('aria-hidden')});
  window.addEventListener('resize',()=>this.resize());this.bindPan();new ResizeObserver(()=>this.resize()).observe(canvas);
 }
 makeSky(){
  const material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{top:{value:new THREE.Color(0x7799a8)},horizon:{value:new THREE.Color(0xd7dfce)},cloud:{value:new THREE.Color(0xb7c4c5)},sunDir:{value:V3(-.45,.75,-.20).normalize()},clock:{value:0}},
   vertexShader:'varying vec3 vDir; void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 vDir;uniform vec3 top,horizon,cloud,sunDir;uniform float clock;float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}void main(){vec3 d=normalize(vDir);float y=max(d.y,0.);vec3 col=mix(horizon,top,pow(y,.64));vec2 p=d.xz/(max(.15,d.y)+.25)*3.4+vec2(clock*.014,0);float f=n(p)*.57+n(p*2.05)*.28+n(p*4.1)*.15;float c=smoothstep(.48,.73,f)*smoothstep(.01,.24,y);col=mix(col,cloud,c*.72);float sun=pow(max(dot(d,sunDir),0.),85.);col+=vec3(.13,.10,.055)*sun;gl_FragColor=vec4(col,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
  this.sky=new THREE.Mesh(new THREE.SphereGeometry(420,32,18),material);this.sky.frustumCulled=false;this.scene.add(this.sky)
 }
 makeTerrain(){
  const geometry=new THREE.PlaneGeometry(300,285,176,168);geometry.rotateX(-Math.PI/2);
  const pos=geometry.attributes.position,cols=[],uv=geometry.attributes.uv,grass=new THREE.Color(0xa7bc91),dry=new THREE.Color(0xc5ba91),wet=new THREE.Color(0x718b6d),rock=new THREE.Color(0x918d7e),shadow=new THREE.Color(0x768a6b);
  for(let i=0;i<pos.count;i++){let x=pos.getX(i),z=pos.getZ(i),h=heightAt(x,z);pos.setY(i,h);const river=Math.abs(x-riverX(z)),b=fbm(x*.07+12,z*.07),s=Math.abs(heightAt(x+1,z)-heightAt(x-1,z))+Math.abs(heightAt(x,z+1)-heightAt(x,z-1));
   let c=mixColor(grass,dry,clamp((b-.22)*1.85,0,1));c.lerp(shadow,clamp((noise(x*.095,z*.095)-.34)*1.1,0,.52));c.lerp(wet,1-clamp((river-riverW(z))/16,0,1));c.lerp(rock,clamp(s*.5+(h-15)*.019,0,.75));cols.push(c.r,c.g,c.b);uv.setXY(i,(x+150)/12,(z+142.5)/12)}
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));geometry.computeVertexNormals();pos.needsUpdate=true;uv.needsUpdate=true;
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,map:textureCanvas('grass'),bumpMap:subtleNoiseTexture(),bumpScale:.16,roughness:.94,dithering:true});this.terrainMaterial=mat;loadMap('assets/damp-soil.webp',1,t=>{M.soil.map=t;M.soil.needsUpdate=true});
  // Textures from original terrain kit replace these local procedural fallbacks after they have loaded.
  loadMap('assets/dry-grass.webp',3,t=>{mat.map=t;mat.bumpMap=t;mat.bumpScale=.30;mat.needsUpdate=true});
  this.terrain=new THREE.Mesh(geometry,mat);this.terrain.receiveShadow=true;this.terrain.castShadow=false;this.terrainGroup.add(this.terrain);
 }
 makeRiver(){
  const pos=[],uv=[],ix=[],N=180;for(let i=0;i<=N;i++){let z=-140+i*280/N,x=riverX(z),w=riverW(z)*1.02;for(let side of [-1,1]){pos.push(x+side*w,riverY,z);uv.push(side===-1?0:1,z/18)}if(i){let k=i*2;ix.push(k-2,k,k-1,k-1,k,k+1)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  this.reflectTarget=new THREE.WebGLRenderTarget(420,256,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true});this.reflectCam=new THREE.PerspectiveCamera(40,1,.3,800);this.reflectMatrix=new THREE.Matrix4();
  const mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{clock:{value:0},reflection:{value:this.reflectTarget.texture},reflectM:{value:this.reflectMatrix},reflectOn:{value:0},waterColor:{value:new THREE.Color(0x2e5960)},skyColor:{value:new THREE.Color(0xa7c6c1)},motion:{value:1}},
   vertexShader:`varying vec2 vUv;varying vec3 vW;varying vec4 vRef;uniform mat4 reflectM;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vRef=reflectM*w;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`uniform float clock,reflectOn,motion;uniform vec3 waterColor,skyColor;uniform sampler2D reflection;varying vec2 vUv;varying vec3 vW;varying vec4 vRef;void main(){float t=clock*motion;vec2 p=vW.xz;float waves=sin(p.x*1.6+p.y*.42+t*2.1)*.35+sin(p.y*1.45-p.x*.3-t*1.45)*.28+sin(p.x*3.1+p.y*2.2+t*2.7)*.10;vec3 n=normalize(vec3(.11*cos(p.x*1.6+p.y*.42+t*2.1),1.,.07*cos(p.y*1.45-p.x*.3-t*1.45)));float fres=pow(1.-clamp(dot(n,normalize(cameraPosition-vW)),0.,1.),3.);vec3 col=mix(waterColor,skyColor,.13+fres*.45)+waves*.024;vec2 r=vRef.xy/vRef.w*.5+.5;r+=vec2(waves*.009,sin(p.y+t)*.008);vec3 refl=texture2D(reflection,clamp(r,.002,.998)).rgb;col=mix(col,refl,reflectOn*(.17+.25*fres));float edge=min(vUv.x,1.-vUv.x);float foam=(1.-smoothstep(.007,.055,edge))*(.36+.42*sin(p.y*2.8+t*1.8)*sin(p.y*1.3-t));float streak=pow(max(sin(p.y*2.4+p.x*.8+t*1.5),0.),12.)*.035;col=mix(col,vec3(.79,.87,.82),max(0.,foam)+streak);float glint=pow(max(dot(n,normalize(normalize(cameraPosition-vW)+normalize(vec3(-.4,.8,-.3)))),0.),75.);col+=vec3(.24,.23,.18)*glint;gl_FragColor=vec4(col,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
  this.river=new THREE.Mesh(g,mat);this.river.receiveShadow=false;this.terrainGroup.add(this.river);this.riverMaterial=mat;
  // Gravel-stone shoulders follow the real carved banks, using the approved original seamless material.
  const bankMat=new THREE.MeshStandardMaterial({color:0xc7c4b0,map:textureCanvas('rock'),roughness:.88,side:THREE.DoubleSide});
  loadMap('assets/river-stone.webp',2.1,t=>{bankMat.map=t;bankMat.bumpMap=t;bankMat.bumpScale=.10;bankMat.needsUpdate=true});
  for(const side of [-1,1]){const ps=[];for(let i=0;i<105;i++){let z=-130+i*2.5;ps.push(V3(riverX(z)+side*(riverW(z)+1.0),0,z))}let m=new THREE.Mesh(ribbon(ps,2.1,.045),bankMat);m.receiveShadow=true;this.terrainGroup.add(m)}

  // Scattered river rocks and wet gravel along both banks, not a painted flat river texture.
  const n=190,rockMat=new THREE.MeshStandardMaterial({color:0x8e8170,roughness:.89}),rocks=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),rockMat,n);const o=new THREE.Object3D();for(let i=0;i<n;i++){let z=-125+hash(i*5,1)*250,side=i%2?1:-1,x=riverX(z)+side*(riverW(z)+.8+hash(i*9,3)*3.8),s=.18+hash(i*7,4)*.70;o.position.set(x,heightAt(x,z)+s*.12,z);o.rotation.set(hash(i,7)*2,hash(i,8)*6.3,hash(i,9)*2);o.scale.set(s*(1+hash(i,4)),s*.58,s*.8);o.updateMatrix();rocks.setMatrixAt(i,o.matrix);rocks.setColorAt(i,new THREE.Color().setHSL(.12,.09,.25+hash(i,5)*.19))}rocks.castShadow=true;rocks.receiveShadow=true;this.terrainGroup.add(rocks)
 }
 makeRoads(){
  const paths=[
   [V3(-62,0,-130),V3(-63,0,-83),V3(-66,0,-49),V3(-71,0,-22),V3(-68,0,6),V3(-45,0,6),V3(-30,0,5),V3(-12,0,4),V3(6,0,3),V3(26,0,6),V3(46,0,10),V3(53,0,22),V3(49,0,40),V3(32,0,59),V3(18,0,85)],
   [V3(-46,0,-40),V3(-31,0,-35),V3(-19,0,-28),V3(-17,0,-12),V3(-12,0,4),V3(-10,0,19),V3(-8,0,24),V3(-1,0,36),V3(10,0,44),V3(32,0,59)],
   [V3(1,0,-28),V3(17,0,-27),V3(26,0,-20),V3(26,0,-3),V3(27,0,6),V3(28,0,23),V3(34,0,39),V3(32,0,59)],
   [V3(-46,0,-40),V3(-36,0,-27),V3(-28,0,-20),V3(-17,0,-18),V3(6,0,-22),V3(18,0,-21),V3(27,0,-20)],
   [V3(-30,0,5),V3(-33,0,19),V3(-24,0,26),V3(-8,0,24),V3(11,0,22),V3(28,0,23),V3(49,0,40)]
  ];
  const shoulder=new THREE.MeshStandardMaterial({color:0xd0c5ab,map:textureCanvas('soil'),roughness:1,side:THREE.DoubleSide}),roadMat=new THREE.MeshStandardMaterial({color:0xc0b7a3,map:textureCanvas('soil'),roughness:.94,side:THREE.DoubleSide}),farMat=new THREE.MeshStandardMaterial({color:0xc8b99c,map:textureCanvas('soil'),roughness:.96,side:THREE.DoubleSide});
  
  loadMap('assets/river-stone.webp',5,t=>{roadMat.map=t;roadMat.color.setHex(0xdad0ba);roadMat.needsUpdate=true});
  // Feather the gravel margins into grass instead of a hard flat rectangle on the hillside.
  for(const [m,edge]of [[shoulder,.25],[roadMat,.11],[farMat,.13]]){m.transparent=true;m.depthWrite=false;m.alphaTest=.035;m.onBeforeCompile=shader=>{shader.vertexShader='varying vec2 vRoadUv;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vRoadUv=uv;');shader.fragmentShader='varying vec2 vRoadUv;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>','diffuseColor.a *= smoothstep(0.0,'+edge+',vRoadUv.x)*smoothstep(0.0,'+edge+',1.0-vRoadUv.x);\n#include <alphatest_fragment>')}}

  for(let i=0;i<paths.length;i++){const curve=new THREE.CatmullRomCurve3(paths[i]),pts=curve.getPoints(54);
   for(let [width,lift,material]of [[5.0,.03,shoulder],[3.9,.055,i===0?roadMat:farMat]]){let o=new THREE.Mesh(ribbon(pts,width,lift),material);o.receiveShadow=true;this.terrainGroup.add(o)}
   if(i===0||i===2){const dashMat=new THREE.MeshBasicMaterial({color:0xd5d1bd,transparent:true,opacity:.53,side:THREE.DoubleSide});for(let j=2;j<pts.length-2;j+=4){const m=new THREE.Mesh(ribbon([pts[j],pts[j+1]],.075,.083),dashMat);this.terrainGroup.add(m)}}
  }
  // Timber and steel river crossing. A real deck bridges the excavated channel.
  const z=6,rx=riverX(z),bridge=groupAt(this.propGroup,rx,z,1.35),length=riverW(z)*2+8;box(bridge,M.timber,0,-.25,0,length,.5,4.7);for(let i=0;i<Math.ceil(length/.65);i++)box(bridge,M.light,-length/2+i*.65,.03,0,.62,.11,4.55);
  for(let side of [-1,1]){for(let x=-length/2;x<=length/2;x+=2.2)box(bridge,M.metal,x,.74,side*2.2,.13,1.4,.13);box(bridge,M.metal,0,1.15,side*2.2,length,.12,.14);box(bridge,M.timber,0,.47,side*2.2,length,.12,.1)}
  for(let x of [-length*.32,length*.32])for(let z0 of [-1.6,1.6])cyl(bridge,M.timber,x,-1.4,z0,.36,2.65)
 }
 makeTown(){
  this.landBuildings={};
  for(const l of landmarkDefs){const [x,z]=coords(l.x,l.y),group=groupAt(this.propGroup,x,z),asset=l.kind==='power'?(this.kit?.power(l.x*41+l.y)||simpleFallbackHouse('power')):(this.kit?.house(l.kind,l.x*41+l.y)||simpleFallbackHouse(l.kind));asset.rotation.y=l.kind==='school'?-.12:l.kind==='clinic'?.27:-.17;group.add(asset);this.landBuildings[l.id]={group,l,asset}}
  const houses=[[-32,-8,0.1],[-8,-24,-.13],[11,-23,.06],[13,15,-.22],[-31,21,.2],[37,26,.06],[-9,35,.35],[45,-8,-.2],[5,-37,.3]];
  for(let i=0;i<houses.length;i++){let [x,z,a]=houses[i],h=groupAt(this.propGroup,x,z),b=this.kit?.house('home',91+i*17)||simpleFallbackHouse('home');h.add(b);b.rotation.y=a;b.scale.setScalar(.72+hash(i,1)*.18)}
  // Fence lines trace the road and separate the cottages from open paddocks.
  for(let [x,z,a,len] of [[-28,-12,0,12],[14,-16,.03,11],[34,19,Math.PI/2,10],[-31,25,0,10],[-5,32,.1,13]]){
   const g=groupAt(this.propGroup,x,z),f=this.kit?.fence(len,Math.round(x*x+z));if(f){g.add(f);f.rotation.y=a}
  }
  // Roadside utility poles, suspended wires and warm practical lights.
  const poles=[];for(let x=-39;x<55;x+=16){let z=9+Math.sin(x*.09)*1.5,h=6.2,p=groupAt(this.propGroup,x,z);cyl(p,M.timber,0,h/2,0,.16,h);box(p,M.timber,0,h-.5,0,1.8,.13,.12);for(let q of [-.65,.65])cyl(p,M.metal,q,h-.38,0,.09,.21);poles.push({x,z,h:heightAt(x,z)+h-.38})}
  const lines=[],wireMat=new THREE.LineBasicMaterial({color:0x4a514b,transparent:true,opacity:.72});
  for(let i=1;i<poles.length;i++)for(let q of [-.65,.65]){const a=poles[i-1],b=poles[i];const arr=[];for(let j=0;j<=10;j++){let t=j/10;arr.push(V3(lerp(a.x,b.x,t)+q,lerp(a.h,b.h,t)-Math.sin(Math.PI*t)*.7,lerp(a.z,b.z,t)))}let g=new THREE.BufferGeometry().setFromPoints(arr);this.propGroup.add(new THREE.Line(g,wireMat))}
  const lamps=new THREE.MeshStandardMaterial({color:0xf4bb69,emissive:0xe8a64d,emissiveIntensity:1.7,roughness:.36});
  for(const [x,z]of [[-26,-9],[-13,7],[20,6],[32,-15],[29,16],[-4,29]]){const g=groupAt(this.propGroup,x,z);cyl(g,M.dark,0,1.65,0,.07,3.3);box(g,M.dark,.23,3.2,0,.55,.08,.06);box(g,lamps,.48,3.03,0,.20,.16,.20)}
 }
 makeLandscape(){
  const fuel=[[1,1],[2,2],[3,2],[4,1],[5,1],[5,2],[6,2],[1,4],[2,4],[3,4],[4,3],[5,4],[6,4],[3,5],[6,5],[7,5],[2,6]];
  let seed=300;for(let [x,y]of fuel){const [xx,zz]=coords(x,y);for(let j=0;j<1+(seed%3===0?1:0);j++){const ox=(hash(seed,1)-.5)*3.2+2.0,oz=(hash(seed,2)-.5)*3.2+1.7,g=groupAt(this.propGroup,xx+ox,zz+oz),tree=this.kit?.tree(seed)||makeDistantTree(seed);tree.rotation.y=hash(seed,4)*6.28;tree.scale.setScalar(.68+hash(seed,6)*.27);g.add(tree);seed++}}
  // Surrounding gum groves vary in age, scale and silhouette; far trees use light geometry.
  const far=[];for(let i=0;i<130;i++){let angle=hash(i,8)*Math.PI*2,r=53+hash(i,9)*94,x=Math.cos(angle)*r,z=Math.sin(angle)*r,dist=Math.abs(x-riverX(z));if(dist<riverW(z)+1)continue;const near=r<74&&i%2===0;if(near&&this.kit){const tree=this.kit.tree(i+700),g=groupAt(this.propGroup,x,z);tree.scale.setScalar(.70+hash(i,10)*.58);tree.rotation.y=hash(i,11)*6.28;g.add(tree)}else far.push({x,z,i})}
  // Instance the distant woodland in two draw calls. Near gum trees retain the specialist's detailed geometry.
  if(far.length){const trunkGeo=new THREE.CylinderGeometry(.1,.17,1,6),leafGeo=new THREE.IcosahedronGeometry(1,1),leafMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1}),trunk=new THREE.InstancedMesh(trunkGeo,M.timber,far.length),foliage=new THREE.InstancedMesh(leafGeo,leafMat,far.length*11),obj=new THREE.Object3D();
   for(let k=0;k<far.length;k++){const {x,z,i}=far[k],y=heightAt(x,z),h=4.9+hash(i,18)*5.6;obj.position.set(x+.16,y+h*.42,z);obj.rotation.set(.04,hash(i,19)*6,.04);obj.scale.set(1,h*.86,1);obj.updateMatrix();trunk.setMatrixAt(k,obj.matrix);
    for(let j=0;j<11;j++){let a=j*2.399+hash(i,22),rr=(j===0?0:h*.14+hash(i,j+30)*h*.15),yy=y+h*.60+hash(i,j+18)*h*.39;obj.position.set(x+Math.cos(a)*rr,yy,z+Math.sin(a)*rr);obj.rotation.set(hash(i,j)*.25,a,.10);obj.scale.set(h*(.115+hash(i,j+50)*.07),h*(.067+hash(i,j+90)*.035),h*(.12+hash(i,j+60)*.05));obj.updateMatrix();foliage.setMatrixAt(k*11+j,obj.matrix);foliage.setColorAt(k*11+j,new THREE.Color().setHSL(.21+hash(i,j+71)*.065,.19+hash(i,j+72)*.12,.085+hash(i,j+73)*.075))}}
   trunk.castShadow=true;trunk.receiveShadow=true;foliage.castShadow=true;foliage.receiveShadow=true;this.propGroup.add(trunk,foliage)
  }
  // Instanced low grasses and reeds. Real triangles catch soft side light and establish scale.
  const blade=new THREE.BufferGeometry(),bl=[];for(let j=0;j<7;j++){const a=j*2.399,r=.09+hash(j,3)*.19,x=Math.cos(a)*r,z=Math.sin(a)*r,w=.035+hash(j,2)*.035,h=.24+hash(j,5)*.53;bl.push(x-w,0,z,x+w,0,z,x+Math.cos(a)*.15,h,z+Math.sin(a)*.11)}blade.setAttribute('position',new THREE.Float32BufferAttribute(bl,3));blade.computeVertexNormals();
  const gm=new THREE.MeshStandardMaterial({color:0x75896d,roughness:1,side:THREE.DoubleSide}),count=4100,grass=new THREE.InstancedMesh(blade,gm,count),o=new THREE.Object3D();for(let i=0;i<count;i++){let x=(hash(Math.floor(i/5),24)-.5)*190+(hash(i,6)-.5)*3,z=(hash(Math.floor(i/5),25)-.5)*176+(hash(i,8)-.5)*3;let bank=Math.abs(x-riverX(z))-riverW(z);if(bank<.8){x=riverX(z)+Math.sign(x-riverX(z)||1)*(riverW(z)+.8+hash(i,26)*3)}let s=.52+hash(i,27)*.85;o.position.set(x,heightAt(x,z),z);o.scale.set(s,bank<3?s*1.5:s,s);o.rotation.set(0,hash(i,28)*6.28,0);o.updateMatrix();grass.setMatrixAt(i,o.matrix);grass.setColorAt(i,new THREE.Color().setHSL(.19+hash(i,29)*.07,.22,.16+hash(i,30)*.17))}grass.receiveShadow=true;this.terrainGroup.add(grass);
  // Weathered sandstone boulders, native shrubs and distant escarpments emerge from the same terrain.
  const stone=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:0x877f6d,roughness:.98}),120);for(let i=0;i<120;i++){let x=(hash(i,33)-.5)*238,z=(hash(i,34)-.5)*218;if(Math.abs(x)<43&&Math.abs(z)<35)x+=x>0?45:-45;const s=.20+hash(i,35)*1.12;o.position.set(x,heightAt(x,z)+s*.25,z);o.scale.set(s*(1+hash(i,36)*.7),s*.58,s);o.rotation.set(hash(i,37),hash(i,38)*6.28,hash(i,39));o.updateMatrix();stone.setMatrixAt(i,o.matrix);stone.setColorAt(i,new THREE.Color().setHSL(.10,.09,.26+hash(i,40)*.17))}stone.castShadow=true;stone.receiveShadow=true;this.propGroup.add(stone);
  const scrub=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:0xffffff,roughness:1}),300);for(let i=0;i<300;i++){let base=Math.floor(i/3),x=(hash(base,81)-.5)*210+(hash(i,82)-.5)*2.8,z=(hash(base,83)-.5)*190+(hash(i,84)-.5)*2.8;if(Math.abs(x)<42&&Math.abs(z)<32)x+=x<0?-43:43;const s=.35+hash(i,85)*.75;o.position.set(x,heightAt(x,z)+s*.28,z);o.scale.set(s*1.3,s*.58,s);o.rotation.set(.2,hash(i,86)*6.28,.2);o.updateMatrix();scrub.setMatrixAt(i,o.matrix);scrub.setColorAt(i,new THREE.Color().setHSL(.20+hash(i,87)*.04,.18,.12+hash(i,89)*.10))}scrub.receiveShadow=true;this.terrainGroup.add(scrub);

 }

 mergeStaticProps(){
  this.propGroup.updateMatrixWorld(true);const groups=new Map(),remove=[];
  this.propGroup.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||!o.geometry?.attributes?.position)return;const m=o.material;if(!groups.has(m))groups.set(m,[]);let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);if(!g.attributes.normal)g.computeVertexNormals();groups.get(m).push(g);remove.push(o)});
  for(const [mat,geoms]of groups){if(geoms.length<2)continue;let count=geoms.reduce((n,g)=>n+g.attributes.position.count,0),p=new Float32Array(count*3),n=new Float32Array(count*3),uv=new Float32Array(count*2),hasColor=geoms.some(g=>g.attributes.color),col=hasColor?new Float32Array(count*3):null,off=0;
   for(const g of geoms){const c=g.attributes.position.count;p.set(g.attributes.position.array,off*3);n.set(g.attributes.normal.array,off*3);if(g.attributes.uv)uv.set(g.attributes.uv.array,off*2);if(col){if(g.attributes.color)col.set(g.attributes.color.array,off*3);else col.fill(1,off*3,(off+c)*3)}off+=c;g.dispose()}
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(p,3));geo.setAttribute('normal',new THREE.BufferAttribute(n,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));if(col)geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.computeBoundingSphere();const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;this.propGroup.add(m)
  }
  for(const o of remove){if(groups.get(o.material)?.length>=2)o.parent?.remove(o)}
 }
 makeLabels(){this.labelEls={};for(const l of landmarkDefs){let e=document.createElement('div');e.className='world-landmark';e.dataset.landmark=l.id;e.innerHTML='<b>'+l.label+'</b><span class="labelHealth"></span>';labels.append(e);this.labelEls[l.id]=e}}
 makeHazardMaterials(){
  this.floodTex=spriteMap('deluge-current');this.floodTex.wrapS=this.floodTex.wrapT=THREE.RepeatWrapping;
  this.floodMat=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{map:{value:this.floodTex},time:{value:0},opacity:{value:.96},tint:{value:new THREE.Color(0x93c7c7)},reflectM:{value:this.reflectMatrix}},
   vertexShader:`varying vec2 vUv;varying vec3 vNormal,vPos;varying vec4 vRef;uniform float time;uniform mat4 reflectM;void main(){vUv=uv;vec3 p=position;float mid=sin(uv.y*3.14159);p.y+=mid*(sin(uv.x*5.8-time*3.5)*.68+sin(uv.x*12.+uv.y*4.-time*5.4)*.20);vec4 w=modelMatrix*vec4(p,1.);vPos=w.xyz;vNormal=normalize(mat3(modelMatrix)*normal);vRef=reflectM*w;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`uniform sampler2D map;uniform float time,opacity;uniform vec3 tint;varying vec2 vUv;varying vec3 vNormal,vPos;varying vec4 vRef;void main(){vec2 p=vUv;float side=abs(p.y-.5)*2.;float curl=sin(p.x*8.-time*3.4)+.32*sin(p.x*19.+p.y*12.-time*5.);vec2 q=vec2(p.x-time*.31,p.y+.065*curl);vec3 art=texture2D(map,q).rgb;float f=pow(1.-abs(dot(normalize(cameraPosition-vPos),normalize(vNormal))),2.);float bank=smoothstep(.72,1.,side);float ridge=pow(.5+.5*sin(p.x*11.+p.y*8.-time*3.9),8.);float fleck=pow(.5+.5*sin(p.x*43.+p.y*35.-time*8.),10.);float foam=clamp(bank*(.33+.48*ridge)+ridge*.16+fleck*.095,0.,.92);vec3 col=mix(vec3(.025,.16,.18),art*tint,.76);vec2 r=vRef.xy/vRef.w*.5+.5;r+=vec2(curl*.014,sin(p.y*25.+time)*.008);vec3 refl=mix(vec3(.15,.32,.35),vec3(.59,.77,.81),f);col=mix(col,refl,.10+.25*f);col=mix(col,vec3(.71,.88,.88),foam+f*.09);gl_FragColor=vec4(col,opacity*(1.-.19*bank));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
  this.markerMaterials={};const glow=document.createElement('canvas');glow.width=glow.height=64;const g=glow.getContext('2d'),grad=g.createRadialGradient(32,32,2,32,32,31);grad.addColorStop(0,'rgba(255,200,105,.85)');grad.addColorStop(.28,'rgba(255,134,55,.49)');grad.addColorStop(.65,'rgba(218,75,25,.15)');grad.addColorStop(1,'rgba(255,70,0,0)');g.fillStyle=grad;g.fillRect(0,0,64,64);this.fireGlowMap=new THREE.CanvasTexture(glow);this.fireGlowMap.colorSpace=THREE.SRGBColorSpace;
  this.flameLight=new THREE.PointLight(0xff8d36,0,21,2);this.scene.add(this.flameLight);
  const ash=document.createElement('canvas');ash.width=ash.height=64;const c=ash.getContext('2d'),dg=c.createRadialGradient(32,32,0,32,32,32);dg.addColorStop(0,'rgba(17,41,44,.48)');dg.addColorStop(.5,'rgba(17,41,44,.24)');dg.addColorStop(1,'rgba(17,41,44,0)');c.fillStyle=dg;c.fillRect(0,0,64,64);this.contactMap=new THREE.CanvasTexture(ash);
  for(const n of ['deluge-sprite-mass','deluge-sprite-lobe','deluge-sprite-foam','fire-imp','fire-hound','fire-moth','fire-colossus','gale-sprite','gale-eddy'])spriteMap(n);
 }

 makeLivingWeather(){
  this.airClock={value:0};this.airStrength={value:.15};
  const grass=this.terrainGroup.children.find(o=>o.isInstancedMesh&&o.count===4100);if(grass){grass.material.onBeforeCompile=sh=>{sh.uniforms.airClock=this.airClock;sh.uniforms.airStrength=this.airStrength;sh.vertexShader='uniform float airClock,airStrength;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x+=sin(airClock*3.+instanceMatrix[3].x*.17+instanceMatrix[3].z*.10)*transformed.y*transformed.y*airStrength*.88; transformed.z+=cos(airClock*1.8+instanceMatrix[3].z*.21)*transformed.y*airStrength*.23;')}}
  // Leaf canopy materials are shared across baked real 3D trees. World-space gusts deform foliage, not the rigid buildings.
  const seen=new Set();this.propGroup.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.material||seen.has(o.material))return;const m=o.material;if(!m.alphaTest||m.alphaTest<.15)return;seen.add(m);m.onBeforeCompile=sh=>{sh.uniforms.airClock=this.airClock;sh.uniforms.airStrength=this.airStrength;sh.vertexShader='uniform float airClock,airStrength;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec3 w=(modelMatrix*vec4(position,1.)).xyz;transformed.x+=sin(airClock*2.7+w.x*.11+w.z*.09)*airStrength*.37;transformed.z+=cos(airClock*2.+w.z*.16)*airStrength*.20;')}});
 }
 makeWeather(){
  const n=630,geo=new THREE.BufferGeometry(),a=new Float32Array(n*6);geo.setAttribute('position',new THREE.BufferAttribute(a,3));const mat=new THREE.LineBasicMaterial({color:0xdce6e1,transparent:true,opacity:.19,depthWrite:false});this.weather=new THREE.LineSegments(geo,mat);this.weather.frustumCulled=false;this.weather.renderOrder=11;this.scene.add(this.weather)
 }
 updateWeather(S,t){
  const arr=this.weather.geometry.attributes.position,n=arr.count/2,live=S.phase==='run',time=S.motion?t:0,mode=S.mode;
  this.weather.material.color.setHex(mode==='fire'?0xe4af72:mode==='wind'?0xd6d4e5:0xd6e8e1);this.airClock.value=time;this.airStrength.value=live?(mode==='wind'?1.25:mode==='water'?.47:.32):.16;this.weather.material.opacity=(live?(mode==='water'?.37:.31):.13)*(S.motion?1:.60);
  for(let i=0;i<n;i++){let x=(hash(i,101)*164+time*(mode==='wind'?9:1.9))%164-82,z=(hash(i,102)*132+time*(mode==='wind'?4:1.4))%132-66,ground=heightAt(x,z),y=ground+((hash(i,103)*25+(mode==='fire'?time*2.3:-time*8))%25+25)%25;let dx=mode==='wind'?2.7+hash(i,11)*1.8:mode==='fire'?.27:-.34,dy=mode==='wind'?.26:mode==='fire'?.66:-1.9;arr.setXYZ(i*2,x,y,z);arr.setXYZ(i*2+1,x+dx,y+dy,z+.20)}arr.needsUpdate=true
 }
 resize(){if(!this.renderer)return;const rect=canvas.getBoundingClientRect(),w=Math.max(2,rect.width),h=Math.max(2,rect.height);if(w===this.width&&h===this.height)return;this.width=w;this.height=h;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.camera.projectionMatrix.elements[9]=w/h<.83?-.12:w<900?-.045:0;this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();this.camSig='';this.renderer.shadowMap.needsUpdate=true}
 bindPan(){
  const ignore=e=>e.ctrlKey||e.altKey||e.metaKey||e.target?.matches?.('textarea,input,select,[contenteditable="true"]')||document.querySelector('dialog[open]');
  window.addEventListener('keydown',e=>{if(ignore(e))return;const k=e.key.toLowerCase();if('wasdijkl'.includes(k)&&k.length===1){e.preventDefault();this.panKeys.add(k)}else if(k==='r'&&!e.repeat){e.preventDefault();this.resetPan()}});
  window.addEventListener('keyup',e=>this.panKeys.delete(e.key.toLowerCase()));
  const clear=()=>{this.panKeys.clear();this.panTime=0};window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
 }
 cameraMoved(){return this.pan.lengthSq()>.3||Math.abs(this.yawOffset)>.003||Math.abs(this.pitchOffset)>.003}
 resetPan(){this.pan.set(0,0,0);this.yawOffset=0;this.pitchOffset=0;this.view='auto';this.camSig='';this.panDirty=true;this.reflectDirty=true;return this.view}
 updateCamera(S,t){
  const narrow=this.width<650,portrait=this.width/this.height<.83,live=S.phase==='run',crew=S.tool==='crew';const liveView=live&&!crew;const mode=this.view;
  let az=portrait?1.42:narrow?1.03:.78,elev=portrait?.86:narrow?.64:.47;
  this.scene.fog.density=portrait?.00135:narrow?.0019:.0026;
  if(liveView){elev-=portrait?.05:.10;az-=portrait?.02:.035}if(mode==='scenic'){elev-=portrait?.07:.15;az+=.14}
  const signature=[this.width,this.height,liveView,mode].join('|');if(signature!==this.camSig){this.camSig=signature;
   const target=V3(0,3.0,0),dir=V3(Math.sin(az)*Math.cos(elev),Math.sin(elev),Math.cos(az)*Math.cos(elev));
   const safeW=portrait?.91:.90,safeH=portrait?.54:narrow?.59:.69;
   let dist=122;
   // Fit actual landmark/edge positions into safe display bounds; an entire genuine town remains pickable.
   const corners=[point(-.35,-.35),point(8.35,-.35),point(-.35,6.35),point(8.35,6.35),point(2,1,8),point(7,1,8),point(7,4,8)];
   for(let n=0;n<30;n++){this.camera.position.copy(dir).multiplyScalar(dist).add(target);this.camera.lookAt(target);this.camera.updateMatrixWorld(true);let xmin=9,xmax=-9,ymin=9,ymax=-9;for(let p of corners){let q=p.clone().project(this.camera);xmin=Math.min(xmin,q.x);xmax=Math.max(xmax,q.x);ymin=Math.min(ymin,q.y);ymax=Math.max(ymax,q.y)}let sx=(xmax-xmin)/(safeW*2),sy=(ymax-ymin)/(safeH*2),scale=Math.max(sx,sy);if(scale<1.009&&scale>.96)break;dist*=clamp(scale,.78,1.22)}
   this.baseCamTarget=target;this.baseCamPosition=dir.multiplyScalar(dist).add(target);this.baseAz=az;this.baseElev=elev;this.baseDist=dist;this.panDirty=true;this.reflectDirty=true;
  }
  const dt=clamp(this.panTime?t-this.panTime:0,0,.075);this.panTime=t;
  if(document.querySelector('dialog[open]'))this.panKeys.clear();
  const yaw=Number(this.panKeys.has('j'))-Number(this.panKeys.has('l')),pitch=Number(this.panKeys.has('k'))-Number(this.panKeys.has('i'));
  if((yaw||pitch)&&dt){this.yawOffset=clamp(this.yawOffset+yaw*dt*.74,-.68,.68);this.pitchOffset=clamp(this.pitchOffset+pitch*dt*.47,Math.max(-.28,.24-this.baseElev),Math.min(.28,1.18-this.baseElev));this.panDirty=true}
  const viewAz=this.baseAz+this.yawOffset,viewElev=clamp(this.baseElev+this.pitchOffset,.24,1.18);
  let x=Number(this.panKeys.has('d'))-Number(this.panKeys.has('a')),z=Number(this.panKeys.has('w'))-Number(this.panKeys.has('s'));
  if((x||z)&&dt){const f=V3(-Math.sin(viewAz),0,-Math.cos(viewAz)),right=V3(-f.z,0,f.x),move=right.multiplyScalar(x).addScaledVector(f,z).normalize();this.pan.addScaledVector(move,dt*32);this.pan.x=clamp(this.pan.x,-36,36);this.pan.z=clamp(this.pan.z,-31,31);this.panDirty=true}
  if(this.panDirty){this.camTarget=this.baseCamTarget.clone().add(this.pan);const dir=V3(Math.sin(viewAz)*Math.cos(viewElev),Math.sin(viewElev),Math.cos(viewAz)*Math.cos(viewElev));this.camPosition=dir.multiplyScalar(this.baseDist).add(this.camTarget);this.camera.position.copy(this.camPosition);this.camera.lookAt(this.camTarget);this.camera.updateMatrixWorld(true);this.panDirty=false;this.reflectDirty=true;
    const b=document.getElementById('viewBtn');if(b)b.textContent=this.cameraMoved()?'Reset view':this.view==='scenic'?'View: cinematic':'View: wide';
  }
 }
 changeTheme(mode){if(this.theme===mode)return;this.theme=mode;
  const v=mode==='water'?{fog:0xb1c4bb,top:0x7194a2,hor:0xd4ded1,cloud:0xc1d0d0,sky:0xb5d3cf,sun:0xffe9c8,hemi:0xd6e7e2,power:2.42}:mode==='fire'?{fog:0xc1ab96,top:0x9b8278,hor:0xe8cbbb,cloud:0xcdb5a6,sky:0xd7c6aa,sun:0xffd0a0,hemi:0xe8d3bd,power:2.23}:{fog:0xb6b7c6,top:0x79869f,hor:0xcbd2d8,cloud:0xbcbfcc,sky:0xbcccd6,sun:0xe4e5ff,hemi:0xcad6e8,power:2.12};
  this.scene.background.setHex(v.fog);this.scene.fog.color.setHex(v.fog);const sky=this.sky.material.uniforms;sky.top.value.setHex(v.top);sky.horizon.value.setHex(v.hor);sky.cloud.value.setHex(v.cloud);this.sun.color.setHex(v.sun);this.sun.intensity=v.power;this.hemi.color.setHex(v.hemi);this.riverMaterial.uniforms.skyColor.value.setHex(v.sky);this.renderer.shadowMap.needsUpdate=true;this.reflectDirty=true
 }
 refreshReflection(){if(this.width<430&&this.frameNo%45!==1)return;
  const cam=this.camera,rc=this.reflectCam,look=this.camTarget||V3(0,2,0);rc.aspect=cam.aspect;rc.fov=cam.fov;rc.near=.3;rc.far=800;rc.updateProjectionMatrix();rc.position.set(cam.position.x,2*riverY-cam.position.y,cam.position.z);rc.up.set(0,-1,0);rc.lookAt(look.x,2*riverY-look.y,look.z);rc.updateMatrixWorld(true);
  this.reflectMatrix.multiplyMatrices(rc.projectionMatrix,rc.matrixWorldInverse);
  this.river.visible=false;this.hazardGroup.visible=false;this.fxGroup.visible=false;const old=this.renderer.getRenderTarget();this.renderer.setRenderTarget(this.reflectTarget);this.renderer.clear();this.renderer.render(this.scene,rc);this.renderer.setRenderTarget(old);this.river.visible=true;this.hazardGroup.visible=true;this.fxGroup.visible=true;this.riverMaterial.uniforms.reflectOn.value=1;this.reflectDirty=false;
 }
 markerMat(color,opacity=.8){const k=color+':'+opacity;if(!this.markerMaterials[k])this.markerMaterials[k]=new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});return this.markerMaterials[k]}
 clearMarkers(){while(this.markGroup.children.length){let o=this.markGroup.children[0];this.markGroup.remove(o);disposeObject(o)}}
 markRing(x,y,r,color,opacity=.8,w=.23,lift=.16){const [xx,zz]=coords(x,y);let o=new THREE.Mesh(ringGeom(xx,zz,r,w,lift),this.markerMat(color,opacity));o.renderOrder=2;this.markGroup.add(o);return o}
 markerArrow(a,b,color){const dir=b.clone().sub(a);dir.y=0;dir.normalize();const p=a.clone().lerp(b,.62),right=V3(-dir.z,0,dir.x),tip=p.clone().addScaledVector(dir,1.5),back=p.clone().addScaledVector(dir,-1);const pts=[tip,back.clone().addScaledVector(right,.75),back.clone().addScaledVector(right,-.75)];const g=new THREE.BufferGeometry(),pos=[];for(let q of pts){pos.push(q.x,heightAt(q.x,q.z)+.18,q.z)}g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex([0,1,2]);g.computeVertexNormals();let o=new THREE.Mesh(g,this.markerMat(color,.8));this.markGroup.add(o)}
 updateMarkers(S,cfg,wakes){let upcoming=[];if(S.mode==='water'&&S.phase==='run'&&S.tool==='crew'&&S.sim)for(const u of S.sim.units)if(!u.finished)for(const p of u.route.slice(u.idx+1))upcoming.push(key(...p));
  const sig=[S.mode,S.wave,S.phase,S.tool,S.selected,S.recommend?.k,[...S.paths].join('|'),upcoming.join('|')].join(':');if(sig===this.lastMarks)return;this.lastMarks=sig;this.clearMarkers();const color=S.mode==='water'?0x96d3cc:S.mode==='fire'?0xdcb481:0xc2bdd8;
  if(S.phase==='plan'){const all=[...cfg.w[S.wave].map(r=>r.p),...(S.mode==='wind'?Object.values(wakes||{}):[])];
   for(const r of all){let points=r.map(p=>point(...p));let o=new THREE.Mesh(ribbon(points,.52,.15),this.markerMat(color,.65));o.renderOrder=1;this.markGroup.add(o);for(let j=1;j<points.length;j+=2)this.markerArrow(points[j-1],points[j],color)}
   for(let k of S.paths){let [x,y]=k.split(',').map(Number),lm=landmarkDefs.some(l=>l.x===x&&l.y===y),legal=(!S.defs[k]&&((S.tool==='shelter')===lm));if(legal)this.markRing(x,y,1.15,color,.6,.15,.17)}
   if(S.recommend){let [x,y]=S.recommend.k.split(',').map(Number);this.markRing(x,y,2.3,0xf9d68a,.96,.36,.18);this.markRing(x,y,1.62,0xffeac1,.95,.12,.20);this.recommendPos=point(x,y,2.7)}else this.recommendPos=null;
  }else if(S.phase==='run'&&S.tool==='crew'){for(let k of new Set(S.mode==='water'?upcoming:[...S.paths])){let [x,y]=k.split(',').map(Number);this.markRing(x,y,2.05,0xf4d395,.91,.30,.20)}this.recommendPos=null}else this.recommendPos=null;
  if(S.selected){let [x,y]=S.selected.split(',').map(Number);this.markRing(x,y,2.1,0xffedbc,.88,.17,.20)}
 }
 workDirection(k,S,cfg){for(const r of cfg.w[S.wave]){let i=r.p.findIndex(p=>key(...p)===k);if(i>=0){let a=r.p[Math.max(0,i-1)],b=r.p[Math.min(r.p.length-1,i+1)];return Math.atan2(b[0]-a[0],b[1]-a[1])}}return 0}
 makeWork(d,mode){const g=new THREE.Group(),level=d.level||1;
  if(d.type==='shelter'){
   const roof=new THREE.MeshStandardMaterial({color:0xc7b795,roughness:.95,side:THREE.DoubleSide});box(g,M.light,0,.22,0,4.8,.44,4.3);
   const geo=new THREE.BufferGeometry(),p=[-2.4,.55,-2.0,2.4,.55,-2.0,0,2.7,-2.0,-2.4,.55,2.0,2.4,.55,2.0,0,2.7,2.0];geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setIndex([0,1,2,3,5,4,0,2,5,0,5,3,1,4,5,1,5,2]);geo.computeVertexNormals();const o=new THREE.Mesh(geo,roof);o.castShadow=true;g.add(o);box(g,M.dark,0,.95,2.02,1.9,1.3,.04);
   for(let i of [-1,1]){segment(g,V3(i*2.7,.03,-2.3),V3(i*1.5,1.4,-1.7),.035,M.dark);segment(g,V3(i*2.7,.03,2.3),V3(i*1.5,1.4,1.7),.035,M.dark)}
  }else if(mode==='water'&&d.type==='special'){
   // Retention basin: real retaining walls and a reflective inset, with outlet/pump hardware.
   const ring=new THREE.Mesh(new THREE.TorusGeometry(2.45,.18,8,42),M.metal);ring.rotation.x=Math.PI/2;ring.position.y=.27;ring.castShadow=true;g.add(ring);
   const basin=mesh(new THREE.CylinderGeometry(2.35,2.52,.28,36),M.sand,g,0,.14,0);const wat=mesh(new THREE.CircleGeometry(2.32,40),M.water,g,0,.29,0);wat.rotation.x=-Math.PI/2;cyl(g,M.metal,2.0,.55,.55,.19,.8);box(g,M.dark,1.85,.55,.5,.64,.7,.7);for(let i=0;i<3;i++)box(g,M.timber,-2.4+i*.32,.20,0,.21,.35,1.2)
  }else if(mode==='fire'&&d.type==='special'){
   box(g,M.metal,0,.3,0,1.2,.6,1.1);cyl(g,M.metal,0,1.3,0,.14,2.0);cyl(g,M.orange,0,2.35,0,.22,.2);for(let i=0;i<3;i++){let a=i*Math.PI*2/3;segment(g,V3(0,2.35,0),V3(Math.cos(a)*1.3,2.2,Math.sin(a)*1.3),.06,M.metal)}
  }else if(mode==='fire'){
   box(g,M.soil,0,.04,0,7,.08,2.3);for(let i=0;i<6;i++){box(g,M.sand,-3+i*1.2,.15,.96,.8,.3,.32)}
  }else if(mode==='wind'){
   let h=d.type==='special'?2.9:1.65,len=6.3;for(let x=-3;x<=3;x+=1.5){box(g,M.timber,x,h*.52,0,.13,h,.17);segment(g,V3(x,0,.7),V3(x,h*.65,0),.075,M.timber)}
   for(let y=.25;y<h;y+=.31)box(g,M.timber,0,y,0,len,.13,.10);
   if(d.type==='special')for(let j=0;j<3;j++){let t=this.kit?.tree(910+j)||makeDistantTree(920+j);t.scale.setScalar(.42);t.position.set(-2.3+j*2.3,0,-1.1);g.add(t)}
  }else{
   // Sandbags, weathered timber and braced posts physically block a route.
   const rows=level+1,len=6.4;for(let y=0;y<rows;y++)for(let j=0;j<8;j++){const offset=(y%2?.23:0);ball(g,M.sand,-3.15+j*.83+offset,.23+y*.38,0,.52,.25,.49)}
   for(let x of [-3.2,0,3.2]){box(g,M.timber,x,.65,.55,.14,1.3,.18);segment(g,V3(x,0,1.25),V3(x,1.2,.56),.1,M.timber)}
  }
  const flag=new THREE.MeshStandardMaterial({color:0xeac784,emissive:0x987038,emissiveIntensity:.16});box(g,M.dark,-2.6,.9,-1.0,.055,1.8,.055);box(g,flag,-2.23,1.69,-1,.72,.32,.035);return g;
 }
 updateWorks(S,cfg){const sig=S.mode+':'+S.wave+':'+JSON.stringify(S.defs)+':'+JSON.stringify(S.sim?.crew||{});if(sig===this.lastWork)return;this.lastWork=sig;const active=new Set();
  for(let [k,d]of Object.entries(S.defs)){const id='work:'+k,ds=[S.mode,d.type,d.level,d.charges].join(':');active.add(id);const prev=this.works.get(id);
   if(prev?.sig===ds)continue;if(prev){this.workGroup.remove(prev.g);disposeObject(prev.g)}
   const [x,y]=k.split(',').map(Number),p=point(x,y),g=this.makeWork(d,S.mode);g.position.copy(p);g.rotation.y=this.workDirection(k,S,cfg);g.userData.work=k;this.workGroup.add(g);this.works.set(id,{g,sig:ds})}
  for(let k of Object.keys(S.sim?.crew||{})){const id='crew:'+k;active.add(id);if(this.works.has(id))continue;const p=point(...k.split(',').map(Number)),g=this.makeCrew();g.position.copy(p);this.workGroup.add(g);this.works.set(id,{g,sig:'crew'})}
  for(let [id,item]of this.works)if(!active.has(id)){this.workGroup.remove(item.g);disposeObject(item.g);this.works.delete(id)}this.renderer.shadowMap.needsUpdate=true
 }
 makeCrew(){const g=new THREE.Group();box(g,M.orange,0,.38,0,1.6,.68,.87);for(let side of [-1,1])cyl(g,M.dark,side*.68,.25,0,.33,.18);segment(g,V3(.4,.59,0),V3(1.8,.42,-1.1),.08,M.dark);
  for(let j=0;j<2;j++){const x=-1.3+j*2.6,z=.7;ball(g,M.orange,x,1.03,z,.28,.5,.22);ball(g,M.light,x,1.60,z,.20,.23,.20);ball(g,M.orange,x,1.77,z,.25,.13,.25);segment(g,V3(x-.12,.67,z),V3(x-.20,.05,z+.06),.105,M.dark);segment(g,V3(x+.12,.67,z),V3(x+.20,.05,z-.06),.105,M.dark);segment(g,V3(x+.18,1.25,z),V3(x+.6,.9,z-.1),.09,M.orange)}return g
 }
 routeGeometry(points,radius,height){const ps=sampled(points,1.9),positions=[],uv=[],indices=[];let len=0,N=8;for(let i=0;i<ps.length;i++){let p=ps[i],a=ps[Math.max(0,i-1)],b=ps[Math.min(ps.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz)||1;if(i)len+=p.distanceTo(ps[i-1]);const taper=.74+.26*i/Math.max(1,ps.length-1);for(let j=0;j<=N;j++){let f=j/N,q=f*2-1,x=p.x+dz/n*q*radius*taper,z=p.z-dx/n*q*radius*taper,raise=Math.sqrt(Math.max(0,1-q*q))*height*taper;positions.push(x,heightAt(x,z)+.13+raise,z);uv.push(len/6,f)}if(i)for(let j=0;j<N;j++){let k=i*(N+1)+j;indices.push(k-(N+1),k,k-(N+1)+1,k,k+1,k-(N+1)+1)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
 }
 hazard(id,name){let d=this.hazards.get(id);if(d)return d;
  // Original illustrated cutouts become deformable camera-facing sheets with independent local motion.
  const geo=new THREE.PlaneGeometry(1,1,30,22),mat=new THREE.MeshBasicMaterial({map:spriteMap(name),transparent:true,alphaTest:.023,depthWrite:false,depthTest:true,side:THREE.DoubleSide,fog:true});
  geo.translate(0,.38,0);const origin=geo.attributes.position.array.slice();let o=new THREE.Mesh(geo,mat);o.renderOrder=4;o.frustumCulled=false;this.hazardGroup.add(o);d={id,o,origin,body:null,name};
  if(id.startsWith('water-')||id.startsWith('wind-')||id.startsWith('fire-')){const n=id==='water-root'?70:26,geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));const pm=new THREE.PointsMaterial({size:id.startsWith('fire-')?.7:.48,color:id.startsWith('fire-')?0xffb257:id.startsWith('wind-')?0xd4dde0:0xe5fbf9,transparent:true,opacity:.72,depthWrite:false,sizeAttenuation:true,blending:id.startsWith('fire-')?THREE.AdditiveBlending:THREE.NormalBlending});d.trail=new THREE.Points(geometry,pm);d.trail.frustumCulled=false;d.trail.renderOrder=6;this.hazardGroup.add(d.trail)}
if(id.startsWith('water-')){let mat=new THREE.MeshBasicMaterial({map:this.contactMap,transparent:true,depthWrite:false,opacity:.82,side:THREE.DoubleSide});d.contact=new THREE.Mesh(new THREE.PlaneGeometry(1,1),mat);d.contact.rotation.x=-Math.PI/2;this.hazardGroup.add(d.contact)}else if(id.startsWith('fire-')){let mat=new THREE.SpriteMaterial({map:this.fireGlowMap,transparent:true,opacity:.74,blending:THREE.AdditiveBlending,depthWrite:false,color:0xffffff});d.glow=new THREE.Sprite(mat);d.glow.renderOrder=3;this.hazardGroup.add(d.glow)}this.hazards.set(id,d);return d}
 clearHazards(active=new Set()){for(let [id,h]of this.hazards)if(!active.has(id)){this.hazardGroup.remove(h.o);h.o.material.dispose();h.o.geometry.dispose();if(h.trail){this.hazardGroup.remove(h.trail);h.trail.geometry.dispose();h.trail.material.dispose()}if(h.contact){this.hazardGroup.remove(h.contact);h.contact.geometry.dispose();h.contact.material.dispose()}if(h.glow){this.hazardGroup.remove(h.glow);h.glow.material.dispose()}if(h.body){this.hazardGroup.remove(h.body);h.body.geometry.dispose()}this.hazards.delete(id)}}
 animateArt(d,time,kind,pressure=1){
  const o=d.o,pos=o.geometry.attributes.position,phase=time+(Number(d.id.split('-').pop())||0)*.21,rot=o.material.rotation||0; o.quaternion.copy(this.camera.quaternion);o.rotateZ(rot);
  for(let i=0;i<pos.count;i++){let x=d.origin[i*3],y=d.origin[i*3+1],z=0,a=(y+.12),edge=Math.pow(Math.abs(x)*2,1.45);
   if(kind==='water'){x+=.045*Math.sin(a*9-phase*3.4)*edge+.018*Math.sin(a*17+phase*4);y+=.055*Math.sin(x*11-phase*3.0)*Math.max(0,a)*(.4+edge);z=.08*Math.sin(x*9+a*4-phase*2.5)*edge}
   else if(kind==='moth'){const flap=Math.sin(phase*12);x*=1-.22*edge*(.5+.5*flap);z=.42*flap*edge;y+=.10*Math.cos(phase*12)*edge}
   else if(kind==='hound'){const stride=Math.sin(phase*12+x*12);x+=.035*stride*Math.max(0,.40-a);y+=.065*stride*Math.max(0,1-a);y+=.017*Math.sin(phase*9)}
   else if(kind==='fire'){x+=.045*Math.sin(phase*7+a*11)*Math.max(.15,a);y+=.045*Math.sin(phase*6+x*16)*Math.max(.15,a)}
   else {x+=.065*Math.sin(phase*4+a*9)*edge;y+=.075*Math.sin(phase*3+x*9)*edge;z=.12*Math.sin(phase*2+a*8)*edge}
   pos.setXYZ(i,x,y,z)
  }pos.needsUpdate=true;
  if(d.trail){const arr=d.trail.geometry.attributes.position,p=o.position,w=o.scale.x,h=o.scale.y;for(let j=0;j<arr.count;j++){let v=(hash(j,87)+phase*(kind==='water'?.72:kind==='wind'?.33:.84))%1;let angle=j*2.399+phase*(kind==='wind'?3.9:.8);let xx,yy,zz;if(kind==='water'){const r=w*(.13+v*.40);xx=p.x+Math.cos(angle)*r;zz=p.z+Math.sin(angle)*r;yy=heightAt(xx,zz)+Math.sin(Math.PI*v)*(1.3+pressure*.30+hash(j,9)*1.5)+.25;}else if(kind==='wind'){const r=w*(.21+v*.41);xx=p.x+Math.cos(angle)*r;zz=p.z+Math.sin(angle)*r*.72;yy=heightAt(xx,zz)+1+v*h*.8;}else{xx=p.x+Math.sin(angle)*w*(.12+v*.30)-v*2.9;zz=p.z+Math.cos(angle)*w*(.13+v*.21);yy=p.y+.45+v*h*.87;}arr.setXYZ(j,xx,yy,zz)}arr.needsUpdate=true;d.trail.material.opacity=.48+Math.min(pressure,12)*.022}
 }
 routeVisual(u,sim,interp,motion){let idx=clamp(u.idx,0,u.route.length-1),start=point(...u.route[0]),next=point(...u.route[Math.min(1,u.route.length-1)]),inlet=start.clone().add(start.clone().sub(next).multiplyScalar(1.33));inlet.y=heightAt(inlet.x,inlet.z);const prev=u.idx<0?inlet:point(...u.route[idx]),dest=u.idx<0?start:u.finished?prev:point(...u.route[Math.min(idx+1,u.route.length-1)]),f=!motion||u.finished||u.idx<0&&sim.tick<u.start-1?0:interp,head=prev.clone().lerp(dest,f);head.y=heightAt(head.x,head.z);
  const points=[inlet];if(u.idx>=0)for(let tile of u.route.slice(0,idx+1))points.push(point(...tile));points.push(head);if(points.length<2)points.push(head.clone().add(V3(.01,0,.01)));
  const since=Math.max(0,sim.tick-(u.reachedTick??sim.tick)+interp),q=u.idx<0?u.base:u.finished?Math.max(u.pressure,(u.beforePressure||u.base)*(1-clamp(since/2.2,0,1))):u.pressure+Math.max(0,(u.beforePressure??u.pressure)-u.pressure)*(1-interp);
  return {head,points,inlet,start,q:Math.max(0,q),fade:u.finished?.16+.84*(1-clamp(since/2.6,0,1)):1};
 }
 renderHazards(S,cfg,t,interp){
  const active=new Set(),sim=S.sim;if(S.phase!=='run'||!sim){this.clearHazards(active);this.metrics.flood=null;this.metrics.hazardDetails=[];if(this.flameLight)this.flameLight.intensity=0;return}
  const time=S.motion?t:sim.tick*.2;
  if(S.mode==='water'){
   this.flameLight.intensity=0;this.metrics.hazardDetails=[];let all=sim.units.filter(u=>u.type==='water'),rs=all.map(u=>({u,...this.routeVisual(u,sim,interp,S.motion)})),strength=rs.reduce((a,r)=>a+r.q,0),root=rs[0];if(root){
    const id='water-root',b=this.hazard(id,'deluge-sprite-mass');active.add(id);const w=29+Math.min(24,strength*1.05)+S.wave*4,h=w*.61;const p=root.inlet.clone().lerp(root.start,.38);b.o.position.set(p.x,heightAt(p.x,p.z)+h*.08,p.z);b.o.scale.set(w*(1+Math.sin(time*1.35)*.025),h*(1+Math.sin(time*1.8)*.04),1);b.o.material.opacity=.98;b.o.material.rotation=Math.sin(time*.6)*.014;b.o.renderOrder=4;if(b.contact){b.contact.position.set(p.x,heightAt(p.x,p.z)+.20,p.z);b.contact.scale.set(w*.74,h*.72,1)}this.animateArt(b,time,'water',strength);
   }
   const heads=[];for(let r of rs){const id='water-'+r.u.id,b=this.hazard(id,'deluge-sprite-lobe');active.add(id);const width=4.6+r.q*1.1+S.wave*1.0,height=2.8+r.q*.72+S.wave*.65;
    b.o.position.set(r.head.x,r.head.y+.18,r.head.z);b.o.scale.set((width*1.8)*(1+.035*Math.sin(time*2+r.u.id)),(height*1.65)*(1+.055*Math.cos(time*2.6+r.u.id)),1);b.o.material.opacity=r.fade;b.o.material.rotation=Math.sin(time*1.2+r.u.id)*.035;b.o.renderOrder=5;if(b.contact){b.contact.position.set(r.head.x,r.head.y+.13,r.head.z);b.contact.scale.set(width*1.6,width*1.2,1);b.contact.material.opacity=.78*r.fade}
    if(b.body){this.hazardGroup.remove(b.body);b.body.geometry.dispose()}
    const g=this.routeGeometry(r.points,width*.52*r.fade,height*.45*r.fade);b.body=new THREE.Mesh(g,this.floodMat);b.body.renderOrder=3;this.hazardGroup.add(b.body);this.animateArt(b,time,'water',r.q);
    heads.push({id:r.u.id,x:Math.round(r.head.x*100)/100,z:Math.round(r.head.z*100)/100,pressure:Math.round(r.q*10)/10,width:Math.round(width*100)/100})
   }
   this.floodMat.uniforms.time.value=time;this.metrics.flood={animatedVertices:713,tick:sim.tick,connected:rs.length,strength:Math.round(strength*10)/10,heads,artReady:!!(spriteMap('deluge-sprite-mass').image?.complete&&spriteMap('deluge-sprite-lobe').image?.complete),textureReady:!!this.floodTex.image?.complete,atlasReady:!!(spriteMap('deluge-sprite-mass').image?.complete&&spriteMap('deluge-sprite-lobe').image?.complete)};
  }else{
   this.metrics.flood=null;let details=[],lightPlaced=false;this.flameLight.intensity=0;
   for(const u of sim.units){if(u.idx<0||u.finished)continue;const r=this.routeVisual(u,sim,interp,S.motion),id=S.mode+'-'+u.id;
    if(S.mode==='fire'){
     const giant=['colossus','stampede','winged'].includes(u.type),wing=['moth','winged'].includes(u.type);
     const asset='fire-'+(u.type==='colossus'?'colossus':wing?'moth':u.type==='hound'||u.type==='stampede'?'hound':'imp'),b=this.hazard(id,asset);active.add(id);const h=(giant?9.0:4.25)+u.pressure*.32,w=h*(wing?1.55:u.type==='hound'||u.type==='stampede'?1.62:.91);const bob=wing?2.8+.65*Math.sin(time*3+u.id):S.motion?.28*Math.sin(time*7+u.id):0;b.o.position.set(r.head.x+(u.id%3-1)*1.15,r.head.y+bob,r.head.z+(u.id%4-1.5)*.8);b.o.scale.set(w,h,1);b.o.material.opacity=1;b.o.material.rotation=Math.sin(time*2+u.id)*.045;b.o.renderOrder=5;if(b.glow){b.glow.position.copy(b.o.position);b.glow.position.y+=h*.40;b.glow.scale.set(w*1.6,h*1.5,1);b.glow.material.opacity=.63+.20*Math.sin(time*4+u.id)}if(!lightPlaced){this.flameLight.position.copy(b.o.position);this.flameLight.position.y+=h*.40;this.flameLight.intensity=giant?14:7;lightPlaced=true}this.animateArt(b,time,wing?'moth':u.type==='hound'||u.type==='stampede'?'hound':'fire',u.pressure);details.push({id:u.id,type:u.type,x:Math.round(r.head.x*10)/10,z:Math.round(r.head.z*10)/10,height:h,artReady:!!b.o.material.map.image?.complete,animatedVertices:b.o.geometry.attributes.position.count});
    }else{
     const core=u.type==='gale',b=this.hazard(id,core?'gale-sprite':'gale-eddy');active.add(id);b.o.position.set(r.head.x,r.head.y+(core?1.7:.2),r.head.z);b.o.scale.set(core?35:5,core?12:4,1);b.o.material.opacity=core?.91:.63;b.o.material.rotation=core?Math.sin(time*.55)*.06:time*.35;this.animateArt(b,time,'wind',u.pressure);details.push({id:u.id,type:u.type,x:Math.round(r.head.x*10)/10,z:Math.round(r.head.z*10)/10,height:core?12:4,artReady:!!b.o.material.map.image?.complete,animatedVertices:b.o.geometry.attributes.position.count});
    }
   }
  this.metrics.hazardDetails=details;
  }this.clearHazards(active)
 }
 renderEffects(S,contacts,particles,tstamp){
  const active=new Set();for(let e of [...contacts,...particles]){let age=(tstamp-e.start)/1250;if(age<0||age>1)continue;const id='fx:'+e.start+e.k+e.type,at=point(...e.k.split(',').map(Number));active.add(id);let f=this.fx.get(id);
   if(!f){let g=new THREE.Group(),o=S.mode==='water'?sprite('deluge-sprite-foam'):null;if(o){g.add(o);o.renderOrder=8}const n=14,positions=new Float32Array(n*3),geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));const mat=new THREE.PointsMaterial({color:S.mode==='fire'?0xffb66f:0xe9eee1,size:1.0,transparent:true,opacity:.8,depthWrite:false,sizeAttenuation:true});const ps=new THREE.Points(geo,mat);g.add(ps);g.position.copy(at);this.fxGroup.add(g);f={g,o,ps};this.fx.set(id,f)}
   if(f.o){let s=(.7+age*1.2)*(1+Math.min(5,e.amount||1)*.15);f.o.position.set(0,.35+Math.sin(age*Math.PI)*1.5,0);f.o.scale.set(6.4*s,3.4*s,1);f.o.material.opacity=(1-age)*.9}
   let arr=f.ps.geometry.attributes.position;for(let i=0;i<arr.count;i++){const a=i*2.399+e.start%3,r=(.8+age*4.4)*(1+hash(i,7)*.35);arr.setXYZ(i,Math.cos(a)*r,Math.sin(age*Math.PI)*(1.2+hash(i,9)*2.0),Math.sin(a)*r)}arr.needsUpdate=true;f.ps.material.opacity=(1-age)*.9
  }for(let [id,f]of this.fx)if(!active.has(id)){this.fxGroup.remove(f.g);f.g.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});this.fx.delete(id)}
 }
 updateLabels(S){const w=this.width,h=this.height;
  for(const l of landmarkDefs){const p=point(l.x,l.y,l.kind==='power'?4.1:6.7),q=p.project(this.camera),e=this.labelEls[l.id],hp=S.health[l.id]??0;const x=(q.x*.5+.5)*w,y=(-q.y*.5+.5)*h;e.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-100%)';e.hidden=q.z>1||x<0||x>w||y<0||y>h;e.classList.toggle('lost',hp===0);const risk=S.phase==='plan'&&S.forecast?.hp[l.id]<hp;e.classList.toggle('risk',risk);const pips=e.querySelector('.labelHealth');let tx=hp+'/6'+(risk?' → '+S.forecast.hp[l.id]:'');if(pips.textContent!==tx)pips.textContent=tx}
  const pin=document.getElementById('worldRecommend');if(this.recommendPos&&S.phase==='plan'){const q=this.recommendPos.clone().project(this.camera);pin.hidden=false;pin.style.transform='translate('+Math.round((q.x*.5+.5)*w)+'px,'+Math.round((-q.y*.5+.5)*h)+'px) translate(-50%,-100%)'}else pin.hidden=true;
 }
 pick(clientX,clientY){const r=canvas.getBoundingClientRect();this.ray.setFromCamera(new THREE.Vector2((clientX-r.left)/r.width*2-1,-(clientY-r.top)/r.height*2+1),this.camera);const hit=this.ray.intersectObject(this.terrain,false)[0];if(!hit)return null;let x=Math.round(hit.point.x/10+4),y=Math.round(hit.point.z/10+3);return x>=0&&x<9&&y>=0&&y<7?{x,y}:null}
 projectCell(x,y){const r=canvas.getBoundingClientRect(),q=point(x,y,.12).project(this.camera);return{x:r.left+(q.x*.5+.5)*r.width,y:r.top+(-q.y*.5+.5)*r.height}}
 toggleView(){if(this.cameraMoved())return this.resetPan();this.view=this.view==='auto'?'scenic':'auto';this.camSig='';this.reflectDirty=true;return this.view}
 adjustBudget(){
  // Only the WebGL backing resolution and reflection refresh rate adapt to a sustained slow renderer.
  // DOM HUD, camera projection, route/pressure rules, hit tests and all artwork stay intact.
  if(this.frameNo<12||this.frameNo-this.budgetFrame<45)return;
  let next=this.renderScale;if(this.perfEMA>68)next=Math.max(.63,this.renderScale*.83);
  else if(this.perfEMA<25&&this.frameNo-this.budgetFrame>140)next=Math.min(1,this.renderScale*1.15);
  if(Math.abs(next-this.renderScale)>.04){this.renderScale=next;this.budgetFrame=this.frameNo;this.renderer.setPixelRatio(this.nativeRatio*next);this.renderer.setSize(this.width,this.height,false)}
 }
 render(S,cfg,t,interp,wakes,contacts,particles){if(!this.ready||this.capturePaused)return;const started=performance.now();
  this.lastState=S;this.frameNo++;this.resize();this.adjustBudget();this.changeTheme(S.mode);this.updateCamera(S,t);this.updateMarkers(S,cfg,wakes);this.updateWorks(S,cfg);this.renderHazards(S,cfg,t,interp);this.renderEffects(S,contacts,particles,t*1000);this.updateWeather(S,t);this.updateLabels(S);
  const live=S.phase==='run',surge=live?(S.motion?.5+.5*Math.sin(t*1.17):.5):0;this.sun.intensity=(S.mode==='water'?2.42:S.mode==='fire'?2.23:2.12)*(live?(S.mode==='fire'?.85+.18*surge:.78+.12*surge):1);this.hemi.intensity=live?1.19:1.34;
  this.riverMaterial.uniforms.clock.value=S.motion?t:0;this.riverMaterial.uniforms.motion.value=S.motion?1:0;this.sky.material.uniforms.clock.value=S.motion?t:0;
  if((this.reflectDirty&&(!this.panKeys.size||this.frameNo%(this.renderScale<.85?16:8)===0))||S.motion&&this.frameNo%(this.renderScale<.85?75:37)===0)this.refreshReflection();this.renderer.render(this.scene,this.camera);
  this.perfEMA=this.perfEMA*.93+(performance.now()-started)*.07;this.metrics.drawCalls=this.renderer.info.render.calls;this.metrics.triangles=this.renderer.info.render.triangles;this.metrics.vertexCount=this.terrain.geometry.attributes.position.count;this.metrics.frameMs=Math.round(this.perfEMA);this.metrics.renderScale=this.renderScale;this.metrics.camera={x:Math.round(this.camera.position.x),y:Math.round(this.camera.position.y),z:Math.round(this.camera.position.z),panX:this.pan.x,panZ:this.pan.z,yaw:this.yawOffset,pitch:this.pitchOffset,keys:[...this.panKeys]};this.metrics.works=this.works.size;this.metrics.hazards=this.hazards.size;this.metrics.renderCount=this.frameNo;
 }
 capture(){this.renderer.render(this.scene,this.camera);return canvas.toDataURL('image/png')}
 freezeFrame(){this.capturePaused=true;this.renderer.render(this.scene,this.camera);return canvas.toDataURL('image/png')}
 resumeFrame(){this.capturePaused=false}
 inspect(){return {renderer:'WebGL',isWebGL2:this.renderer.capabilities.isWebGL2,ready:this.ready,terrainVertices:this.terrain.geometry.attributes.position.count,terrainHeight:[heightAt(-40,0),heightAt(20,0),heightAt(80,-65)],riverReflection:this.riverMaterial.uniforms.reflectOn.value,kit:!!this.kit,...this.metrics}}
}
try{window.StormScene=new StormWorld()}catch(e){console.warn('3D landscape unavailable; using the accessible illustrated map.',e);document.body.classList.remove('world-ready');window.StormScene={ready:false,inspect:()=>({renderer:'Canvas fallback',reason:String(e)})}}
