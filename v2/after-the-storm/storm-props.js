/* Original procedural Australian town models. Three.js classic-script API.
   Meshes are batched by material; no third party assets. Ground y=0, metres. */
(function(global){
'use strict';
function create(T){
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const rand=(seed)=>{let s=(seed|0)^0x9e3779b9;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296;};};
const cv=(w,h,fn)=>{let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;};
const material=(c,extra={})=>new T.MeshStandardMaterial({color:c,roughness:.8,...extra});
const matte=material(0x555349), concrete=material(0xb6b0a1), glass=material(0x536463,{metalness:.22,roughness:.23}), honey=material(0xa78b57,{roughness:.42,emissive:0x6c4d24,emissiveIntensity:.35});
const white=material(0xe0d5bd), trim=material(0x756f60), wood=material(0x9c7854), dark=material(0x4a443b), steel=material(0x777e78,{metalness:.55,roughness:.38});
const rusty=material(0x9a5944,{roughness:.68,metalness:.17}), sign=material(0x40665c), stone=material(0x746b55);
const roofm=[material(0x8e928b,{metalness:.4,roughness:.53}),material(0x665e50,{metalness:.27,roughness:.6}),material(0x955e4d,{metalness:.25,roughness:.55}),material(0x878d72,{metalness:.3,roughness:.6})];
new T.TextureLoader().load('assets/corrugated-iron.webp',tex=>{tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(1.15,1);tex.anisotropy=4;for(let m of roofm){m.map=tex;m.bumpMap=tex;m.bumpScale=.018;m.color.lerp(new T.Color(0xc0b5a2),.17);m.needsUpdate=true}});
const siding=[0xc6b99a,0xd4ceac,0xabb4a4,0xc5ad8d,0xa4b7b2,0xd2c7ad].map(c=>material(c));
const barkMap=cv(128,256,(g,w,h)=>{let r=rand(80);g.fillStyle='#8e8773';g.fillRect(0,0,w,h);for(let i=0;i<140;i++){let x=r()*w,y=r()*h,l=5+r()*90,b=.6+r()*4;g.strokeStyle=['#d0c8aa','#756857','#b2ac92','#655b4f','#e2dcc4'][i%5];g.globalAlpha=.2+r()*.45;g.lineWidth=b;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+4,y+l*.3,x-3,y+l*.7,x+2,y+l);g.stroke();}g.globalAlpha=1;});
const bark=material(0xffffff,{map:barkMap});
const leafMap=cv(128,128,(g,w,h)=>{let r=rand(29);g.clearRect(0,0,w,h);for(let i=0;i<28;i++){let x=17+r()*94,y=12+r()*104,a=(r()-.5)*2.4,l=12+r()*23,b=2.4+r()*3;g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(0,-l*.6);g.quadraticCurveTo(-b,-l*.1,-b*.75,l*.16);g.quadraticCurveTo(-b*.15,l*.42,0,l*.62);g.quadraticCurveTo(b*.9,l*.18,b*.65,-l*.12);g.quadraticCurveTo(b*.1,-l*.46,0,-l*.6);g.fillStyle=['#7c946c','#9ba77d','#657f58','#89966d','#a1ad86','#597454'][Math.floor(r()*6)];g.fill();g.strokeStyle='#c2c3a2';g.globalAlpha=.55;g.lineWidth=.57;g.beginPath();g.moveTo(0,-l*.52);g.quadraticCurveTo(-.6,0,0,l*.51);g.stroke();g.restore();}});
const leaves=new T.MeshStandardMaterial({color:0xffffff,map:leafMap,alphaTest:.22,side:T.DoubleSide,roughness:.93,metalness:0,vertexColors:true});
// Dense softly irregular foliage cores remain legible when tiny leaf cutouts mip down.
const crownMap=cv(128,128,(g,w,h)=>{let r=rand(117);g.fillStyle='#c1cab1';g.fillRect(0,0,w,h);for(let i=0;i<1250;i++){let x=r()*w,y=r()*h,a=r()*Math.PI,ww=.7+r()*4.2,hh=.5+r()*1.7;g.save();g.translate(x,y);g.rotate(a);g.globalAlpha=.28+r()*.35;g.fillStyle=['#819671','#9caa8a','#adbca1','#6f8967','#d5d9b9'][i%5];g.beginPath();g.ellipse(0,0,ww,hh,0,0,Math.PI*2);g.fill();g.restore();}});
const crownMaterial=new T.MeshStandardMaterial({color:0xffffff,map:crownMap,vertexColors:true,roughness:.98,metalness:0});
const leafCols=[0xd8e4b6,0xbdcda0,0x97b191,0xc9c9a0,0xc1d1b4,0xb6c2af].map(c=>new T.Color(c));
class Batch {
 constructor(){this.items=new Map();}
 use(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){let q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz));let mx=new T.Matrix4().compose(V(x,y,z),q,V(sx,sy,sz));this.add(g,m,mx);return this;}
 add(g,m,mx){const q=g.index?g.toNonIndexed():g.clone();if(!q.attributes.normal)q.computeVertexNormals();if(mx)q.applyMatrix4(mx);let rec=this.items.get(m);if(!rec){rec={p:[],n:[],uv:[]};this.items.set(m,rec);}const p=q.attributes.position.array,n=q.attributes.normal.array,uv=q.attributes.uv?.array;for(let i=0;i<p.length;i++)rec.p.push(p[i]);for(let i=0;i<n.length;i++)rec.n.push(n[i]);for(let i=0;i<p.length/3*2;i++)rec.uv.push(uv?uv[i]:0);q.dispose();}
 box(m,x,y,z,w,h,d,rx=0,ry=0,rz=0){this.use(new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);}
 cyl(m,a,b,r1,r2,n=7){const d=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);let g=new T.CylinderGeometry(r2,r1,d.length(),n,1);let q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize());this.add(g,m,new T.Matrix4().compose(mid,q,V(1,1,1)));g.dispose();}
 triangle(m,arr,uvs){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(arr.flatMap(v=>[v.x,v.y,v.z]),3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs||arr.flatMap(()=>[0,0]),2));g.computeVertexNormals();this.add(g,m);g.dispose();}
 group(){let group=new T.Group();for(const [m,r] of this.items){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(r.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(r.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(r.uv,2));g.computeBoundingSphere();let mesh=new T.Mesh(g,m);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);}return group;}
}
function roofPanel(b,m,a,c,d,e){ // quadrilateral from eave edge a,c to ridge edge d,e; corrugation modeled, not painted.
 const span=a.distanceTo(c);const count=Math.max(16,Math.round(span/.125));const n=c.clone().sub(a).cross(d.clone().sub(a)).normalize();if(n.y<0)n.negate();
 const P=(u,v)=>a.clone().lerp(c,u).lerp(e.clone().lerp(d,u),v).addScaledVector(n,.025*Math.sin(u*count*Math.PI*2));const points=[],uvs=[];
 for(let i=0;i<count*3;i++){let u=i/(count*3),v=(i+1)/(count*3);let x=P(u,0),y=P(v,0),z=P(v,1),w=P(u,1);const norm=y.clone().sub(x).cross(z.clone().sub(x));if(norm.y>=0){points.push(x,y,z,x,z,w);uvs.push(u,0,v,0,v,1,u,0,v,1,u,1);}else{points.push(x,z,y,x,w,z);uvs.push(u,0,v,1,v,0,u,0,u,1,v,1);}}
 b.triangle(m,points,uvs);
}
function hip(b,m,w,d,y,h){const x=w/2,z=d/2,r=Math.max(.15,x-z+.35);const A=V(-x,y,z),B=V(x,y,z),C=V(x,y,-z),D=V(-x,y,-z),E=V(-r,y+h,0),F=V(r,y+h,0);roofPanel(b,m,A,B,F,E);roofPanel(b,m,C,D,E,F);roofPanel(b,m,B,C,F,F);roofPanel(b,m,D,A,E,E);b.cyl(trim,E,F,.046,.046,6);for(const p of [A,B,C,D])b.cyl(trim,p,p.x<0?E:F,.045,.045,6);b.cyl(trim,A,B,.055,.055,7);b.cyl(trim,B,C,.055,.055,7);b.cyl(trim,C,D,.055,.055,7);b.cyl(trim,D,A,.055,.055,7);}
function frontWindow(b,x,y,z,w=.85,h=1.05,angle=0,isLit=false){ // local front plane faces +z
 const R=(u,v,zz)=>[x+Math.cos(angle)*u+Math.sin(angle)*zz,y+v,z-Math.sin(angle)*u+Math.cos(angle)*zz];
 const box=(m,u,v,zz,ww,hh,dd)=>{let [xx,yy,z2]=R(u,v,zz);b.box(m,xx,yy,z2,ww,hh,dd,0,angle,0);};
 box(trim,0,0,.035,w+.15,h+.14,.11);box(isLit?honey:glass,0,0,.103,w,h,.028);
 box(white,0,h*.5,.126,w+.08,.047,.045);box(white,0,-h*.5,.126,w+.08,.047,.045);box(white,-w*.5,0,.126,.047,h,.045);box(white,w*.5,0,.126,.047,h,.045);box(white,0,0,.135,.042,h,.055);box(white,0,0,.136,w,.035,.052);box(white,0,-h*.58,.19,w+.24,.08,.22);
 // muted dark lintel, shallow awning.
 box(trim,0,h*.63,.11,w+.22,.08,.21);
}
const houseCache=new Map();
function house(kind='home',seed=1){const key=String(kind)+':'+(Math.abs(seed|0)%6);if(houseCache.has(key))return houseCache.get(key).clone(true);
 const r=rand(seed),b=new Batch();kind=(''+kind).toLowerCase();const civic=/(school|clinic|hospital|shelter|hall)/.test(kind),shop=/(shop|store|station)/.test(kind);let w=civic?7.1:5.35+r()*.55,d=civic?5.05:4.2+r()*.75,base=.28,wallH=2.65+(civic?.28:0),top=base+wallH,rm=roofm[Math.floor(r()*roofm.length)],sm=siding[Math.floor(r()*siding.length)];if(/clinic|hospital/.test(kind))sm=siding[1];if(/school/.test(kind))sm=siding[2];b.box(concrete,0,.14,0,w+.3,.28,d+.25);b.box(sm,0,base+wallH/2,0,w,wallH,d);
 // weatherboard raised horizontal seams and corner boards (slender bevels).
 for(let y=base+.16;y<top-.09;y+=.19){b.box(sm,0,y,d/2+.014,w,.025,.034);b.box(sm,0,y,-d/2-.014,w,.025,.034);b.box(sm,w/2+.014,y,0,.034,.025,d);b.box(sm,-w/2-.014,y,0,.034,.025,d);}
 for(let x of [-w/2,w/2])for(let z of [-d/2,d/2])b.box(white,x,base+wallH/2,z,.11,wallH,.11);
 hip(b,rm,w+.64,d+.62,top+.04,1.3+(civic?.13:0));
 const n=civic?3:2;for(let i=0;i<n;i++){let x=-w/2+.92+i*(w-1.84)/(n-1);if(Math.abs(x)<.55)continue;frontWindow(b,x,base+1.52,d/2,.8,1.14,0,r()>.45);frontWindow(b,x,base+1.52,-d/2,.85,1.12,Math.PI,r()>.48);}
 for(let x of [-w/2,w/2])for(let z of [-1,1])frontWindow(b,x,base+1.5,z,.79,1.05,x>0?Math.PI/2:-Math.PI/2,r()>.65);
 b.box(trim,0,base+1.03,d/2+.06,.91,2.06,.13);b.box(wood,0,base+1.03,d/2+.135,.75,1.94,.05);b.box(glass,0,base+1.63,d/2+.169,.42,.53,.03);b.box(white,0,base+1.63,d/2+.198,.035,.53,.025);b.box(steel,.26,base+1.03,d/2+.195,.09,.07,.045);
 // veranda: boards, lean-to corrugated roof, gutters, timber turned posts, rails.
 const vz=d/2+.75,vw=w+.2,vd=1.4; b.box(wood,0,.29,vz,vw,.19,vd);
 for(let j=0;j<Math.floor(vw/.15);j++)b.box(j%3===0?trim:wood,-vw/2+.079+j*.15,.40,vz,.012,.018,vd);
 roofPanel(b,rm,V(-vw/2-.13,top-.47,d/2+1.56),V(vw/2+.13,top-.47,d/2+1.56),V(vw/2+.13,top-.04,d/2-.015),V(-vw/2-.13,top-.04,d/2-.015));
 b.cyl(trim,V(-vw/2-.12,top-.47,d/2+1.56),V(vw/2+.12,top-.47,d/2+1.56),.047,.047,6);
 for(let x of [-vw/2+.16,-1.08,1.08,vw/2-.16]){b.box(white,x,1.32,d/2+1.36,.13,1.92,.13);b.box(trim,x,top-.55,d/2+1.36,.19,.15,.19);b.box(white,x,.48,d/2+1.36,.17,.22,.17);}
 for(let s of [-1,1]){let xx=s*(vw/4+.24),len=vw/2-.88;b.box(white,xx,1,d/2+1.37,len,.075,.09);b.box(white,xx,.53,d/2+1.37,len,.06,.07);for(let j=0;j<Math.floor(len/.23);j++)b.box(white,xx-len/2+.1+j*.23,.765,d/2+1.37,.043,.45,.054);}
 for(let k=0;k<3;k++){b.box(concrete,0,.065+k*.115,d/2+1.85-k*.18,1.15,.12,.58);}
 // Water-tank, chimney and pipe details.
 const tx=w/2-.66,tz=-d/2-.28; b.cyl(steel,V(tx,.08,tz),V(tx,1.5,tz),.6,.6,20);for(let j=0;j<11;j++)b.cyl(steel,V(tx,.15+j*.12,tz),V(tx,.18+j*.12,tz),.615,.615,20);b.cyl(trim,V(tx,1.5,tz),V(tx,1.65,tz),.61,.2,20);b.cyl(white,V(w/2-.18,top+.01,-d/2),V(w/2-.18,.1,-d/2),.035,.035);
 if(!civic){b.box(rusty,-w*.29,top+.75,-.5,.45,1.05,.45);b.box(concrete,-w*.29,top+1.3,-.5,.57,.11,.57);}else{
   b.box(sign,0,top-.14,d/2+.05,1.85,.44,.10);
   const label=/school/.test(kind)?'SCHOOL':/clinic|hospital/.test(kind)?'CLINIC':'COMMUNITY';
   const tex=cv(384,96,(g,w,h)=>{g.fillStyle='#526e60';g.fillRect(0,0,w,h);g.font='bold 32px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f2ebd5';g.fillText(label,w/2,h/2);});
   const labelM=material(0xffffff,{map:tex});b.box(labelM,0,top-.14,d/2+.115,1.8,.43,.035);
 }
 // Garden soil troughs and downspout.
 b.box(stone,-w/2+.65,.15,d/2+1.65,.72,.27,.33);b.box(stone,w/2-.65,.15,d/2+1.65,.72,.27,.33);let grp=b.group();houseCache.set(key,grp);return grp.clone(true);
}
const treeCache=new Map();
function tree(seed=1){let key=Math.abs(seed|0)%9;if(treeCache.has(key))return treeCache.get(key).clone(true);const r=rand(seed*51+2), b=new Batch(), h=5.6+r()*3.15, lean=(r()-.5)*.9, leanZ=(r()-.5)*.8;const stem=[V(0,0,0),V(lean*.22,h*.24,leanZ*.23),V(lean*.58,h*.49,leanZ*.56),V(lean,h*.70,leanZ),V(lean*1.2,h*.85,leanZ*1.1)];let rr=.25+r()*.10;for(let j=0;j<stem.length-1;j++)b.cyl(bark,stem[j],stem[j+1],rr*(1-j*.205),rr*(1-(j+1)*.205),10);
 const cards=[],norm=[],uv=[],colors=[],cp=[],cu=[],cc=[];
 const crownGeo=new T.IcosahedronGeometry(1,1), crownP=crownGeo.attributes.position.array, crownUV=crownGeo.attributes.uv?.array;
 function core(pos,rx,ry,rz,phase){
  // Small overlapping irregular hulls beneath cutouts, not large spherical crowns.
  for(let k=0;k<crownP.length;k+=9){let col=new T.Color(0x708865).lerp(new T.Color(0xb5be9b),.22+r()*.43);for(let j=0;j<3;j++){let p=k+j*3,x=crownP[p],y=crownP[p+1],z=crownP[p+2],noise=1+.13*Math.sin(5.6*x+4.4*z+phase)*Math.cos(6.7*y+phase);cp.push(pos.x+x*rx*noise,pos.y+y*ry*noise,pos.z+z*rz*noise);let u=crownUV?.[(p/3)*2]??.5,v=crownUV?.[(p/3)*2+1]??.5;cu.push(u,v);let c=col.clone().multiplyScalar(.88+.14*(y+1)/2);cc.push(c.r,c.g,c.b);}}}

 function card(pos,sx,sy,rx,ry,rz,c){const q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz));let n=V(0,0,1).applyQuaternion(q);const C=[V(-sx/2,-sy/2,0),V(sx/2,-sy/2,0),V(sx/2,sy/2,0),V(-sx/2,sy/2,0)].map(p=>p.applyQuaternion(q).add(pos));let idx=[0,1,2,0,2,3],tex=[[0,0],[1,0],[1,1],[0,1]];for(let i of idx){cards.push(C[i].x,C[i].y,C[i].z);norm.push(n.x,n.y,n.z);uv.push(...tex[i]);colors.push(c.r,c.g,c.b);}}
 for(let i=0;i<12;i++){let angle=i*2.399+r()*.5, start=stem[Math.min(3,1+Math.floor(r()*3))].clone();start.y=Math.max(start.y,h*.39+r()*.25*h);let radius=(1.0+r()*1.1)*(1-.35*Math.max(0,start.y/h-.57));let end=V(Math.cos(angle)*radius+lean,start.y+h*(.12+r()*.15),Math.sin(angle)*radius+leanZ);end.y=Math.min(end.y,h*.97);let mid=start.clone().lerp(end,.55).add(V(Math.cos(angle-.35)*.2,h*.025,Math.sin(angle-.35)*.2));b.cyl(bark,start,mid,.12,.068,7);b.cyl(bark,mid,end,.068,.022,6);
 for(let j=0;j<5;j++){let a=angle+(j-2)*.57+r()*.2,tip=end.clone().add(V(Math.cos(a)*(.35+r()*.65),.1+r()*.6,Math.sin(a)*(.35+r()*.6)));b.cyl(bark,end.clone().lerp(mid,.2),tip,.036,.009,5);
 // Grey-green mass catches the light at tactical distance. Outer leaf sprays retain fine edges.
 core(tip.clone().add(V(0,-.03,0)),.58+r()*.22,.36+r()*.15,.53+r()*.24,r()*6.28);
 if(j%2===0)core(tip.clone().add(V(Math.cos(a)*.30,.17,Math.sin(a)*.30)),.36+r()*.20,.28+r()*.12,.38+r()*.15,r()*6.28);
 for(let k=0;k<11;k++){let theta=r()*Math.PI*2,phi=Math.acos(2*r()-1),rad=Math.cbrt(r())*.87,pos=tip.clone().add(V(Math.sin(phi)*Math.cos(theta)*rad,Math.cos(phi)*rad*.63,Math.sin(phi)*Math.sin(theta)*rad));card(pos,.58+r()*.48,.73+r()*.38,(r()-.5)*2.4,r()*Math.PI,(r()-.5)*2,leafCols[Math.floor(r()*leafCols.length)]);}}
 }
 // ground roots
 for(let i=0;i<5;i++){let a=i*1.26+r()*.3;b.cyl(bark,V(0,.2,0),V(Math.cos(a)*.54,.02,Math.sin(a)*.54),rr*.36,.028,6);}
 let grp=b.group();let cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(cp,3));cg.setAttribute('uv',new T.Float32BufferAttribute(cu,2));cg.setAttribute('color',new T.Float32BufferAttribute(cc,3));cg.computeVertexNormals();cg.computeBoundingSphere();let cm=new T.Mesh(cg,crownMaterial);cm.castShadow=true;cm.receiveShadow=true;grp.add(cm);crownGeo.dispose();
 let geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(cards,3));geom.setAttribute('normal',new T.Float32BufferAttribute(norm,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeBoundingSphere();let mesh=new T.Mesh(geom,leaves);mesh.castShadow=true;mesh.receiveShadow=true;grp.add(mesh);treeCache.set(key,grp);return grp.clone(true);}
function fence(length=3,seed=1){const b=new Batch();let n=Math.ceil(length/1.7),dx=length/n;for(let i=0;i<=n;i++)b.box(wood,-length/2+i*dx,.52,0,.09,1.04,.10);for(let h of [.28,.53,.77])b.box(dark,0,h,0,length,.032,.035);return b.group();}
function power(seed=1){let b=new Batch(),r=rand(seed),w=5.1,d=4.7;b.box(concrete,0,.13,0,w,.26,d);for(let x of [-1.45,1.45]){b.box(steel,x,.94,0,1.18,1.52,1.35);b.box(trim,x,1.74,0,1.32,.14,1.48);for(let j=0;j<8;j++)b.box(dark,x-.56+j*.16,1,-.72,.07,1.0,.13);for(let z of [-.38,.38]){b.cyl(rusty,V(x,1.8,z),V(x,2.32,z),.075,.075,8);for(let i=0;i<5;i++)b.cyl(rusty,V(x,1.81+i*.10,z),V(x,1.85+i*.10,z),.15,.15,8);}}
 const p=V(0,0,1.6);b.cyl(steel,p,V(0,4.0,1.6),.11,.065,9);b.box(steel,0,3.68,1.6,3.5,.10,.10);for(let x of [-1.35,0,1.35]){b.cyl(rusty,V(x,3.72,1.6),V(x,4.02,1.6),.075,.072,8);b.cyl(dark,V(x,3.98,1.6),V(x*.96,2.33,.38),.017,.017,5);}
 for(let x of [-w/2,w/2])for(let z=-d/2;z<=d/2+.1;z+=1.55)b.box(steel,x,.86,z,.065,1.5,.065);
 for(let z of [-d/2,d/2])for(let x=-w/2;x<=w/2+.1;x+=1.7)b.box(steel,x,.86,z,.065,1.5,.065);
 for(let z of [-d/2,d/2])for(let y of [.34,.68,1.02,1.36])b.box(steel,0,y,z,w,.027,.028);
 for(let x of [-w/2,w/2])for(let y of [.34,.68,1.02,1.36])b.box(steel,x,y,0,.028,.027,d);
 return b.group();}
return {house,tree,fence,power};
}
global.StormProps={create};
})(window);
