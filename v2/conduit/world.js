import * as T from '../after-the-storm/vendor/three.module.min.js';
const P=(x,y,z)=>new T.Vector3(x,y,z);
const C=(hex)=>new T.Color(hex);
function rng(seed){let a=seed;return()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296}}
const random=rng(8017),rand=(a,b)=>a+(b-a)*random();
const points={
 feeder:[[-35,-7],[-30,-6],[-25,-7],[-20,-9],[-14,-8]],
 north:[[-14,-8],[-9,-14],[-2,-17],[9,-17],[17,-14],[24,-9],[34,-8]],
 south:[[-14,-8],[-11,-2],[-10,8],[-5,17],[4,20],[13,20],[20,16],[27,5],[34,-8]],
 grid:[[-23,22],[-13,23],[-6,22],[3,18],[14,11],[25,1],[34,-8]],
 reserve:[[-23,22],[-14,28],[4,28],[19,28],[31,22],[36,10],[34,-8]]
};
const riverX=z=>4+4.8*Math.sin(z*.105)+2.1*Math.cos(z*.19);
function terrainHeight(x,z){
 const d=Math.abs(x-riverX(z));
 const summit=(cx,cz,h,sx,sz)=>h*Math.exp(-(((x-cx)/sx)**2+((z-cz)/sz)**2));
 const plateau=4.22+.33*Math.sin(x*.18+z*.11)+.25*Math.cos(z*.26+x*.15)+summit(-34,-28,3.4,11,6.6)+summit(21,-29,3.9,14,6)+summit(42,25,1.8,5,9);
 const valley= -1.45+.12*Math.sin(z*.29);
 let u=Math.min(1,Math.max(0,(d-3.8)/6.8));u=u*u*(3-2*u);u=u*.54+Math.floor(u*5)/5*.46;
 return valley+(plateau-valley)*u;
}
const lineY=4.95;
function curve(id){return new T.CatmullRomCurve3(points[id].map(([x,z])=>P(x,lineY,z)),false,'catmullrom',.38)}
const curves=Object.fromEntries(Object.keys(points).map(id=>[id,curve(id)]));
const trainRoutes={north:new T.CatmullRomCurve3([...points.feeder,...points.north.slice(1)].map(([x,z])=>P(x,lineY,z)),false,'catmullrom',.38),south:new T.CatmullRomCurve3([...points.feeder,...points.south.slice(1)].map(([x,z])=>P(x,lineY,z)),false,'catmullrom',.38)};
const color={iron:0x2e3431,track:0x7e7060,brass:0xb68a41,wood:0x533b2b,stone:0xab8970,cream:0xe8d0a0,roof:0x9d9684,brick:0x925b46,glass:0xffcc75,leafA:0x57694f,leafB:0x7e835a,leafC:0x394c42,bark:0xc6b6a3,red:0x693a2d,blue:0x80c2dc};
const mat=(col,rough=.8,metal=0)=>new T.MeshStandardMaterial({color:col,roughness:rough,metalness:metal});
const materials={};for(let [k,v] of Object.entries(color))materials[k]=mat(v,k==='glass'?.4:k==='iron'?.48:.83,k==='brass'?.55:k==='iron'?.35:0);
materials.window=new T.MeshStandardMaterial({color:0xffcf86,emissive:0xffa43d,emissiveIntensity:.72,roughness:.7});
materials.power=new T.MeshBasicMaterial({color:0x91daff});
materials.energy=new T.MeshBasicMaterial({color:0xd6f3ff});
materials.railGlow=new T.MeshBasicMaterial({color:0xe4b86a});
materials.dormant=new T.MeshBasicMaterial({color:0xbca394,transparent:true,opacity:.4});
materials.closed=new T.MeshBasicMaterial({color:0xc26b5b});
const boxGeo=new T.BoxGeometry(1,1,1),sphGeo=new T.IcosahedronGeometry(1,1),leafGeo=new T.IcosahedronGeometry(1,2),cylGeo=new T.CylinderGeometry(1,1,1,10),coneGeo=new T.ConeGeometry(1,1,10);
function addMesh(parent,geo,material,x,y,z,sx=1,sy=1,sz=1,shadow=true){const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o}
function box(p,m,x,y,z,sx,sy,sz,shadow=true){return addMesh(p,boxGeo,m,x,y,z,sx,sy,sz,shadow)}
function sphere(p,m,x,y,z,sx,sy,sz,shadow=true){return addMesh(p,sphGeo,m,x,y,z,sx,sy,sz,shadow)}
function rod(p,m,a,b,r=.08){const mid=a.clone().add(b).multiplyScalar(.5),len=a.distanceTo(b),o=addMesh(p,cylGeo,m,mid.x,mid.y,mid.z,r,len,r);o.quaternion.setFromUnitVectors(P(0,1,0),b.clone().sub(a).normalize());return o}
function roof(p,m,x,y,z,w,d,h){
 const geom=new T.BufferGeometry();const v=[-w/2,0,-d/2,w/2,0,-d/2,0,h,-d/2,-w/2,0,d/2,w/2,0,d/2,0,h,d/2];
 geom.setAttribute('position',new T.Float32BufferAttribute(v,3));geom.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,1,2,5,1,5,4,0,1,4,0,4,3]);geom.computeVertexNormals();
 return addMesh(p,geom,m,x,y,z);
}
function house(parent,x,z,w=2.6,d=2.2,h=1.7,opt={}){
 const y=terrainHeight(x,z),g=new T.Group();g.position.set(x,y,z);g.rotation.y=opt.rot||0;parent.add(g);
 box(g,materials.stone,0,.12,0,w+.25,.24,d+.25);
 box(g,opt.wall||materials.cream,0,h*.5+.24,0,w,h,d);
 roof(g,opt.roof||materials.roof,0,h+.18,0,w+.38,d+.36,h*.45);
 // corrugated roof ridge and subtle seam strips
 for(let i=0;i<12;i++){let zz=-d*.49+i*d*.089;for(let sign of [-1,1])rod(g,materials.roof,P(0,h+.22+h*.45,zz),P(sign*(w+.28)*.5,h+.20,zz),.022);}
 rod(g,materials.iron,P(0,h+.22+h*.45,-d*.58),P(0,h+.22+h*.45,d*.58),.075);
 box(g,materials.wood,0,h*.39+.24,d*.505,.5,h*.77,.08);
 for(let q of [-1,1]){
  for(let xx of [-w*.3,w*.3]){box(g,materials.wood,xx,h*.67+.24,q*d*.508,.57,.65,.07,false);box(g,materials.window,xx,h*.67+.24,q*d*.543,.44,.51,.04,false);box(g,materials.wood,xx,h*.67+.24,q*d*.568,.04,.52,.02,false)}
  box(g,materials.wood,q*w*.506,h*.67+.24,0,.07,.65,.68,false);box(g,materials.window,q*w*.536,h*.67+.24,0,.04,.51,.55,false);
 }
 if(opt.verandah){box(g,materials.wood,0,.18,d*.5+.65,w+.4,.22,1.2);let a=box(g,materials.roof,0,h*.87,d*.5+.65,w+.46,.17,1.3);a.rotation.x=.16;for(let xx of [-w*.46,w*.46])rod(g,materials.wood,P(xx,.29,d*.5+1.12),P(xx,h*.83,d*.5+1.12),.066)}
 return g;
}
// Batch repeated static meshes into instanced draw calls; preserves each route's visibility.
function batchMeshes(root){root.updateWorldMatrix(true,true);const inv=root.matrixWorld.clone().invert(),groups=new Map();root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!Array.isArray(o.material)&&!o.material.transparent){let k=[o.geometry.uuid,o.material.uuid,o.castShadow,o.receiveShadow].join(':');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o)}});for(let a of groups.values()){if(a.length<3)continue;let m=new T.InstancedMesh(a[0].geometry,a[0].material,a.length);m.castShadow=a[0].castShadow;m.receiveShadow=a[0].receiveShadow;for(let i=0;i<a.length;i++){m.setMatrixAt(i,inv.clone().multiply(a[i].matrixWorld));a[i].removeFromParent()}root.add(m)}}
function atlasTerrain(scene){
 // Sculpted tabletop slab beneath the actual playable terrain.
 let slab=box(scene,mat(0x5c3d31,.74),0,-3.55,0,93,3.8,64);slab.receiveShadow=true;
 box(scene,mat(0xc29a67),0,-1.8,0,93.3,.27,64.3);
 box(scene,mat(0x36271f),0,-5.52,0,95,.38,66);
 let floor=new T.Mesh(new T.PlaneGeometry(300,260),mat(0x51433c,.9));floor.rotation.x=-Math.PI/2;floor.position.y=-5.75;scene.add(floor);floor.receiveShadow=true;
 let g=new T.PlaneGeometry(92,62,172,118);g.rotateX(-Math.PI/2);
 let a=g.attributes.position,colors=[];
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),z=a.getZ(i),d=Math.abs(x-riverX(z)),y=terrainHeight(x,z);
  a.setY(i,y);
  const soil=d<4.2?C(0x806650):d<8.2?C(0x9c6049):d<10.7?C(0xad7457):C(0x998564);
  if(d>11&&Math.sin(x*.2+z*.17)+Math.cos(z*.3-x*.11)>.8)soil.lerp(C(0x647350),.51);
  if(d>4.5&&d<9.6)soil.lerp(C(0x8c5144),.42*(.5+.5*Math.sin(y*3.3+x*.08)));
  soil.multiplyScalar(rand(.83,1.12));colors.push(soil.r,soil.g,soil.b);
 }
 g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute(colors,3));const texCan=document.createElement('canvas');texCan.width=texCan.height=512;let cx=texCan.getContext('2d');cx.fillStyle='#ddd3be';cx.fillRect(0,0,512,512);for(let i=0;i<14500;i++){let x=rand(0,512),y=rand(0,512),v=Math.floor(rand(140,242));cx.fillStyle='rgba('+v+','+(v-6)+','+(v-13)+','+rand(.07,.3)+')';cx.fillRect(x,y,rand(1,8),rand(.6,2.8))}for(let i=0;i<550;i++){cx.strokeStyle='rgba(78,61,42,'+rand(.025,.13)+')';cx.lineWidth=rand(.4,1.0);let x=rand(0,512),y=rand(0,512);cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+rand(3,12),y+rand(-3,4));cx.stroke()}let tex=new T.CanvasTexture(texCan);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(8,5);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 let terrain=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,map:tex,roughness:.97}));terrain.receiveShadow=true;terrain.castShadow=true;scene.add(terrain);
 // Meandering blue river, layered shallows and animated highlights.
 let rv=[],idx=[];for(let i=0;i<=156;i++){const z=-31+i*62/156,x=riverX(z),w=3.4+.28*Math.sin(z*.43);rv.push(x-w,-.94,z,x+w,-.94,z);if(i<156){let k=i*2;idx.push(k,k+2,k+1,k+1,k+2,k+3)}}
 const waterGeo=new T.BufferGeometry();waterGeo.setAttribute('position',new T.Float32BufferAttribute(rv,3));waterGeo.setIndex(idx);waterGeo.computeVertexNormals();
 const water=new T.Mesh(waterGeo,new T.MeshStandardMaterial({color:0x5b8b99,roughness:.33,metalness:.22,side:T.DoubleSide,transparent:true,opacity:.92}));water.receiveShadow=true;scene.add(water);
 const edges=[];for(let sign of [-1,1]){let e=[];for(let i=0;i<=120;i++){let z=-31+i*62/120;e.push(P(riverX(z)+sign*(3.22+.14*Math.sin(z*.43)),-.88,z))}let l=new T.Line(new T.BufferGeometry().setFromPoints(e),new T.LineBasicMaterial({color:0xa3bbc0,transparent:true,opacity:.66}));scene.add(l);edges.push(l)}
 // Red-rock strata, angular outcrops and small river reflections.
 const rocks=[mat(0x9f6046),mat(0x815346),mat(0xad7758),mat(0xbf8e67)];let rockGeo=new T.DodecahedronGeometry(1,0);
 for(let i=0;i<107;i++){const z=rand(-30,30),sign=random()>.5?1:-1,x=riverX(z)+sign*rand(4.1,10),y=terrainHeight(x,z);let k=rand(.19,1.25),o=addMesh(scene,rockGeo,rocks[i%4],x,y+.15,z,k,rand(.25,.86),k*rand(.6,1.3));o.rotation.set(rand(-.4,.4),rand(0,6.28),rand(-.3,.3))}
 for(let i=0;i<65;i++){let z=rand(-29,29),x=riverX(z)+rand(-2.7,2.7),a=rand(.14,.62);let l=new T.Line(new T.BufferGeometry().setFromPoints([P(x-a,-.86,z-.25),P(x+a,-.86,z+.15)]),new T.LineBasicMaterial({color:0xb7c8bf,transparent:true,opacity:rand(.15,.48)}));scene.add(l);}

 return water;
}
function trees(scene){
 // Individual branching eucalyptus silhouettes, shared canopy geometry and instanced ground scrub.
 const group=new T.Group();scene.add(group);
 let n=0;
 for(let i=0;i<230&&n<91;i++){
  const x=rand(-44,44),z=rand(-29,29);
  if(Math.abs(x-riverX(z))<11)continue;
  if(Math.hypot((x+34)*.8,z+7)<6.5||Math.hypot((x-33)*.8,z+8)<7||Math.hypot(x+23,z-22)<6.7)continue;
  if(Object.values(curves).some(c=>c.getPoints(25).some(p=>Math.hypot(p.x-x,p.z-z)<2.15)))continue;
  n++;let y=terrainHeight(x,z),h=rand(1.8,4.2),s=rand(.7,1.25),a=rand(-.42,.42);
  const base=P(x,y,z),top=P(x+a,y+h,z-a*.7);rod(group,materials.bark,base,top,.12*s);
  for(let j=0;j<3;j++){
   const angle=j*2.094+rand(-.55,.55),k=rand(.5,1.2)*s,end=P(top.x+Math.cos(angle)*k,y+h+rand(-.25,.35),top.z+Math.sin(angle)*k);
   rod(group,materials.bark,base.clone().lerp(top,.56+rand(-.06,.15)),end,.065*s);
   let leaf=addMesh(group,leafGeo,[materials.leafA,materials.leafB,materials.leafC][j],end.x,end.y+.23*s,end.z,rand(.95,1.3)*s,rand(.37,.60)*s,rand(.78,1.23)*s);leaf.rotation.set(rand(-.2,.2),rand(0,4),rand(-.2,.2));
   for(let q=0;q<3;q++){const ang=q*2.09+angle;addMesh(group,leafGeo,materials.leafB,end.x+Math.cos(ang)*.62*s,end.y+.44*s+rand(-.15,.12),end.z+Math.sin(ang)*.52*s,.46*s,.22*s,.52*s);}

  }
 }
 // Sparse grass clumps read as etched flecks, scattered over ground.
 const grassMat=mat(0x877850),g=new T.InstancedMesh(coneGeo,grassMat,340);const dummy=new T.Object3D();let idx=0;
 while(idx<340){let x=rand(-45,45),z=rand(-30,30);if(Math.abs(x-riverX(z))<5)continue;dummy.position.set(x,terrainHeight(x,z)+.09,z);dummy.scale.set(.10,rand(.14,.34),.12);dummy.rotation.set(0,rand(0,6.28),rand(-.2,.2));dummy.updateMatrix();g.setMatrixAt(idx++,dummy.matrix)}g.castShadow=false;g.receiveShadow=true;scene.add(g)
}
function road(parent,xy,width=.68){
 const c=new T.CatmullRomCurve3(xy.map(([x,z])=>P(x,terrainHeight(x,z)+.045,z)));let vv=[],ii=[];
 for(let i=0;i<=55;i++){let p=c.getPointAt(i/55),d=c.getTangentAt(i/55);for(let side of [-1,1]){let x=p.x+d.z*width*side,z=p.z-d.x*width*side;vv.push(x,terrainHeight(x,z)+.055,z)}if(i<55){let k=i*2;ii.push(k,k+1,k+2,k+1,k+3,k+2)}}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vv,3));g.setIndex(ii);g.computeVertexNormals();let m=new T.Mesh(g,new T.MeshStandardMaterial({color:0xa78b67,roughness:.94,side:T.DoubleSide}));m.receiveShadow=true;parent.add(m)
}
function town(scene){
 const g=new T.Group();scene.add(g);
 road(g,[[-44,-13],[-36,-15],[-29,-14],[-24,-13],[-21,-10]],1.1);
 road(g,[[-44,5],[-38,4],[-32,5],[-28,12],[-26,19]],.8);
 road(g,[[24,-19],[32,-21],[40,-20],[43,-15],[43,-6],[39,2],[30,3],[24,1]],1.1);
 road(g,[[31,-21],[31,-14],[31,-5],[30,3]],.65);
 // Wheatvale: cylindrical galvanised grain silos, station, ochre paddocks.
 house(g,-35,-12,5.3,2.8,1.95,{wall:materials.cream,verandah:true});
 for(let i=0;i<3;i++){let x=-40+i*2.4,z=-2.7,y=terrainHeight(x,z);addMesh(g,cylGeo,mat(0x9c9b91,.49,.35),x,y+2,z,.98,4, .98);addMesh(g,coneGeo,materials.roof,x,y+4.38,z,1.13,.8,1.13);for(let yy=.48;yy<4;yy+=.61)addMesh(g,new T.TorusGeometry(1.0,.025,4,24),materials.iron,x,y+yy,z).rotation.x=Math.PI/2;rod(g,materials.iron,P(x-.94,y+.2,z),P(x-.94,y+4,z),.05)}
 // Cargo/loading sheds and ornamental lamp posts.
 for(let x of [-39,-31])house(g,x,1.5,3.8,2.9,1.7,{wall:materials.brick,roof:materials.iron});
 const fieldMat=mat(0xc39952);let field=new T.InstancedMesh(boxGeo,fieldMat,90);let dummy=new T.Object3D();let i=0;
 for(let row=0;row<9;row++){for(let col=0;col<10;col++){let x=-43.5+row*.7,z=8.2+col*.66;dummy.position.set(x,terrainHeight(x,z)+.12,z);dummy.scale.set(.48,.19,.51);dummy.updateMatrix();field.setMatrixAt(i++,dummy.matrix)}}field.receiveShadow=true;g.add(field);
 const fences=[[-44,7.4,-36.5,7.4],[-44,15.6,-36.5,15.6],[-44,7.4,-44,15.6],[-36.5,7.4,-36.5,15.6]];
 for(let [x1,z1,x2,z2] of fences){let len=Math.hypot(x2-x1,z2-z1),nn=Math.ceil(len/1.3);for(let j=0;j<=nn;j++){let q=j/nn,x=x1+(x2-x1)*q,z=z1+(z2-z1)*q,y=terrainHeight(x,z);rod(g,materials.wood,P(x,y,z),P(x,y+.64,z),.055);if(j<nn){let qq=(j+1)/nn,xx=x1+(x2-x1)*qq,zz=z1+(z2-z1)*qq,yy=terrainHeight(xx,zz);for(let ht of [.22,.50])rod(g,materials.wood,P(x,y+ht,z),P(xx,yy+ht,zz),.035)}}}

 // Rivermere: civic hall, terraces, railway platform, water tower and mill.
 house(g,31,-16,5.3,3.3,2.5,{verandah:true,roof:materials.iron});
 house(g,38,-16,3.9,3.5,2.1,{verandah:true,wall:materials.brick});
 house(g,39,-9,3.5,4.1,1.9,{verandah:true});
 house(g,25,-10,3.1,2.9,1.8,{roof:materials.iron,wall:materials.brick,rot:.1});
 house(g,31,-1,4.1,3.4,2.2,{verandah:true,wall:materials.cream});
 house(g,39,-1,3.4,2.7,1.6,{roof:materials.red,verandah:true});
 let x=34,z=-19,y=terrainHeight(x,z);box(g,materials.stone,x,y+2.2,z,1.8,4.4,1.65);roof(g,materials.iron,x,y+4.4,z,2.2,2.1,1.3);box(g,materials.window,x,y+3.6,z+.84,.8,.75,.06);let clock=addMesh(g,new T.CylinderGeometry(.48,.48,.08,24),materials.cream,x,y+4,z+.88);clock.rotation.x=Math.PI/2;
 x=42;z=-20;y=terrainHeight(x,z);for(let xx of [-.68,.68])for(let zz of [-.68,.68])rod(g,materials.wood,P(x+xx,y,z+zz),P(x+xx*.65,y+3.5,z+zz*.65),.08);
 addMesh(g,cylGeo,materials.iron,x,y+3.8,z,1,1.3,1);addMesh(g,coneGeo,materials.roof,x,y+4.65,z,1.12,.5,1.12);
 // Lakeside coal-fired power and tall stacks.
 house(g,-26,20,5,4.3,2.4,{wall:materials.brick,roof:materials.iron});
 house(g,-19,24,4,3,1.8,{wall:materials.cream,roof:materials.roof});
 for(let i=0;i<2;i++){let x=-27+i*1.2,z=18.7,y=terrainHeight(x,z);addMesh(g,new T.CylinderGeometry(.39,.58,5.5,12),materials.brick,x,y+2.75,z);addMesh(g,cylGeo,materials.iron,x,y+5.5,z,.51,.28,.51)}
 // Small rural station platforms aligned along rail.
 for(const [x,z] of [[-34,-7],[34,-8],[-14,-8]])box(g,materials.stone,x,4.72,z+1.12,5,.24,1.5);
 // Warm street lights to reward delivered power.
 const lamps=[];for(const [x,z] of [[-33,-9],[-29,-7],[31,-11],[34,-11],[39,-7],[26,-7],[-23,19],[-17,-7]]){const y=terrainHeight(x,z);rod(g,materials.iron,P(x,y,z),P(x,y+2.4,z),.045);sphere(g,materials.window,x,y+2.44,z,.18,.24,.18);if(x>0){let light=new T.PointLight(0xfeb355,8,6,2);light.position.set(x,y+2.5,z);g.add(light);lamps.push(light)}}
 return lamps;
}
function rail(scene,id){
 const c=curves[id],g=new T.Group();scene.add(g);
 // Ballast, steel rails and individually laid timber sleepers.
 let vv=[],ii=[];for(let i=0;i<=100;i++){const t=i/100,p=c.getPointAt(t),d=c.getTangentAt(t);vv.push(p.x+d.z*.67,p.y-.12,p.z-d.x*.67,p.x-d.z*.67,p.y-.12,p.z+d.x*.67);if(i<100){let k=i*2;ii.push(k,k+1,k+2,k+1,k+3,k+2)}}const bedGeo=new T.BufferGeometry();bedGeo.setAttribute('position',new T.Float32BufferAttribute(vv,3));bedGeo.setIndex(ii);bedGeo.computeVertexNormals();const bed=new T.Mesh(bedGeo,new T.MeshStandardMaterial({color:0x756651,roughness:.98,side:T.DoubleSide}));g.add(bed);bed.receiveShadow=true;
 const tubes=[];for(let side of [-1,1]){const pos=[];for(let i=0;i<=100;i++){let t=i/100,p=c.getPointAt(t),d=c.getTangentAt(t);pos.push(P(p.x+d.z*.24*side,p.y+.11,p.z-d.x*.24*side))}let path=new T.CatmullRomCurve3(pos);let o=new T.Mesh(new T.TubeGeometry(path,120,.075,6,false),materials.brass);g.add(o);tubes.push(o)}
 const count=Math.floor(c.getLength()/.78),ties=new T.InstancedMesh(boxGeo,materials.wood,count);let dummy=new T.Object3D();
 for(let i=0;i<count;i++){let t=(i+.5)/count,p=c.getPointAt(t),d=c.getTangentAt(t);dummy.position.copy(p);dummy.position.y-=.035;dummy.rotation.set(0,Math.atan2(-d.z,d.x),0);dummy.scale.set(.12,.115,1.2);dummy.updateMatrix();ties.setMatrixAt(i,dummy.matrix)}ties.receiveShadow=true;g.add(ties);
 const gleam=new T.Mesh(new T.TubeGeometry(c,100,.075,5,false),materials.railGlow);gleam.position.y=.15;g.add(gleam);
 // Bridges are real trusses with piers to the riverbed and elevated deck.
 if(id!=='feeder'){
  for(let i=0;i<=35;i++){let t=i/35,p=c.getPointAt(t),d=c.getTangentAt(t);if(Math.abs(p.x-riverX(p.z))>9.5)continue;const l=P(p.x-d.z*.65,p.y-.28,p.z+d.x*.65),r=P(p.x+d.z*.65,p.y-.28,p.z-d.x*.65);
   if(i%2===0)for(let v of [l,r]){let ground=terrainHeight(v.x,v.z);rod(g,id==='north'?materials.iron:materials.stone,P(v.x,ground,v.z),v,id==='north'?.095:.19)}
   if(i<35){let q=c.getPointAt((i+1)/35),dd=c.getTangentAt((i+1)/35);for(let k of [-1,1]){let a=P(p.x+d.z*.68*k,p.y+.22,p.z-d.x*.68*k),b=P(q.x+dd.z*.68*k,q.y+.22,q.z-dd.x*.68*k);rod(g,id==='north'?materials.iron:materials.brass,a,b,.065);if(id==='north'){let aa=a.clone();aa.y+=1.65;let bb=b.clone();bb.y+=1.65;rod(g,materials.brass,aa,bb,.085);rod(g,materials.brass,a,bb,.065);if(i%2===0)rod(g,materials.iron,a,aa,.065)}else{if(i%3===0){let bottom=a.clone();bottom.y-=2.35;rod(g,materials.stone,bottom,a,.19)}let below=a.clone();below.y-=1.1;rod(g,materials.stone,below,b,.11)}}}
  }
 }
 const siding=new T.Group();scene.add(siding);let sid=[];for(let i=0;i<=65;i++){let p=c.getPointAt(i/65),d=c.getTangentAt(i/65),off=.95*Math.sin(Math.PI*Math.min(1,i/65)*.93);sid.push(P(p.x+d.z*off,p.y+.09,p.z-d.x*off))}for(let side of [-1,1]){let ps=sid.map((p,i)=>{let d=c.getTangentAt(i/65);return P(p.x+d.z*.22*side,p.y,p.z-d.x*.22*side)});siding.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ps),80,.05,5,false),materials.brass));}
 siding.visible=false;return {g,gleam,siding};
}
function powerLine(scene,id){
 const nodes=points[id],g=new T.Group();scene.add(g);let wires=[];
 for(let i=0;i<nodes.length;i++){const [x,z]=nodes[i],y=terrainHeight(x,z),top=5.4+Math.max(y,1);
  rod(g,materials.iron,P(x-.36,y,z),P(x,top,z),.08);rod(g,materials.iron,P(x+.36,y,z),P(x,top,z),.08);
  rod(g,materials.iron,P(x-.85,top-.3,z),P(x+.85,top-.3,z),.07);rod(g,materials.iron,P(x-.6,top-1.6,z),P(x+.6,top-1.6,z),.055);
  for(let d of [-1,1])rod(g,materials.iron,P(x-.27,y+1,z),P(x+.29,top-1.6,z),.037);
  wires.push(P(x,top-.07,z));
 }
 let c=new T.CatmullRomCurve3(wires,false,'catmullrom',.22);let tube=new T.Mesh(new T.TubeGeometry(c,72,.063,5,false),materials.power);g.add(tube);
 const extra=new T.Group();let extraPath=new T.CatmullRomCurve3(wires.map(p=>p.clone().add(P(.42,-.2,0))),false,'catmullrom',.22);extra.add(new T.Mesh(new T.TubeGeometry(extraPath,72,.055,5,false),materials.power));g.add(extra);extra.visible=false;return {g,c,tube,extra};
}
function locomotive(scene){
 const g=new T.Group();scene.add(g);g.visible=false;
 const iron=mat(0x24312f,.41,.35),brass=materials.brass,red=mat(0x843b2f),wood=materials.wood;
 box(g,iron,0,.36,0,3.1,.5,1.04);
 let boiler=addMesh(g,cylGeo,iron,.25,.95,0,.49,2.27,.49);boiler.rotation.z=Math.PI/2;
 for(let x of [-.34,.45,.98]){let band=addMesh(g,new T.TorusGeometry(.5,.048,6,24),brass,x,.95,0);band.rotation.y=Math.PI/2}
 box(g,red,-.95,1.09,0,.95,1.45,1.06);
 box(g,iron,-.95,1.88,0,1.16,.17,1.2);
 for(let side of [-1,1]){box(g,materials.window,-.99,1.4,.54*side,.58,.47,.046);box(g,brass,-.99,.95,.55*side,.56,.07,.06);}
 addMesh(g,cylGeo,iron,.95,1.63,0,.18,.55,.18);addMesh(g,cylGeo,brass,.95,1.94,0,.25,.12,.25);
 addMesh(g,cylGeo,brass,.12,1.5,0,.18,.27,.18);
 let light=addMesh(g,cylGeo,materials.window,1.46,1.0,0,.25,.1,.25);light.rotation.z=Math.PI/2;
 box(g,red,1.51,.24,0,.28,.34,1.24);
 for(let j=0;j<5;j++)rod(g,brass,P(1.44,.4,(j-2)*.19),P(1.7,.09,(j-2)*.19),.035);
 let wheels=[];for(let side of [-1,1])for(let x of [-1.05,-.24,.57]){let o=addMesh(g,cylGeo,iron,x,.24,.57*side,.285,.105,.285);o.rotation.x=Math.PI/2;let ring=addMesh(g,new T.TorusGeometry(.25,.045,6,16),brass,x,.24,.635*side);wheels.push(ring)}
 box(g,brass,-.22,.27,.66,1.72,.055,.035);box(g,brass,-.22,.27,-.66,1.72,.055,.035);
 const wagon=new T.Group();scene.add(wagon);wagon.visible=false;
 box(wagon,materials.iron,0,.37,0,2.65,.36,1.13);box(wagon,materials.wood,0,.7,0,2.45,.55,1.02);
 for(let side of [-1,1]){for(let x of [-.86,-.29,.29,.86])box(wagon,brass,x,.7,side*.53,.085,.54,.06);box(wagon,brass,0,.96,side*.54,2.45,.075,.07)}
 const wheat=mat(0xcfa34f);
 for(let i=0;i<12;i++){let x=(i%4-1.5)*.54,z=(Math.floor(i/4)-1)*.27;sphere(wagon,wheat,x,1.0,z,.29,.22,.26,false)}
 for(let side of [-1,1])for(let x of [-.83,.83]){let o=addMesh(wagon,cylGeo,materials.iron,x,.22,.56*side,.23,.12,.23);o.rotation.x=Math.PI/2;}
 return {g,wagon,wheels};
}
export function createWorld(canvas,mapLabels,onSelect){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;
 const scene=new T.Scene();scene.background=C(0x756b60);scene.fog=new T.Fog(0x756b60,116,218);
 const hemi=new T.HemisphereLight(0xffe6be,0x6f6475,2.45);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffce98,2.9);sun.position.set(-50,68,36);scene.add(sun);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-70;sun.shadow.camera.right=70;sun.shadow.camera.top=55;sun.shadow.camera.bottom=-50;sun.shadow.normalBias=.025;sun.shadow.bias=-.00012;sun.shadow.radius=2;
 const fill=new T.DirectionalLight(0x85aacf,1.3);fill.position.set(38,25,-46);scene.add(fill);
 const water=atlasTerrain(scene);trees(scene);const lamps=town(scene);batchMeshes(scene);
 let floodV=[],floodI=[];for(let i=0;i<=124;i++){let z=-31+i*.5,x=riverX(z),wd=4.5+.2*Math.sin(z*.31);floodV.push(x-wd,.18,z,x+wd,.18,z);if(i<124){let k=i*2;floodI.push(k,k+2,k+1,k+1,k+2,k+3)}}let fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(floodV,3));fg.setIndex(floodI);fg.computeVertexNormals();let flood=new T.Mesh(fg,new T.MeshStandardMaterial({color:0x7e9f9a,roughness:.25,metalness:.12,side:T.DoubleSide,transparent:true,opacity:.95}));scene.add(flood);flood.visible=false;
 let barricade=new T.Group();scene.add(barricade);let bx=-9,bz=-14;for(let x of [-.8,.8])box(barricade,materials.wood,bx+x,5.32,bz,.13,.8,.15);box(barricade,materials.closed,bx,5.54,bz,1.95,.26,.22);for(let xx of [-.6,0,.6])box(barricade,materials.cream,bx+xx,5.54,bz+.13,.18,.23,.035);barricade.visible=false;
 const rails={feeder:rail(scene,'feeder'),north:rail(scene,'north'),south:rail(scene,'south')};
 const powers={grid:powerLine(scene,'grid'),reserve:powerLine(scene,'reserve')};for(let r of Object.values(rails))batchMeshes(r.g);for(let p of Object.values(powers))batchMeshes(p.g);
 const vehicles=Array.from({length:9},()=>locomotive(scene)),pulses=Array.from({length:5},()=>{let m=addMesh(scene,new T.SphereGeometry(.16,9,9),materials.energy,0,0,0,1,1,1,false);m.visible=false;return m});
 const smoke=Array.from({length:16},()=>{let m=sphere(scene,new T.MeshStandardMaterial({color:0xe7d9bb,transparent:true,opacity:.38,depthWrite:false,roughness:1}),0,0,0,.2,.2,.2,false);m.visible=false;return m});
 const camera=new T.OrthographicCamera(-50,50,40,-40,.1,300);let yaw=.12,pitch=.72,zoom=1,tx=0,tz=0,w=1,h=1;
 const labels={};const labelSpecs={wheat:{x:-35,z:-12,y:8.9,name:'Wheatvale',kind:'town'},town:{x:34,z:-15,y:9.8,name:'Rivermere',kind:'town'},feeder:{x:-24,z:-7,y:6.3,name:'Feeder',kind:'rail'},north:{x:3,z:-17,y:8.2,name:'Old bridge',kind:'rail'},south:{x:4,z:20,y:6.8,name:'Copper viaduct',kind:'rail'},grid:{x:-23,z:22,y:9.2,name:'Lakeside',kind:'power'},reserve:{x:21,z:28,y:7.6,name:'High Ridge',kind:'power'}};
 for(const [id,s] of Object.entries(labelSpecs)){const b=document.createElement('button');b.type='button';b.className='mapLabel '+s.kind;b.dataset.feature=id;b.innerHTML=s.name+'<small></small>';b.setAttribute('aria-label',s.name);b.addEventListener('click',()=>onSelect(id==='wheat'?'feeder':id==='town'?'north':id));mapLabels.append(b);labels[id]=b;}
 function cameraUpdate(){let aspect=w/h,vertical=Math.max(80,108/aspect)/zoom;camera.left=-vertical*aspect*.5;camera.right=vertical*aspect*.5;camera.top=vertical*.5;camera.bottom=-vertical*.5;camera.position.set(tx+Math.sin(yaw)*112*Math.cos(pitch),Math.sin(pitch)*112+4,tz+Math.cos(yaw)*112*Math.cos(pitch));camera.lookAt(tx,3,tz);camera.updateProjectionMatrix();camera.updateMatrixWorld();for(let[id,s]of Object.entries(labelSpecs)){let q=P(s.x,s.y,s.z).project(camera);labels[id].style.left=((q.x+1)*.5*w)+'px';labels[id].style.top=((1-q.y)*.5*h)+'px';labels[id].style.visibility=q.x<-1.03||q.x>1.03||q.y<-1.03||q.y>1.03?'hidden':'visible'} }
 function resize(){w=canvas.clientWidth;h=canvas.clientHeight;renderer.setSize(w,h,false);cameraUpdate()}
 new ResizeObserver(resize).observe(canvas);resize();
 let keySet=new Set();window.addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select'))return;if(['w','a','s','d','i','j','k','l'].includes(e.key.toLowerCase())){let k=e.key.toLowerCase();if(!keySet.has(k)){const d=.72,cs=Math.cos(yaw),sn=Math.sin(yaw);if(k==='w'){tx-=sn*d;tz-=cs*d}if(k==='s'){tx+=sn*d;tz+=cs*d}if(k==='a'){tx-=cs*d;tz+=sn*d}if(k==='d'){tx+=cs*d;tz-=sn*d}if(k==='i')pitch=Math.min(1.19,pitch+.055);if(k==='k')pitch=Math.max(.3,pitch-.055);if(k==='j')yaw-=.06;if(k==='l')yaw+=.06;cameraUpdate()}keySet.add(k);e.preventDefault()}});window.addEventListener('keyup',e=>keySet.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keySet.clear());
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.7,Math.min(1.8,zoom*Math.exp(-e.deltaY*.0011)));cameraUpdate()},{passive:false});
 let start=null;canvas.addEventListener('pointerdown',e=>{start={x:e.clientX,y:e.clientY,yaw,pitch};canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!start)return;yaw=start.yaw+(e.clientX-start.x)*.005;pitch=Math.max(.35,Math.min(1.14,start.pitch+(e.clientY-start.y)*.004));cameraUpdate()});canvas.addEventListener('pointerup',()=>start=null);canvas.addEventListener('pointercancel',()=>start=null);
 function reset(){yaw=.12;pitch=.72;zoom=1;tx=tz=0;cameraUpdate()}
 function status(c,s,selected){
  rails.north.g.visible=true;rails.north.gleam.material=c.north>0?materials.railGlow:materials.closed;flood.visible=c.north===0;water.visible=!flood.visible;barricade.visible=flood.visible;
 rails.feeder.siding.visible=!!s.levels.feeder;rails.north.siding.visible=!!s.levels.north;rails.south.siding.visible=s.levels.south>1;powers.grid.extra.visible=!!s.levels.grid;

  rails.south.g.visible=!!c.south;powers.reserve.g.visible=!!c.reserve;
  // Preview the unbuilt route as a dashed surveyed alignment in the atlas.
  ghost.visible=!c.south;ghostP.visible=!c.reserve;
  for(let [id,b] of Object.entries(labels)){let sub=b.querySelector('small');if(id==='wheat')sub.textContent='Grain loading';else if(id==='town')sub.textContent='Mill & town';else sub.textContent=id==='north'&&c.north===0?'FLOOD CLOSED':id==='south'&&!c.south?'Build · 4 cr':id==='reserve'&&!c.reserve?'Build · 3 cr':c[id]+(id==='grid'||id==='reserve'?' MW':' t');
   b.classList.toggle('closed',id==='north'&&!c.north);b.classList.toggle('sel',selected===id)
  }
 }
 function dashed(c,col){let l=new T.Line(new T.BufferGeometry().setFromPoints(c.getPoints(80).map(p=>p.clone().add(P(0,.12,0)))),new T.LineDashedMaterial({color:col,dashSize:.75,gapSize:.52,transparent:true,opacity:.7}));l.computeLineDistances();scene.add(l);return l}
 const ghost=dashed(curves.south,0xd1b99b),ghostP=dashed(powers.reserve.c,0x8eb3c5);
 function place(o,c,t){const p=c.getPointAt(Math.max(0,Math.min(1,t))),d=c.getTangentAt(Math.max(0,Math.min(1,t)));o.position.copy(p);o.rotation.y=Math.atan2(-d.z,d.x);}
 function drawJobs(jobs,elapsed,powerDelivered,dt){
  let vi=0,pi=0;for(let v of vehicles){v.g.visible=false;v.wagon.visible=false}for(let p of pulses)p.visible=false;for(let s of smoke)s.visible=false;
  for(let j of jobs){const fraction=(elapsed-j.start)/j.duration;if(fraction<0||fraction>1)continue;
   if(j.commodity==='wheat'){const v=vehicles[vi++];if(!v)continue;let c=trainRoutes[j.id];v.g.visible=true;v.wagon.visible=fraction>.045;place(v.g,c,fraction);place(v.wagon,c,Math.max(0,fraction-4.1/c.getLength()));v.wheels.forEach((wheel,i)=>wheel.rotation.z=elapsed*7+i*.4);
    if(vi<5){for(let k=0;k<3;k++){let sm=smoke[(vi-1)*3+k];let pos=c.getPointAt(Math.max(0,fraction-.016*k));sm.visible=true;sm.position.set(pos.x,pos.y+2.0+k*.4,pos.z-.16*k);sm.scale.setScalar(.17+.15*k);sm.material.opacity=.45-.12*k;}}
   }else{const p=pulses[pi++];if(!p)continue;p.visible=true;p.position.copy(powers[j.id].c.getPointAt(fraction));p.scale.setScalar(1+Math.sin(fraction*Math.PI)*.35);}
  }
  for(let l of lamps)l.intensity=powerDelivered>0?Math.min(11,3+powerDelivered*.4):2;
 }
 function tick(dt,t,jobs,elapsed,powerDelivered){
  if(keySet.size){let cos=Math.cos(yaw),sin=Math.sin(yaw),move=dt*17;if(keySet.has('w')){tx-=sin*move;tz-=cos*move}if(keySet.has('s')){tx+=sin*move;tz+=cos*move}if(keySet.has('a')){tx-=cos*move;tz+=sin*move}if(keySet.has('d')){tx+=cos*move;tz-=sin*move}if(keySet.has('i'))pitch+=dt*.67;if(keySet.has('k'))pitch-=dt*.67;if(keySet.has('j'))yaw-=dt*.8;if(keySet.has('l'))yaw+=dt*.8;pitch=Math.min(1.19,Math.max(.3,pitch));tx=Math.min(32,Math.max(-32,tx));tz=Math.min(27,Math.max(-27,tz));cameraUpdate()}
  drawJobs(jobs,elapsed,powerDelivered,dt);water.material.roughness=.31+.025*Math.sin(t*.8);renderer.render(scene,camera);
 }
 return{status,tick,reset,renderer,scene,camera,labels};
}
