'use strict';
(() => {
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), ck=(x,y)=>x+','+y, parse=k=>k.split(',').map(Number), clone=o=>JSON.parse(JSON.stringify(o));
const W=9,H=7, MAX_HP=6;
const landmarks=[{id:'cottages',label:'Cottages',x:2,y:1,kind:'cottage'},{id:'school',label:'School',x:7,y:1,kind:'school'},{id:'clinic',label:'Clinic',x:7,y:4,kind:'clinic'},{id:'power',label:'Substation',x:4,y:5,kind:'power'}];
const byTile=new Map(landmarks.map(l=>[ck(l.x,l.y),l]));
const fuel=new Set(['1,1','2,2','3,2','4,1','5,1','5,2','6,2','1,4','2,4','3,4','4,3','5,4','6,4','3,5','6,5','7,5','2,6']);
const path=s=>s.trim().split(/\s+/).map(parse);
const R=(p,n,type='water',delay=0)=>({p:path(p),n,type,delay});
const configs={
water:{name:'The Deluge',theme:'#73b5b9',dark:'#316a72',short:'CONTAIN',prefix:'deluge',warning:'The river rises.',desc:'One living flood expands along branching channels. Contain each lobe before it reaches the town.',ordinary:'Levee',special:'Retention basin',ordinaryDesc:'Absorbs 2 pressure',specialDesc:'Absorbs 4 pressure',crew:'Pump crew',w:[
[R('0,2 1,2 2,2 2,1',7),R('0,2 1,2 2,2 3,2 4,2 5,2 6,2 7,2 7,3 7,4',6,'water',1)],
[R('0,0 1,0 2,0 3,0 4,0 5,0 6,0 7,0 7,1',8),R('0,0 1,0 1,1 2,1',5,'water',1)],
[R('0,4 1,4 2,4 3,4 4,4 4,5',8),R('0,4 1,4 2,4 3,4 4,4 5,4 6,4 7,4',8,'water',1)],
[R('8,0 7,0 7,1',8),R('8,0 8,1 8,2 8,3 8,4 7,4',10,'water',1),R('8,0 7,0 6,0 5,0 4,0 3,0 2,0 2,1',6,'water',2)],
[R('0,3 1,3 2,3 3,3 4,3 4,4 4,5',11),R('0,3 1,3 2,3 2,2 2,1',9,'water',1),R('0,3 1,3 2,3 3,3 4,3 5,3 6,3 7,3 7,4',10,'water',2),R('0,3 1,3 2,3 3,3 4,3 5,3 6,3 7,3 7,2 7,1',8,'water',3)]
]},
fire:{name:'Emberbrood',theme:'#d89356',dark:'#924f31',short:'ISOLATE',prefix:'ember',warning:'A spark becomes a swarm.',desc:'Imps hop, hounds run and moths fly. Uncooled fuel spawns new sprites. Larger broods arrive later.',ordinary:'Firebreak',special:'Cooling station',ordinaryDesc:'Ground sprites −2; moths −1',specialDesc:'Absorbs 3; stops breeding',crew:'Cooling crew',w:[
[R('0,1 1,1 2,1',3,'imp'),R('0,4 1,4 2,4 3,4 4,4 4,5',3,'hound',2)],
[R('8,0 7,0 7,1',4,'moth'),R('8,4 7,4',4,'hound',1)],
[R('0,2 1,2 2,2 3,2 4,2 5,2 6,2 7,2 7,1',4,'hound'),R('0,5 1,5 2,5 3,5 4,5',3,'imp',2),R('8,5 7,5 7,4',4,'moth',3)],
[R('0,3 1,3 2,3 2,2 2,1',7,'colossus'),R('8,1 7,1',5,'moth',2),R('0,6 1,6 2,6 3,6 4,6 4,5',4,'hound',3)],
[R('0,4 1,4 2,4 3,4 4,4 5,4 6,4 7,4',8,'stampede'),R('8,0 7,0 7,1',7,'winged',1),R('0,1 1,1 2,1',6,'colossus',2),R('0,6 1,6 2,6 3,6 4,6 4,5',4,'hound',4)]
]},
wind:{name:'The Gale',theme:'#bcb5d2',dark:'#655878',short:'ANTICIPATE',prefix:'gale',warning:'The wind turns.',desc:'One fixed-size spectral gale sweeps the map in changing directions. Watch the wake eddies and shelter exposed landmarks.',ordinary:'Buffer screen',special:'Windbreak',ordinaryDesc:'Absorbs 2 pressure',specialDesc:'Absorbs 4 pressure',crew:'Shelter crew',w:[
[R('0,1 1,1 2,1 3,1 4,1 5,1 6,1 7,1 8,1',9,'gale')],
[R('8,4 7,4 6,4 5,4 4,4 4,5 3,5 2,5 1,5 0,5',10,'gale')],
[R('4,6 4,5 4,4 4,3 4,2 3,2 2,2 2,1 1,1 0,1',10,'gale')],
[R('7,0 7,1 7,2 7,3 7,4 7,5 7,6',12,'gale')],
[R('0,1 1,1 2,1 3,1 4,1 5,1 6,1 7,1 7,2 7,3 7,4 6,4 5,4 4,4 4,5 4,6',13,'gale')]
]}
};
const wakeMap={
0:{'3,1':path('3,1 3,2 3,3 4,3 4,4 4,5')},
1:{'6,4':path('6,4 6,3 6,2 7,2 7,1')},
2:{'3,2':path('3,2 4,2 5,2 6,2 7,2 7,1')},
3:{'7,3':path('7,3 6,3 5,3 4,3 4,4 4,5')},
4:{'5,1':path('5,1 5,2 5,3 5,4 4,4 4,5'),'6,4':path('6,4 6,3 6,2 5,2 4,2 3,2 2,2 2,1')}
};
const types={imp:{desc:'Charcoal imp',color:'#eabd79',art:'imp'},hound:{desc:'Cinder hound',color:'#d98249',art:'hound'},moth:{desc:'Ember moth',color:'#e4c3a7',art:'moth'},colossus:{desc:'Brood colossus',color:'#ca7650',art:'colossus'},stampede:{desc:'Cinder stampede',color:'#bb603a',art:'stampede'},winged:{desc:'Winged brood',color:'#e5b29b',art:'winged'}};
const giant=t=>['colossus','stampede','winged'].includes(t), winged=t=>['moth','winged'].includes(t);
function spec(id,m){const cfg=configs[m];return id==='crew'?{name:cfg.crew,cost:2,absorb:5,charges:1}:id==='shelter'?{name:'Shelter',cost:3,absorb:3,charges:2,desc:'Absorbs 3 at a landmark'}:id==='special'?{name:cfg.special,cost:4,absorb:m==='fire'?3:4,charges:2,desc:cfg.specialDesc}:{name:cfg.ordinary,cost:2,absorb:2,charges:2,desc:cfg.ordinaryDesc}}
let S={mode:'water',wave:0,fund:8,health:{},defs:{},phase:'plan',tool:'ordinary',selected:null,crewUsed:false,history:[],sim:null,forecast:null,paths:new Set(),motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,flashTimer:0,toastTimer:0};
let nextUnit=0;
function entity(route,id,gen=0,start=route.delay){return {id,route:route.p,pressure:route.n,base:route.n,type:route.type,start,idx:-1,gen,finished:false,hit:[],spawned:[]}}
function createSim(mode,wave,hp,defs){return {mode,wave,hp:clone(hp),defs:clone(defs),crew:{},tick:-1,units:configs[mode].w[wave].map((r,i)=>entity(r,i)),next:configs[mode].w[wave].length,seen:{},growth:0,wakes:0,absorbed:0,damage:0,events:[],active:true,visualBodies:[]}}
function addEvent(s,type,props){const ev={type,tick:s.tick,...props};s.events.push(ev);return ev}
function useWork(s,u,k,works,crew=false){let d=works[k];if(!d||u.pressure<=0)return false;
 const sp=spec(d.type,s.mode),lev=d.level||1;
 let amount=sp.absorb+(lev-1);
 if(s.mode==='fire'&&!crew&&d.type==='ordinary'){if(winged(u.type))amount=Math.max(1,amount-1);if(giant(u.type))amount=Math.max(1,amount-1)}
 const removed=Math.min(u.pressure,amount);u.pressure-=removed;s.absorbed+=removed;d.charges--;
 addEvent(s,crew?'crew':'absorb',{k,amount:removed,work:d.type,unit:u.type,remaining:d.charges,unitId:u.id});
 if(d.charges<=0)delete works[k];
 return d.type==='special'||crew;
}
function stepSim(s){
 if(!s.active)return [];s.tick++;const startEvents=s.events.length, newborn=[];
 for(const u of s.units){
  if(u.finished||s.tick<u.start)continue;
  u.idx++;
  if(u.idx>=u.route.length){u.finished=true;continue}
  const [x,y]=u.route[u.idx],k=ck(x,y);
  u.beforePressure=u.pressure;u.reachedTick=s.tick;
  if(s.mode==='fire'&&u.idx===0&&u.gen===0)addEvent(s,'arrival',{k,unit:u.type,unitId:u.id});
  let cooled=useWork(s,u,k,s.crew,true);
  cooled=useWork(s,u,k,s.defs)||cooled;
  if(s.mode==='fire'&&u.pressure>0&&fuel.has(k)&&!cooled&&u.gen<2&&u.idx<u.route.length-1&&s.units.length+newborn.length<26&&!s.seen[u.route[0].join(',')+'|'+k+'|'+u.gen]){
   s.seen[u.route[0].join(',')+'|'+k+'|'+u.gen]=true;
   const childType=winged(u.type)?'moth':u.type==='hound'||u.type==='stampede'?'hound':'imp',p=u.gen===0&&giant(u.type)?2:1;
   const child=entity({p:u.route.slice(u.idx),n:p,type:childType,delay:s.tick+1},s.next++,u.gen+1,s.tick+1);
   child.idx=0; newborn.push(child);s.growth++;addEvent(s,'growth',{k,unit:u.type,child:childType,amount:p})
  }
  if(s.mode==='wind'&&u.type==='gale'&&u.pressure>1&&wakeMap[s.wave][k]){
   const p=Math.min(3,Math.ceil(u.pressure/4)),child=entity({p:wakeMap[s.wave][k],n:p,type:'eddy',delay:s.tick+1},s.next++,1,s.tick+1);child.idx=0;newborn.push(child);s.wakes++;addEvent(s,'wake',{k,amount:p})
  }
  if(s.mode==='water'&&u.idx>=0)s.visualBodies.push({x,y,pressure:u.pressure,id:u.id,step:u.idx});
  const landmark=byTile.get(k);
  if(landmark&&!u.hit.includes(landmark.id)&&u.pressure>0){
   const hit= Math.min(s.hp[landmark.id], Math.ceil(u.pressure/2));
   s.hp[landmark.id]-=hit;s.damage+=hit;u.hit.push(landmark.id);
   addEvent(s,'impact',{k,landmark:landmark.id,amount:hit,unit:u.type});
   if(u.type==='gale')u.pressure=Math.max(0,u.pressure-1);
   else u.pressure=0;
  }
  if(u.pressure<=0||u.idx===u.route.length-1)u.finished=true;
 }
 s.units.push(...newborn);
 s.active=s.units.some(u=>!u.finished)&&s.tick<45;
 return s.events.slice(startEvents);
}
function simulate(mode,wave,hp,defs){let q=createSim(mode,wave,hp,defs);while(q.active)stepSim(q);return q}
function pathsFor(mode,wave){let keys=new Set();for(const r of configs[mode].w[wave])for(const [x,y]of r.p)keys.add(ck(x,y));if(mode==='wind')for(const r of Object.values(wakeMap[wave]))for(const [x,y]of r)keys.add(ck(x,y));return keys}
function total(hp=S.health){return Object.values(hp).reduce((a,b)=>a+b,0)}
function openCount(hp=S.health){return Object.values(hp).filter(x=>x>0).length}
const art=(name)=>'assets/'+name+'.webp';
const scenic={};for(const [mode,n]of [['water','deluge-reveal'],['fire','ember-reveal'],['wind','gale-reveal']]){let i=new Image();scenic[mode]=i;i.onload=()=>{if(S.mode===mode)rebuildCache()};i.src=art(n)}
let animStart=0,lastStep=0,frame=0;
const board=$('board'),ctx=board.getContext('2d'),cache=document.createElement('canvas'),cctx=cache.getContext('2d');
let CH=570,centerY=120,XW=59,YH=26,hover=null,cursor={x:0,y:0},canvasFocus=false;
let floodMetrics=null,floodContacts=[],camera={zoom:1,x:0,y:0},focusHit=null;
const pt=(x,y)=>({x:500+(x-y-1)*XW,y:centerY+(x+y)*YH});
const rnd=n=>{const a=Math.sin(n*42.91+3.71)*43758.5453;return a-Math.floor(a)};
function poly(c,points,fill,stroke,width=1){c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function line(c,points,color,width=1){c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.lineWidth=width;c.strokeStyle=color;c.lineJoin='round';c.lineCap='round';c.stroke()}
function diamond(c,x,y,w,h,fill,stroke){poly(c,[[x,y-h],[x+w,y],[x,y+h],[x-w,y]],fill,stroke)}
function ellipse(c,x,y,rx,ry,fill,stroke=null,width=1){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}}
function groundTexture(c,p,x,y,color){diamond(c,p.x,p.y,XW-.3,YH-.3,color,'#68685788');let seed=x*131+y*29+(S.mode==='fire'?77:S.mode==='wind'?24:0);
 c.save();c.beginPath();c.moveTo(p.x,p.y-YH+1);c.lineTo(p.x+XW-1,p.y);c.lineTo(p.x,p.y+YH-1);c.lineTo(p.x-XW+1,p.y);c.closePath();c.clip();
 for(let i=0;i<18;i++){const rx=p.x+(rnd(seed+i*3)-.5)*100,ry=p.y+(rnd(seed+i*3+1)-.5)*48;line(c,[[rx,ry],[rx+4+rnd(seed+i)*9,ry+1.5]],i%3?'#655f4827':'#eee2af48',.8)}
 c.restore()
}
function terrainBackground(c){
 const mode=S.mode;let sky=c.createLinearGradient(0,0,0,CH);sky.addColorStop(0,mode==='water'?'#445d63':mode==='fire'?'#a27966':'#626473');sky.addColorStop(.55,mode==='water'?'#aac0b5':mode==='fire'?'#dcb89a':'#c7c4bf');sky.addColorStop(1,'#3e4942');c.fillStyle=sky;c.fillRect(0,0,1000,CH);
 if(mode==='fire'){ellipse(c,860,75,36,36,'#eac090','#6d51494a',1)}
 for(let i=0;i<3;i++){let points=[[0,CH]];for(let x=0;x<=1020;x+=22){let y=90+i*45+Math.sin(x*.015+i)*24+Math.sin(x*.043+i*3)*13+rnd(x+i*83)*27;points.push([x,y])}points.push([1000,CH]);poly(c,points,['#34494c','#5e706c','#7c8270'][i]+(mode==='fire'?'bb':'ee'),null)}
 for(let i=0;i<140;i++){const x=rnd(i*7)*1000,y=30+rnd(i*12+1)*150;line(c,[[x,y],[x+20+rnd(i)*45,y-5]],mode==='wind'?'#e9e4e530':mode==='fire'?'#eac7a02c':'#b5c7bd22',.6)}
 for(let i=0;i<90;i++){const x=rnd(i*13)*1000,y=CH*.8+rnd(i*5)*CH*.2;line(c,[[x,y],[x+12+rnd(i)*35,y-4]],'#222b2928',1)}
 // Scenic head-and-sky crop from the approved boss artwork, behind every real interactive cell.
 const image=scenic[S.mode];if(image?.complete&&image.naturalWidth){
  const layer=document.createElement('canvas');layer.width=1000;layer.height=centerY+73;const g=layer.getContext('2d'),sourceH=Math.min(image.naturalHeight,Math.round(image.naturalWidth*layer.height/1000*1.45));
  g.drawImage(image,0,0,image.naturalWidth,sourceH,0,0,1000,layer.height);g.globalCompositeOperation='destination-in';
  const mask=g.createLinearGradient(0,0,0,layer.height);mask.addColorStop(0,'#000');mask.addColorStop(.65,'#000e');mask.addColorStop(1,'#0000');g.fillStyle=mask;g.fillRect(0,0,1000,layer.height);c.drawImage(layer,0,0);
 }

}
function tree(c,x,y,s,seed,dead=false){
 ellipse(c,x,y+2,s*15,s*7,'#28383145');
 line(c,[[x,y],[x-2*s,y-15*s],[x+1.5*s,y-31*s]],dead?'#574634':'#4e4e3d',2.6*s);
 for(let i=0;i<3;i++){let a=(-1+i)*9*s;line(c,[[x-1*s,y-17*s],[x+a,y-28*s]],'#4d4d3b',1.5*s)}
 const cols=dead?['#a47a54','#866349','#c6a477']:['#566c58','#728069','#435b4e','#8a9572'];
 for(let j=0;j<7;j++){const ox=(rnd(seed+j*13)-.5)*33*s,oy=-30*s+(rnd(seed+j*4)-.5)*18*s;ellipse(c,x+ox,y+oy,(9+rnd(seed+j)*6)*s,(5+rnd(seed+j+7)*5)*s,cols[j%cols.length],'#3b493e99',.6*s);line(c,[[x+ox-4*s,y+oy-1],[x+ox+5*s,y+oy-3]],'#d6d9a94c',.8*s)}
}
function building(c,x,y,kind,scale=1,dead=false){
 let w=18*scale,d=12*scale,h=(kind==='school'?24:20)*scale,roof=8*scale;
 const a=[x-w,y],b=[x,y-d],cc=[x+w,y],dd=[x,y+d];
 ellipse(c,x+6,y+7,w*1.6,d*1.2,'#27382f4f');
 const wallL=dead?'#7a6d60':kind==='clinic'?'#d8d4be':'#b8a18a',wallR=dead?'#514c43':kind==='clinic'?'#aaa991':'#8f7865';
 poly(c,[a,b,[b[0],b[1]-h],[a[0],a[1]-h]],wallL,'#343c32bb');
 poly(c,[b,cc,[cc[0],cc[1]-h],[b[0],b[1]-h]],wallR,'#343c32bb');
 poly(c,[cc,dd,[dd[0],dd[1]-h],[cc[0],cc[1]-h]],'#8e7e69','#343c32aa');
 poly(c,[dd,a,[a[0],a[1]-h],[dd[0],dd[1]-h]],wallL,'#343c32bb');
 const topA=[a[0]-2,a[1]-h],topB=[b[0],b[1]-h-2],topC=[cc[0]+2,cc[1]-h],topD=[dd[0],dd[1]-h+2];
 const mid1=[(topA[0]+topB[0])/2,(topA[1]+topB[1])/2-roof],mid2=[(topC[0]+topD[0])/2,(topC[1]+topD[1])/2-roof];
 const rc=kind==='clinic'?'#6e8b85':kind==='school'?'#786b64':'#807f73';
 poly(c,[topA,mid1,mid2,topD],dead?'#65564a':rc,'#303b35cc',1.2);
 poly(c,[mid1,topB,topC,mid2],dead?'#50443c':'#9b9585','#303b35cc',1.2);
 for(let k=1;k<=5;k++){const t=k/6;line(c,[[topA[0]+(topD[0]-topA[0])*t,topA[1]+(topD[1]-topA[1])*t],[mid1[0]+(mid2[0]-mid1[0])*t,mid1[1]+(mid2[1]-mid1[1])*t]],'#e6dfbd6d',.6)}
 for(let i=0;i<2;i++){const wx=x-11*scale+i*10*scale,wy=y-11*scale+i*4*scale;poly(c,[[wx,wy],[wx+5*scale,wy+2*scale],[wx+5*scale,wy+7*scale],[wx,wy+5*scale]],dead?'#463e35':'#f0bd6d','#5f5341',.6)}
 if(kind==='clinic'){c.fillStyle='#a35a48';c.fillRect(x-3*scale,y-h+5*scale,6*scale,2*scale);c.fillRect(x-1*scale,y-h+3*scale,2*scale,6*scale)}
 if(kind==='school'){line(c,[[x,y-h-roof],[x,y-h-roof-14*scale]],'#574c39',1.5);poly(c,[[x,y-h-roof-14*scale],[x+10*scale,y-h-roof-11*scale],[x,y-h-roof-7*scale]],'#be9460','#554e40',.7)}
}
function power(c,x,y,dead=false){diamond(c,x,y,24,13,'#a09d84','#4f5548');for(let i=0;i<3;i++){const xx=x-14+i*13,yy=y+i*2;
 c.fillStyle=dead?'#685b50':'#586964';c.fillRect(xx-4,yy-14,8,13);c.strokeStyle='#333f36';c.strokeRect(xx-4,yy-14,8,13);
 line(c,[[xx,yy-14],[xx,yy-29],[xx+5,yy-31]],'#4c5245',1.5);ellipse(c,xx,yy-21,4,2,'#aaa58a','#4f5245');ellipse(c,xx-1,yy-8,1.8,1.8,dead?'#503c32':'#c6dea5')}
 line(c,[[x-19,y-24],[x+18,y-18]],'#50544a',1.2)
}
function rebuildCache(){
 cache.width=1000;cache.height=CH;terrainBackground(cctx);
 const corners=[pt(0,0),pt(W-1,0),pt(W-1,H-1),pt(0,H-1)];
 // Sculpted paper-board contour and dark timber edge.
 poly(cctx,[[corners[0].x,corners[0].y-YH],[corners[1].x+XW,corners[1].y],[corners[2].x,corners[2].y+YH+23],[corners[3].x-XW,corners[3].y+23]],'#403e34','#222e29',3);
 poly(cctx,[[corners[3].x-XW,corners[3].y],[corners[2].x,corners[2].y+YH],[corners[2].x,corners[2].y+YH+23],[corners[3].x-XW,corners[3].y+23]],'#7b6247','#332f29',1.8);
 poly(cctx,[[corners[1].x+XW,corners[1].y],[corners[2].x,corners[2].y+YH],[corners[2].x,corners[2].y+YH+23],[corners[1].x+XW,corners[1].y+23]],'#68553e','#302f28',1.8);
 for(let i=0;i<6;i++){const y=5+i*3;line(cctx,[[corners[3].x-XW,corners[3].y+y],[corners[2].x,corners[2].y+YH+y]],'#c2a77c65',.7)}
 const palette=S.mode==='fire'?['#a99a74','#b3a685','#a3a084','#9b987d']:S.mode==='wind'?['#a7a58b','#b8b39d','#999e86','#a7ac97']:['#8fa28a','#a4ae91','#9aa58c','#b0b49a'];
 for(let sum=0;sum<W+H;sum++)for(let y=0;y<H;y++){const x=sum-y;if(x<0||x>=W)continue;let p=pt(x,y);groundTexture(cctx,p,x,y,palette[Math.floor(rnd(x*9+y*3)*palette.length)]);
  if(x===3||x===6||y===2||y===4){let road=S.mode==='fire'?'#b5a185':'#b7ae99';if(y===2||y===4)poly(cctx,[[p.x-XW,p.y],[p.x,p.y-YH],[p.x+XW*.16,p.y-YH*.84],[p.x-XW*.84,p.y+YH*.16]],road,'#80786988',.5);if(x===3||x===6)poly(cctx,[[p.x-XW*.2,p.y-YH*.8],[p.x+XW*.78,p.y+YH*.22],[p.x+XW*.93,p.y+YH*.1],[p.x-XW*.05,p.y-YH*.90]],road,'#80786988',.5)}
  if(x===0&&S.mode==='water'){poly(cctx,[[p.x-XW,p.y],[p.x,p.y-YH],[p.x+XW*.18,p.y-YH*.75],[p.x-XW*.83,p.y+YH*.15]],'#4c8990','#46666b',1)}
 }
 for(let sum=0;sum<W+H;sum++)for(let y=0;y<H;y++){const x=sum-y;if(x<0||x>=W)continue;let p=pt(x,y),k=ck(x,y);
  if(byTile.has(k))continue;
  if(fuel.has(k)){tree(cctx,p.x-14,p.y,0.78,x*21+y*61);tree(cctx,p.x+15,p.y+5,0.62,x*11+y*31+20)}
  else if((x+y)%5===1&&x>0&&x<8&&y>0&&y<6){building(cctx,p.x,p.y+2,'cottage',.48)}
  else if(rnd(x*9+y)>0.6&&x>0)tree(cctx,p.x+18,p.y,0.42,x*9+y+7)
 }
}
function resizeBoard(){let r=board.getBoundingClientRect();const live=S.mode==='water'&&S.phase==='run';const h=live?(r.width<490?735:690):(r.width<490?650:570);if(board.height===h&&board.width===1000&&cache.height===h)return;CH=h;board.width=1000;board.height=CH;centerY=live?(h===735?236:214):(h===570?120:164);rebuildCache()}
function drawWork(c,p,d,k){const lev=d.level||1;
 ellipse(c,p.x,p.y+4,24,11,'#e3bf7447','#f2cc75',2);
 if(d.type==='shelter'){ellipse(c,p.x,p.y-3,25,14,null,'#f6d99a',2);c.save();c.globalAlpha=.32;ellipse(c,p.x,p.y-12,25,30,'#e8bb68');c.restore();line(c,[[p.x-21,p.y-4],[p.x,p.y-33],[p.x+21,p.y-4]],'#e9c17d',1.7)}
 else if(d.type==='ordinary'){
  if(S.mode==='water'){poly(c,[[p.x-23,p.y],[p.x+12,p.y-15],[p.x+22,p.y-10],[p.x-13,p.y+5]],'#c0b29b','#4a4e41',1.5);poly(c,[[p.x-13,p.y+5],[p.x+22,p.y-10],[p.x+22,p.y-18],[p.x-13,p.y-3]],'#9d8a68','#635940');for(let i=0;i<6;i++)line(c,[[p.x-10+i*5,p.y-4-i*2],[p.x-10+i*5,p.y+3-i*2]],'#645d4b',1)}
  else if(S.mode==='fire'){line(c,[[p.x-29,p.y+4],[p.x+25,p.y-8]],'#d9b07b',13);line(c,[[p.x-29,p.y+4],[p.x+25,p.y-8]],'#745d3a',1.2);for(let i=0;i<5;i++)line(c,[[p.x-20+i*10,p.y+1-i*2],[p.x-17+i*10,p.y-3-i*2]],'#b78f62',1)}
  else {poly(c,[[p.x-24,p.y+5],[p.x+22,p.y-12],[p.x+22,p.y-27],[p.x-24,p.y-10]],'#a8a794','#4f5b4d',1.6);for(let i=0;i<7;i++)line(c,[[p.x-23+i*7,p.y+4-i*2.6],[p.x-23+i*7,p.y-10-i*2.6]],'#4e5949',1)}
 }else{
  if(S.mode==='water'){ellipse(c,p.x,p.y,27,13,'#746c56','#f0d49a',2);ellipse(c,p.x,p.y-1,21,9,'#44777a','#c6e2d6',1.2);for(let i=0;i<4;i++)line(c,[[p.x-15,p.y-4+i*2],[p.x+13,p.y-5+i*2]],'#a9d0c4',.7)}
  else if(S.mode==='fire'){for(let x=-10;x<=10;x+=20){line(c,[[p.x+x,p.y],[p.x+x,p.y-18]],'#514b3b',2);ellipse(c,p.x+x,p.y-18,3,2,'#eee2b6','#443f36');for(let j=0;j<4;j++)line(c,[[p.x+x,p.y-18],[p.x+x+(j-1.5)*11,p.y-5]],'#c4e0dd99',1.2)}}
  else{tree(c,p.x-15,p.y,0.63,p.x+3);tree(c,p.x,p.y-8,.75,p.x+23);tree(c,p.x+16,p.y-12,.65,p.x+81);line(c,[[p.x-24,p.y+4],[p.x+24,p.y-14]],'#e8dbb28f',2)}
 }
 for(let i=0;i<d.charges;i++)ellipse(c,p.x-5*(d.charges-1)+i*10,p.y+17,3,3,'#eec66f','#554b37',.6);
 if(lev>1){c.font='bold 11px Arial';c.fillStyle='#fff0c7';c.fillText('×'+lev,p.x+18,p.y-14)}
}
function drawRoute(c,route,color,opacity=.8,dash=false){c.save();c.globalAlpha=opacity;c.setLineDash(dash?[7,6]:[]);const pts=route.map(([x,y])=>{let p=pt(x,y);return [p.x,p.y]});line(c,pts,color,4);c.setLineDash([]);for(let i=1;i<pts.length;i+=2){let [a,b]=pts[i-1],[x,y]=pts[i],dx=x-a,dy=y-b,ang=Math.atan2(dy,dx),q=[x-dx*.25,y-dy*.25];poly(c,[q,[q[0]-Math.cos(ang-.6)*10,q[1]-Math.sin(ang-.6)*10],[q[0]-Math.cos(ang+.6)*10,q[1]-Math.sin(ang+.6)*10]],color,null)}c.restore()}
function unitPosition(u,t){const idx=clamp(u.idx,0,u.route.length-1),a=u.route[Math.max(0,idx-1)],b=u.route[idx];let p=pt(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);return p}
function flame(c,x,y,size,type,t,seed){
 const col=types[type]?.color||'#ddad73',large=giant(type),isWing=winged(type),s=size*(large?1.58:1),hop=S.motion?Math.sin(t*5+seed)*3:0;y+=hop;
 c.save();c.translate(x,y);ellipse(c,0,6,s*.8,s*.32,'#58382763');
 // Distinct strokes: paws and hound snout, imp horns, moth wings; giants use longer silhouettes.
 if(type==='hound'||type==='stampede'){
  poly(c,[[-s*.95,0],[-s*.8,-s*.55],[-s*.15,-s*.68],[s*.15,-s*.45],[s*.72,-s*.55],[s*.85,-s*.05],[s*.3,s*.1],[-s*.4,s*.12]],col,'#593e2d',1.5);
  for(let i=0;i<4;i++)line(c,[[-s*.65+i*s*.39,-s*.05],[-s*.65+i*s*.39+(i%2?3:-3),s*.37]],'#70442e',2);
  poly(c,[[s*.26,-s*.48],[s*.38,-s],[s*.55,-s*.52],[s*.72,-s*.86],[s*.8,-s*.38]],col,'#6c4934');
  line(c,[[-s*.9,-s*.42],[-s*1.25,-s*.9],[-s*1.37,-s*.5]],'#dd9857',3);ellipse(c,s*.62,-s*.27,1.8,1.5,'#fff2c5')
 }else if(isWing){
  poly(c,[[0,-s*.15],[-s*1.08,-s*.9],[-s*.5,-s*.24],[-s*1.2,s*.1],[-s*.42,s*.18],[0,-s*.15],[s*1.08,-s*.9],[s*.5,-s*.24],[s*1.2,s*.1],[s*.42,s*.18]],col,'#7a5140',1.2);
  ellipse(c,0,-s*.25,s*.23,s*.53,col,'#754c37',1.3);ellipse(c,-s*.09,-s*.51,1.4,1.6,'#fff4d2');ellipse(c,s*.09,-s*.51,1.4,1.6,'#fff4d2')
 }else{
  poly(c,[[-s*.5,0],[-s*.68,-s*.5],[-s*.5,-s*.8],[-s*.28,-s*.68],[-s*.19,-s*1.2],[s*.04,-s*.85],[s*.29,-s*1.02],[s*.43,-s*.61],[s*.75,-s*.78],[s*.63,-s*.22],[s*.4,0]],col,'#76523a',1.6);
  ellipse(c,-s*.19,-s*.47,2.2,2.7,'#fff1c7');ellipse(c,s*.19,-s*.47,2.2,2.7,'#fff1c7');line(c,[[-s*.24,-s*.17],[s*.24,-s*.17]],'#6b4d36',1.3)
 }
 for(let j=0;j<4;j++){let a=rnd(seed+j*9),b=rnd(seed+j*15+2);ellipse(c,(a-.5)*size*2,-size*.7-b*size*1.2-(S.motion?Math.sin(t*2+j)*4:0),1.3,2.2,'#f2cf96b8')}
 c.restore()
}
function drawBossSky(c,t){
 const time=S.motion?t:0,mode=S.mode,phase=S.phase;
 if(scenic[mode]?.complete&&scenic[mode].naturalWidth)return;
 c.save();c.globalAlpha=phase==='run'?0.68:0.44;
 if(mode==='water'){
  // One continuous swell; face and ridged lobes occupy a remote horizon, not multiple independent blobs.
  let x=240+Math.sin(time*.4)*9,y=centerY-76;let grad=c.createLinearGradient(0,y-90,0,y+60);grad.addColorStop(0,'#b9d3c6');grad.addColorStop(.35,'#558a93');grad.addColorStop(1,'#2c505c');
  c.beginPath();c.moveTo(0,y+30);c.bezierCurveTo(50,y-46,95,y-12,122,y-54);c.bezierCurveTo(184,y-100,280,y-63,315,y-40);c.bezierCurveTo(360,y-5,370,y-70,420,y-18);c.bezierCurveTo(470,y-5,505,y+23,530,y+49);c.lineTo(0,y+65);c.closePath();c.fillStyle=grad;c.fill();c.strokeStyle='#b5d4cd88';c.lineWidth=3;c.stroke();
  for(let i=0;i<7;i++)line(c,[[20+i*37,y+18-i*5],[55+i*39,y-5-i*2],[94+i*42,y+12]],'#e1eadd66',1.7);
  line(c,[[x-39,y-20],[x-19,y-28],[x-8,y-17]],'#203a45',5);line(c,[[x+8,y-17],[x+24,y-28],[x+43,y-18]],'#203a45',5);
  line(c,[[x-13,y+7],[x+3,y+3],[x+19,y+9]],'#203a45',3);
 }else if(mode==='fire'){
  for(let i=0;i<18;i++){let x=28+i*47,y=centerY-35+Math.sin(i*.9)*15,s=13+rnd(i)*13;
   poly(c,[[x-s,y],[x-s*.42,y-s],[x-s*.1,y-s*.6],[x+s*.22,y-s*1.8],[x+s*.8,y-s*.72],[x+s,y]],'#ce875a99','#aa674a80',.9)}
 }else{
  // A single fixed length serpentine core with a fixed face and curved wake.
  const x=700+Math.sin(time*.22)*30,y=centerY-79;
  c.beginPath();c.moveTo(-20,y+24);c.bezierCurveTo(200,y-95,420,y+80,x,y-2);c.bezierCurveTo(790,y-50,890,y-55,1020,y-15);
  c.lineCap='round';c.lineWidth=66;c.strokeStyle='#d1c8d5a8';c.stroke();c.lineWidth=43;c.strokeStyle='#686576b8';c.stroke();c.lineWidth=2;c.strokeStyle='#eee7e8';c.stroke();
  line(c,[[x+8,y-14],[x+23,y-18],[x+32,y-12]],'#434653',4);line(c,[[x+44,y-14],[x+59,y-20],[x+71,y-16]],'#434653',4);
  for(let i=0;i<4;i++){c.beginPath();c.moveTo(170,y+20+i*10);c.bezierCurveTo(430,y-36+i*15,610,y+65-i*6,960,y-9+i*11);c.strokeStyle='#ede8e7a3';c.lineWidth=1.3;c.stroke()}
 }
 c.restore()
}
function drawWaterBody(c,sim,t,interp){floodMetrics=window.FloodArt?.render(c,sim,pt,t,interp,S.wave,1000,CH,S.motion)||null}
function drawGale(c,sim,t,interp){
 const core=sim.units.find(u=>u.type==='gale'&&u.idx>=0&&!u.finished)||sim.units.find(u=>u.type==='gale'&&u.idx>=0);if(core){
 const p=unitPosition(core,interp),a=core.route[Math.max(0,core.idx-1)],b=core.route[Math.max(0,core.idx)],pa=pt(...a),pb=pt(...b),dx=pb.x-pa.x||50,dy=pb.y-pa.y,ang=Math.atan2(dy,dx);
 c.save();c.translate(p.x,p.y-15);c.rotate(ang);c.globalAlpha=0.85;
 // Constant dimensions despite pressure changes.
 for(let i=0;i<6;i++){c.beginPath();c.moveTo(-98,-10+i*4);c.bezierCurveTo(-55,-37+i*7,-15,32-i*5,22,-6+i*3);c.lineWidth=11-i*.8;c.lineCap='round';c.strokeStyle=i%2?'#d5ccdda9':'#857e99b9';c.stroke()}
 ellipse(c,10,-4,23,15,'#bab3ca','#e8dfe5',1.8);line(c,[[1,-8],[7,-11],[11,-6]],'#4b485f',2.2);line(c,[[14,-7],[19,-11],[23,-8]],'#4b485f',2.2);line(c,[[9,3],[16,0],[20,4]],'#5c506b',1.8);c.restore()
 }
 for(const u of sim.units.filter(u=>u.type==='eddy'&&u.idx>=0&&!u.finished)){const p=unitPosition(u,interp);c.save();c.translate(p.x,p.y);for(let i=0;i<3;i++){c.beginPath();c.arc(0,-6,11+i*3,t+i,Math.PI*1.65+t+i);c.strokeStyle='#e2d7e6bb';c.lineWidth=2-i*.4;c.stroke()}c.restore()}
}
let flashParticles=[],lastDraw=0;
function draw(tstamp){
 if(tstamp-lastDraw<(S.motion?30:100)){frame=requestAnimationFrame(draw);return}lastDraw=tstamp;
 const t=tstamp/1000,interp=S.motion?clamp((tstamp-lastStep)/(S.mode==='water'?900:640),0,1):1;
 if(window.StormScene?.ready){
  try{window.StormScene.render(S,configs[S.mode],t,interp,wakeMap[S.wave],floodContacts,flashParticles);floodMetrics=window.StormScene.metrics.flood;floodContacts=floodContacts.filter(e=>tstamp-e.start<1250);flashParticles=flashParticles.filter(e=>tstamp-e.start<1000);frame=requestAnimationFrame(draw);return}
  catch(e){console.warn('3D scene render unavailable; resuming illustrated map.',e);window.StormScene.ready=false;document.body.classList.remove('world-ready');board.removeAttribute('aria-hidden')}
 }
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,1000,CH);
 camera={zoom:1,x:0,y:0};
 if(S.mode==='water'&&S.phase==='run'&&S.motion&&focusHit){const age=(tstamp-focusHit.start)/950;if(age<1){const z=1+Math.sin(Math.PI*clamp(age,0,1))*.055,p=pt(...parse(focusHit.k));camera={zoom:z,x:(1-z)*p.x,y:(1-z)*p.y}}}
 ctx.setTransform(camera.zoom,0,0,camera.zoom,camera.x,camera.y);ctx.drawImage(cache,0,0);drawBossSky(ctx,t);
 // The board is authoritative: forecast lanes are drawn from the same routes used by simulation.
 const cfg=configs[S.mode],routes=cfg.w[S.wave];
 if(S.phase==='plan'){for(const r of routes)drawRoute(ctx,r.p,cfg.theme,.86);if(S.mode==='wind')for(const r of Object.values(wakeMap[S.wave]))drawRoute(ctx,r,cfg.theme,.56,true)}
 else if(S.phase==='run')for(const r of routes)drawRoute(ctx,r.p,cfg.theme,.24)
 if(S.mode==='water'&&S.phase==='run'&&S.tool==='crew'){for(const k of upcomingWater()){const p=pt(...parse(k));diamond(ctx,p.x,p.y,53,24,'#e7ca6f50','#f0d38b')}}
 if(S.phase==='plan'&&S.recommend){const p=pt(...parse(S.recommend.k)),pulse=S.motion?Math.sin(t*3.5)*.15+.85:1;
  ctx.save();ctx.globalAlpha=pulse;diamond(ctx,p.x,p.y,55,25,'#ecd18576','#ffdfa0');diamond(ctx,p.x,p.y,47,21,null,'#e1ad43');ctx.font='bold 13px Arial';ctx.textAlign='center';ctx.strokeStyle='#31423a';ctx.lineWidth=3;ctx.strokeText('BUILD',p.x,p.y-3);ctx.fillStyle='#fff1c3';ctx.fillText('BUILD',p.x,p.y-3);ctx.restore()}
 if(hover&&S.paths.has(ck(hover.x,hover.y))&&S.phase==='plan'){const p=pt(hover.x,hover.y);diamond(ctx,p.x,p.y,49,22,'#f5e2a66b','#f5ce71',2)}
 if(S.selected){const p=pt(...parse(S.selected));diamond(ctx,p.x,p.y,49,22,'#f5e2a632','#f8e6b3',2.1)}
 if(canvasFocus&&cursor){const p=pt(cursor.x,cursor.y);diamond(ctx,p.x,p.y,48,21,null,'#fbf5da',1.8)}
 if(S.sim&&S.phase==='run'&&S.mode==='water'){drawWaterBody(ctx,S.sim,t,interp);if(S.tool==='crew')for(const k of upcomingWater()){const p=pt(...parse(k));diamond(ctx,p.x,p.y,53,24,'#e7ca6f35','#ffe0a0')}}
 for(let l of landmarks){const p=pt(l.x,l.y),dead=S.health[l.id]===0;if(l.kind==='power')power(ctx,p.x,p.y,dead);else building(ctx,p.x,p.y,l.kind,l.kind==='school'?1.38:1.14,dead);
  const label=l.label;ctx.font='bold 16px Georgia';const tw=ctx.measureText(label).width+16;ctx.fillStyle=dead?'#9b745f':'#f0e4cb';ctx.strokeStyle='#595848';ctx.lineWidth=1;ctx.fillRect(p.x-tw/2,p.y-53,tw,22);ctx.strokeRect(p.x-tw/2,p.y-53,tw,22);ctx.fillStyle='#29372e';ctx.textAlign='center';ctx.fillText(label,p.x,p.y-37);ctx.textAlign='start';
  ellipse(ctx,p.x,p.y+13,16,7,'#28392ec0');for(let i=0;i<6;i++)ellipse(ctx,p.x-12+i*4.8,p.y+13,1.9,2.9,i<S.health[l.id]?'#a9c890':'#996956')
 }
 for(const[k,d]of Object.entries(S.defs))drawWork(ctx,pt(...parse(k)),d,k);
 if(S.sim&&S.phase==='run'){
  const sim=S.sim;
  for(let [k]of Object.entries(sim.crew)){const p=pt(...parse(k));ellipse(ctx,p.x,p.y+4,23,11,'#e3d4a34d','#fff2be',2);ctx.fillStyle='#fff0c1';ctx.font='bold 11px Arial';ctx.fillText('CREW',p.x-15,p.y+6)}
  
  if(S.mode==='fire')for(const u of sim.units.filter(u=>u.idx>=0&&!u.finished)){let p=unitPosition(u,interp),off=(u.id%4-1.5)*8;flame(ctx,p.x+off,p.y-(winged(u.type)?12:0),9+Math.min(5,u.pressure*.8),u.type,t,u.id);ctx.font='bold 10px Arial';ctx.fillStyle='#fff0cb';ctx.fillText(String(u.pressure),p.x+off-2,p.y-20)}
  if(S.mode==='wind')drawGale(ctx,sim,t,interp)
 }
 if(S.mode==='water'&&S.phase==='run'&&window.FloodArt){
  for(const e of floodContacts){const age=clamp((tstamp-e.start)/1250,0,1),xy=pt(...parse(e.k));if(age<1){
   if(e.type==='absorb'&&e.work==='ordinary'&&e.remaining===0)drawWork(ctx,xy,{type:'ordinary',level:1,charges:0},e.k);
   if(e.type==='crew'){ctx.save();ctx.translate(xy.x,xy.y);ellipse(ctx,0,6,13,6,'#302f2f88');for(let i=0;i<2;i++){let x=-5+i*12;line(ctx,[[x,3],[x,-14]],'#ba7e39',6);ellipse(ctx,x,-18,5,4,'#f5ce7d','#4e503d');line(ctx,[[x,-9],[x+13,-6]],'#bda778',2)}ctx.restore()}
   window.FloodArt.splash(ctx,xy,age,e.amount,S.motion,e.type==='impact');
  }}floodContacts=floodContacts.filter(e=>tstamp-e.start<1250)}
 for(const p of flashParticles){const age=(tstamp-p.start)/800;if(age>1)continue;let xy=pt(...parse(p.k));ctx.save();ctx.globalAlpha=1-age;ellipse(ctx,xy.x,xy.y-4,8+age*33,5+age*13,null,p.type==='impact'?'#d89c75':'#f0e2ae',2.5);if(p.amount){ctx.font='bold 16px Arial';ctx.textAlign='center';ctx.fillStyle=p.type==='impact'?'#f4c0a0':'#f9e6a4';ctx.fillText((p.type==='growth'?'+':'−')+p.amount,xy.x,xy.y-25-age*18)}ctx.restore()}
 flashParticles=flashParticles.filter(p=>tstamp-p.start<850);
 if(S.motion){ctx.save();ctx.globalAlpha=.22;for(let i=0;i<34;i++){let xx=(rnd(i*47)*1100+(S.mode==='wind'?t*48:0))%1100-50,yy=(rnd(i*19)*CH+t*(S.mode==='water'?33:9))%CH;if(S.mode==='water')line(ctx,[[xx,yy],[xx-6,yy+18]],'#c8dedb',1);else if(S.mode==='fire')ellipse(ctx,xx,yy,1.2,2,'#e7c192');else line(ctx,[[xx,yy],[xx+14,yy-3]],'#dfd8e5',1)}ctx.restore()}
 ctx.setTransform(1,0,0,1,0,0);frame=requestAnimationFrame(draw)
}
const icons={
ordinary:'<svg viewBox="0 0 64 48"><path d="M4 35L44 17l16 9-40 18Z" fill="#b49e7e" stroke="#5b5447"/><path d="m20 44 40-18V12L20 30Z" fill="#8c7b61" stroke="#514c41"/><path d="m4 35 16 9V30L4 21Z" fill="#b49e7e" stroke="#514c41"/><path d="m25 28v14m8-18v14m8-18v14m8-18v14" stroke="#5c584a"/></svg>',
special:'<svg viewBox="0 0 64 48"><ellipse cx="32" cy="27" rx="28" ry="16" fill="#9f9577" stroke="#504c3f" stroke-width="2"/><ellipse cx="32" cy="25" rx="22" ry="11" fill="#65908b" stroke="#ece2bb"/><path d="m17 24 29-2m-29 6 29-2" stroke="#b8d1bd"/></svg>',
shelter:'<svg viewBox="0 0 64 48"><path d="M10 23v20h44V23L32 4Z" fill="#d5c5a4" stroke="#514a3c"/><path d="M5 25 32 3l27 22H49L32 11 15 25Z" fill="#827b68" stroke="#4d493f"/><path d="M25 24h14v19H25Z" fill="#7f6e55" stroke="#514a3c"/><rect x="16" y="26" width="7" height="8" fill="#e9bb6e"/><rect x="41" y="26" width="7" height="8" fill="#e9bb6e"/></svg>'
};
function toolIcon(id){if(id==='shelter')return icons.shelter;if(S.mode==='fire'&&id==='special')return '<svg viewBox="0 0 64 48"><path d="M32 12v31" stroke="#544b3b" stroke-width="4"/><ellipse cx="32" cy="12" rx="7" ry="4" fill="#b99c67" stroke="#514b3b"/><path d="M32 13Q16 4 4 35m28-22Q48 4 60 35m-28-22Q20 15 18 37m14-24Q45 18 46 38" stroke="#75a5a6" stroke-width="2" fill="none" stroke-dasharray="3 4"/></svg>';if(S.mode==='fire'&&id==='ordinary')return '<svg viewBox="0 0 64 48"><path d="M0 34 47 7l16 11-47 28Z" fill="#b99e71" stroke="#7a6846"/><path d="m5 5 3 9 6-5-4 12m15-14 3 6 5-2m19 15 2 6 6-5m-23 8 4 5" fill="none" stroke="#776b4b" stroke-width="3"/></svg>';if(S.mode==='wind'&&id==='special')return '<svg viewBox="0 0 64 48"><path d="m16 43 2-26m14 27 1-23m14 23 1-25" stroke="#665741" stroke-width="3"/><g fill="#778268" stroke="#465748"><ellipse cx="17" cy="16" rx="13" ry="11"/><ellipse cx="32" cy="13" rx="15" ry="12"/><ellipse cx="47" cy="17" rx="12" ry="11"/></g><path d="M1 8q22-4 38 3M0 26q22 7 42-3" stroke="#c9d2c2" stroke-width="2" fill="none"/></svg>';return icons[id]}
function story(img,title,desc,kicker='FIELD DISPATCH'){const image=$('storyImage');if(image.getAttribute('src')!==art(img)){image.src=art(img);image.alt=title+' — original field illustration'}$('storyKicker').textContent=kicker;$('storyTitle').textContent=title;$('storyText').textContent=desc}
function flash(img,title,desc){if(!S.motion)return;$('flashImg').src=art(img);$('flashImg').alt='';$('flashTitle').textContent=title;$('flashText').textContent=desc;$('comicFlash').hidden=false;clearTimeout(S.flashTimer);S.flashTimer=setTimeout(()=>$('comicFlash').hidden=true,1850)}
function toast(s){const el=$('toast');el.textContent=s;el.classList.add('visible');clearTimeout(S.toastTimer);S.toastTimer=setTimeout(()=>el.classList.remove('visible'),1800)}
function log(s){$('log').textContent=s}
function computeForecast(){S.forecast=simulate(S.mode,S.wave,S.health,S.defs);S.paths=pathsFor(S.mode,S.wave)}
function suggestPlacement(){const type=S.tool,sp=spec(type,S.mode);if(S.phase!=='plan'||S.fund<sp.cost)return null;let chosen=null;
 for(const k of S.paths){if(S.defs[k]||((type==='shelter')!==byTile.has(k)))continue;
  let defs=clone(S.defs);defs[k]={type,level:1,charges:sp.charges};const f=simulate(S.mode,S.wave,S.health,defs);const saved=S.forecast.damage-f.damage,[x,y]=parse(k),interior=Math.min(x,W-1-x,y,H-1-y),score=saved*5+(S.forecast.growth-f.growth)*1.1+(f.absorbed-S.forecast.absorbed)*.1+interior*.0002;
  if(!chosen||score>chosen.score+.00001)chosen={k,score,saved,damage:f.damage};
 }return chosen}
function upcomingWater(){const keys=new Set();if(!S.sim||S.phase!=='run')return keys;for(const u of S.sim.units){if(u.finished)continue;for(const p of u.route.slice(u.idx+1))keys.add(ck(...p))}return keys}
function updateCoach(){
 const plan=S.phase==='plan',run=S.phase==='run';S.recommend=plan?suggestPlacement():null;
 document.body.classList.toggle('water-live',S.mode==='water'&&run);document.body.dataset.phase=S.phase;
 $('firstAction').hidden=!plan;$('suggested').disabled=!S.recommend;$('quickFace').disabled=!plan;
 const sp=spec(S.tool,S.mode),placed=Object.keys(S.defs).length>0;
 $('quickFace').classList.toggle('waiting',!placed);$('quickFace').textContent='Face wave '+(S.wave+1)+' →';
 $('suggested').textContent=S.recommend?'Build suggested · '+sp.cost:'No legal placement';
 $('instructTitle').textContent=S.lastBuild||(!placed?'1. Stop the threat before it reaches town.':'Build another defence, or face the wave.');
 $('instructText').textContent=S.recommend?(sp.name+' selected. Tap gold square or Build suggested'+(S.recommend.saved>0?' to prevent '+S.recommend.saved+' damage.':'.')):(placed?'No more selected defences can be built. Face the wave when ready.':'Choose a different defence, or face the wave.');
 if(run){$('impactRibbon').hidden=S.mode!=='water';if(S.mode==='water'&&!S.impactMessage){$('impactTitle').textContent='The Deluge advances';$('impactNote').textContent='Follow the moving water. Tap Pump crew if you have credits.';$('impactValue').textContent='WAVE '+(S.wave+1)+'/5'}}
 else {$('impactRibbon').hidden=true;focusHit=null;floodMetrics=null}
 requestAnimationFrame(resizeBoard)
}

function renderTools(){const panel=$('tools');panel.innerHTML=['ordinary','special','shelter'].map(type=>{let sp=spec(type,S.mode);return '<button type="button" class="tool '+(S.tool===type?'active':'')+'" data-tool="'+type+'" aria-pressed="'+(S.tool===type)+'" '+(S.phase!=='plan'?'disabled':'')+'><span class="icon">'+toolIcon(type)+'</span><b>'+sp.name+'</b><small>'+sp.desc+' · 2 uses</small><span class="cost">'+sp.cost+'</span></button>'}).join('');
 panel.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{S.tool=b.dataset.tool;S.selected=null;S.lastBuild=null;updateUI()})
}
function updateUI(){
 const cfg=configs[S.mode];if(S.phase==='plan')computeForecast();
 const forecast=S.phase==='plan'?S.forecast:S.sim;
 $('phaseLabel').textContent=(S.phase==='plan'?'WARNING':S.phase==='run'?'IMPACT':'FIELD REPORT')+' • WAVE '+(S.wave+1)+' / 5';
 $('bossName').textContent=cfg.name;$('fund').textContent=S.fund;$('integrity').textContent=total()+'/24';$('forecast').textContent=forecast?forecast.damage:'—';
 $('lossLabel').textContent=S.phase==='plan'?'EXPECTED DAMAGE':'WAVE DAMAGE';
 $('forecast').style.color=forecast?.damage?'var(--danger)':'var(--accentdark)';
 $('landmarks').innerHTML=landmarks.map(l=>{let h=S.health[l.id],p=S.phase==='plan'?forecast.hp[l.id]:h;return '<div class="marker '+(!h?'dead':'')+'" data-landmark="'+l.id+'"><b>'+l.label+'</b><div class="hp">'+Array.from({length:6},(_,i)=>'<i class="'+(i<p?'live':i<h?'risk':'')+'"></i>').join('')+'</div><small>'+h+'/6'+(p<h?' → '+p:'')+'</small></div>'}).join('');
 renderTools();const d=S.selected&&S.defs[S.selected];
 $('upgrade').disabled=S.phase!=='plan'||!d||d.level>=3||S.fund<2;$('remove').disabled=S.phase!=='plan'||!d;
 $('crew').disabled=S.phase!=='run'||S.ending||S.crewUsed||S.fund<2;$('crew').textContent=S.crewUsed?'Crew deployed':cfg.crew+' · 2';$('crew').classList.toggle('selected',S.tool==='crew');
 $('start').disabled=S.phase!=='plan';$('start').textContent=S.phase==='plan'?'Face wave '+(S.wave+1)+' →':S.phase==='run'?'Weathering…':'Campaign complete';
 $('skip').hidden=S.phase!=='run';$('skip').disabled=S.phase!=='run';
 $('toolHint').textContent=S.phase==='plan'?(d?spec(d.type,S.mode).name+' • L'+d.level+' • '+d.charges+' uses left':'Choose a defence, then tap a highlighted tile.'):S.phase==='run'?'Impact underway. A crew can intervene.':'Replay or choose another campaign.';
 $('fieldTag').textContent=S.phase==='plan'?'Gold = suggested • coloured line = threat route':S.phase==='run'?(S.tool==='crew'?'Tap a future path for pump crew':'Watch your defences meet the threat'):'The storm has passed';
 $('forecastDetail').textContent=S.phase==='plan'?(forecast.damage===0?'No predicted damage this wave.':forecast.damage+' integrity at risk. '+(S.mode==='fire'?forecast.growth+' projected new sprites.':S.mode==='wind'?forecast.wakes+' predicted wake eddies.':'')):('Pressure absorbed: '+(forecast?.absorbed||0)+(S.mode==='fire'?' · sprites born: '+(forecast?.growth||0):S.mode==='wind'?' · wake eddies: '+(forecast?.wakes||0):''));
 $('crewHint').textContent=S.crewUsed?'Crew used this wave.':'One extra crew per wave (2 credits).';
 updateCoach();
}
function reset(mode){clearTimeout(S.flashTimer);$('comicFlash').hidden=true;S.mode=mode;S.wave=0;S.fund=8;S.health=Object.fromEntries(landmarks.map(l=>[l.id,6]));S.defs={};S.phase='plan';S.tool='ordinary';S.selected=null;S.crewUsed=false;S.sim=null;S.history=[];S.ending=false;S.endAt=0;S.lastBuild=null;S.impactMessage=false;S.paths=pathsFor(mode,0);flashParticles=[];floodContacts=[];focusHit=null;const cfg=configs[mode];document.documentElement.style.setProperty('--accent',cfg.theme);document.documentElement.style.setProperty('--accentdark',cfg.dark);
 $('result').open&&$('result').close();document.querySelectorAll('.mode').forEach(b=>{b.classList.toggle('active',b.dataset.mode===mode);b.setAttribute('aria-pressed',b.dataset.mode===mode)});
 story(mode==='water'?'deluge-warning':mode==='wind'?'gale-warning':'ember-reveal',cfg.warning,cfg.desc,'THE WARNING');log('Five waves. Complete with three landmarks and at least 12 integrity.');rebuildCache();updateUI();
}
function selectCell(x,y){let k=ck(x,y);if(x<0||x>=W||y<0||y>=H)return;S.selected=k;cursor={x,y};
 if(S.phase==='run'){
  if(S.tool!=='crew'){toast('Select a crew response first.');return}
  if(S.ending||S.crewUsed||S.fund<2){toast('No crew response is available.');return}
  if(!S.paths.has(k)){toast('Choose a forecast lane or threatened landmark.');return}
  if(S.mode==='water'&&!upcomingWater().has(k)){toast('The flood has already passed here. Choose a glowing future tile.');return}
  S.crewUsed=true;S.fund-=2;S.sim.crew[k]={type:'crew',level:1,charges:1};S.tool='ordinary';story(configs[S.mode].prefix+'-crew','The crew takes position.','A response will absorb up to five pressure when the threat reaches this square.','ON THE GROUND');flash(configs[S.mode].prefix+'-crew','Crew deployed','Response at '+(byTile.get(k)?.label||'forecast lane'));log('Crew waiting at '+(byTile.get(k)?.label||'the selected lane')+'.');updateUI();return
 }
 if(S.phase!=='plan')return;
 if(S.defs[k]){log(spec(S.defs[k].type,S.mode).name+' selected. Upgrade or recover works.');updateUI();return}
 if(!S.paths.has(k)){toast('Place on a glowing forecast square.');updateUI();return}
 const landmark=byTile.has(k);
 if(S.tool==='shelter'&&!landmark){toast('Shelters belong on a landmark.');updateUI();return}
 if(S.tool!=='shelter'&&landmark){toast('Use a shelter on this landmark.');updateUI();return}
 const sp=spec(S.tool,S.mode);if(S.fund<sp.cost){toast('Not enough works credits.');updateUI();return}
 const before=S.forecast.damage;S.fund-=sp.cost;S.defs[k]={type:S.tool,level:1,charges:sp.charges};const after=simulate(S.mode,S.wave,S.health,S.defs).damage;S.lastBuild=sp.name+' built! Expected damage '+before+' → '+after+'.';log(sp.name+' absorbs '+sp.absorb+' pressure per use ('+sp.charges+' uses). Forecast: '+before+' → '+after+'.');updateUI()
}
function upgrade(){let d=S.selected&&S.defs[S.selected];if(S.phase!=='plan'||!d||S.fund<2||d.level>=3)return;S.fund-=2;d.level++;d.charges++;S.lastBuild=spec(d.type,S.mode).name+' upgraded. More pressure absorbed.';log(spec(d.type,S.mode).name+' upgraded: +1 pressure absorption and one use.');updateUI()}
function recover(){let d=S.selected&&S.defs[S.selected];if(S.phase!=='plan'||!d)return;const sp=spec(d.type,S.mode),cost=sp.cost+2*(d.level-1),max=sp.charges+d.level-1,refund=Math.floor(cost*d.charges/max);S.fund+=refund;delete S.defs[S.selected];S.lastBuild='Defence removed. '+refund+' credits returned.';log('Works recovered: '+refund+' credits.');updateUI()}
function begin(){if(S.phase!=='plan')return;S.phase='run';S.tool='ordinary';S.selected=null;S.crewUsed=false;S.sim=createSim(S.mode,S.wave,S.health,S.defs);S.defs=S.sim.defs;S.health=S.sim.hp;S.lastComic='';S.hasHold=false;S.hasGrowth=false;S.hasWake=false;S.seenTypes=new Set();S.impactMessage=false;S.lastBuild=null;floodContacts=[];focusHit=null;let cfg=configs[S.mode];
 if(S.wave===4){story(cfg.prefix+'-reveal','The final front.','The largest encounter has arrived. Every working landmark matters.','FINAL WAVE');flash(cfg.prefix+'-reveal','The final front.','Wave 5 — all remaining works are in play.')}
 else if(S.mode==='fire'){const lead=cfg.w[S.wave][0].type,ty=types[lead];story(ty.art,ty.desc,'Forecast: '+(giant(lead)?'Giant variants withstand ordinary firebreaks.':winged(lead)?'Winged sprites evade part of ordinary break capacity.':'Fuel can produce additional real sprites.'),'THREAT SIGHTED');flash(ty.art,ty.desc,'Watch the fuel lanes')}
 else story(cfg.prefix+'-warning',cfg.name+' advances.',cfg.desc,'THE FRONT');
 lastStep=performance.now();animStart=lastStep;log('Wave '+(S.wave+1)+' has begun.');updateUI();resizeBoard()
}
function dispatchEvent(e,fast){
 const cfg=configs[S.mode];if(S.mode==='water'&&!fast&&e.k&&['absorb','crew','impact'].includes(e.type)){const now=performance.now(),name=e.type==='impact'?landmarks.find(l=>l.id===e.landmark)?.label:spec(e.work,S.mode).name;S.impactMessage=true;
  $('impactTitle').textContent=e.type==='impact'?name+' hit':name+' holds';$('impactNote').textContent=e.type==='impact'?'Water reached this landmark.':'Water pressure absorbed at the highlighted location.';$('impactValue').textContent=e.type==='impact'?'−'+e.amount+' health':'−'+e.amount+' pressure';
  if(S.motion){floodContacts.push({...e,start:now});if(!focusHit||now-focusHit.start>500)focusHit={k:e.k,start:now}}
 }if(S.motion&&!fast&&e.k)flashParticles.push({k:e.k,type:e.type,amount:e.amount,start:performance.now()});
 if(e.type==='arrival'&&giant(e.unit)&&!S.seenTypes.has(e.unit)){S.seenTypes.add(e.unit);const ty=types[e.unit];story(ty.art,ty.desc+' arrives.','Larger sprites resist ordinary firebreaks. Cooling and a crew can reduce their pressure.','GIANT VARIANT');if(!fast)flash(ty.art,ty.desc,'A new giant variant enters the lane');}
 else if(e.type==='absorb'||e.type==='crew'){let sp=spec(e.work,S.mode);log(sp.name+' absorbed '+e.amount+' pressure'+(e.remaining===0?' • used up.':'.'));
  if(!S.hasHold&&e.amount>0){S.hasHold=true;story(cfg.prefix+'-holds',e.type==='crew'?'The response holds.':'The line holds.',sp.name+' absorbed '+e.amount+' pressure. This is a local success, not a guarantee for every landmark.','PROTECTIVE WORKS');if(!fast)flash(cfg.prefix+'-holds','The line holds','−'+e.amount+' pressure at the selected work')}
 }else if(e.type==='growth'){log('Fuel spawned a '+types[e.child].desc.toLowerCase()+'.');if(!S.hasGrowth){S.hasGrowth=true;story(types[e.child].art,'The brood multiplies.','A new '+types[e.child].desc.toLowerCase()+' has entered the lane. Cooling at fuel squares prevents it.','THREAT GROWTH');if(!fast)flash(types[e.child].art,'A new sprite','Fuel square produced an extra entity')}}
 else if(e.type==='wake'){log('Gale wake eddy formed • '+e.amount+' pressure.');if(!S.hasWake){S.hasWake=true;story('gale-warning','The wake turns inland.','A separate small eddy follows the forecast branch while the main core continues its sweep.','WAKE ALERT')}}
 else if(e.type==='impact'){const l=landmarks.find(x=>x.id===e.landmark);log(e.amount?l.label+' lost '+e.amount+' integrity.':l.label+' held at impact.')}
}
function tick(fast=false){if(S.phase!=='run')return;const events=stepSim(S.sim);for(const e of events)dispatchEvent(e,fast);if(!fast)lastStep=performance.now();if(!S.sim.active){if(S.mode==='water'&&!fast&&S.motion){S.ending=true;S.endAt=performance.now()+1000;updateUI();return}finish();return}if(!fast)updateUI()}
function finish(){S.ending=false;S.endAt=0;let sim=S.sim;S.history.push({wave:S.wave+1,damage:sim.damage,absorbed:sim.absorbed,growth:sim.growth,wakes:sim.wakes,integrity:total(),open:openCount()});S.defs=clone(sim.defs);S.health=clone(sim.hp);
 if(S.wave>=4){S.phase='end';S.tool='ordinary';S.selected=null;const won=total()>=12&&openCount()>=3;
  story(configs[S.mode].prefix+'-crew',won?'Dawn over the town.':'The town needs rebuilding.',total()+'/24 integrity · '+openCount()+'/4 landmarks operating.','FIELD REPORT');log(won?'Campaign held.':'Campaign lost. Try different placements.');
  $('resultHeading').textContent=won?'The town held.':'Rebuild, then return.';$('resultBody').textContent=total()+'/24 integrity, '+openCount()+'/4 landmarks stayed open. '+(won?'You protected a functioning town through five waves.':'Three functioning landmarks and 12 integrity are required to hold.');$('resultMarks').innerHTML=S.history.map(h=>'Wave '+h.wave+': '+h.integrity+'/24 remaining • absorbed '+h.absorbed+' • loss '+h.damage).join('<br>');updateUI();$('result').showModal();return
 }
 const income=9+(openCount()===4?2:openCount()===3?1:0);S.fund+=income;S.wave++;S.phase='plan';S.tool='ordinary';S.selected=null;S.sim=null;S.crewUsed=false;S.lastBuild=null;flashParticles=[];floodContacts=[];story(configs[S.mode].prefix+'-crew','Rebuild before the next front.','Wave '+S.wave+' ended with '+total()+'/24 integrity. '+income+' new works credits are available. Surviving defences carry forward.','BETWEEN WAVES');log('Wave '+S.wave+' complete. '+income+' works added.');updateUI();
}
function fromClient(cx,cy){if(window.StormScene?.ready)return window.StormScene.pick(cx,cy);const r=board.getBoundingClientRect(),x=((cx-r.left)*1000/r.width-camera.x)/camera.zoom,y=((cy-r.top)*CH/r.height-camera.y)/camera.zoom,A=(x-500)/XW+1,B=(y-centerY)/YH;const gx=Math.round((A+B)/2),gy=Math.round((B-A)/2);return gx>=0&&gx<W&&gy>=0&&gy<H?{x:gx,y:gy}:null}
board.addEventListener('pointermove',e=>{hover=fromClient(e.clientX,e.clientY);if(hover){const k=ck(hover.x,hover.y),l=byTile.get(k);$('cellInfo').textContent=l?l.label:fuel.has(k)&&S.mode==='fire'?'Fuel square':S.paths.has(k)?'Forecast lane':'Unthreatened tile'}});
board.addEventListener('pointerleave',()=>hover=null);board.addEventListener('click',e=>{const p=fromClient(e.clientX,e.clientY);if(p)selectCell(p.x,p.y)});
board.addEventListener('focus',()=>canvasFocus=true);board.addEventListener('blur',()=>canvasFocus=false);board.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter',' '].includes(e.key)){e.preventDefault();if(e.key==='ArrowUp')cursor.y=Math.max(0,cursor.y-1);if(e.key==='ArrowDown')cursor.y=Math.min(H-1,cursor.y+1);if(e.key==='ArrowLeft')cursor.x=Math.max(0,cursor.x-1);if(e.key==='ArrowRight')cursor.x=Math.min(W-1,cursor.x+1);if(e.key==='Enter'||e.key===' ')selectCell(cursor.x,cursor.y);$('cellInfo').textContent='Tile '+(cursor.x+1)+', '+(cursor.y+1)+' • '+(S.paths.has(ck(cursor.x,cursor.y))?'forecast':'clear')}});
const worldCanvas=$('world3d');worldCanvas.addEventListener('pointermove',e=>{const p=fromClient(e.clientX,e.clientY);if(p){const k=ck(p.x,p.y),l=byTile.get(k);$('cellInfo').textContent=l?l.label:S.paths.has(k)?'Forecast path':'Clear terrain';worldCanvas.style.cursor=S.paths.has(k)?'crosshair':'default'}});worldCanvas.addEventListener('click',e=>{const p=fromClient(e.clientX,e.clientY);if(p)selectCell(p.x,p.y)});
worldCanvas.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter',' '].includes(e.key)){e.preventDefault();if(e.key==='ArrowUp')cursor.y=Math.max(0,cursor.y-1);if(e.key==='ArrowDown')cursor.y=Math.min(H-1,cursor.y+1);if(e.key==='ArrowLeft')cursor.x=Math.max(0,cursor.x-1);if(e.key==='ArrowRight')cursor.x=Math.min(W-1,cursor.x+1);if(e.key==='Enter'||e.key===' ')selectCell(cursor.x,cursor.y);else{S.selected=ck(cursor.x,cursor.y);updateUI()}}});
$('viewBtn').onclick=()=>{if(window.StormScene?.ready){const view=window.StormScene.toggleView();$('viewBtn').textContent=view==='scenic'?'View: cinematic':'View: wide'}};
document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>reset(b.dataset.mode));$('upgrade').onclick=upgrade;$('remove').onclick=recover;$('crew').onclick=()=>{if(S.phase==='run'&&!S.ending&&!S.crewUsed&&S.fund>=2){S.tool='crew';log(S.mode==='water'?'Tap a glowing future tile. The crew absorbs five pressure there.':'Choose a forecast lane or threatened landmark for crew response.');updateUI()}};$('start').onclick=begin;$('quickFace').onclick=begin;$('suggested').onclick=()=>{if(S.recommend){const [x,y]=parse(S.recommend.k);selectCell(x,y)}};$('skip').onclick=()=>{let i=0;while(S.phase==='run'&&i++<50)tick(true)};$('replay').onclick=()=>reset(S.mode);$('next').onclick=()=>reset(S.mode==='water'?'fire':S.mode==='fire'?'wind':'water');$('guideBtn').onclick=()=>$('guide').showModal();$('guideClose').onclick=()=>$('guide').close();
function applyMotion(){document.body.classList.toggle('reduced',!S.motion);$('motion').textContent='Motion: '+(S.motion?'on':'reduced');$('motion').setAttribute('aria-pressed',String(!S.motion));if(!S.motion)$('comicFlash').hidden=true}
$('motion').onclick=()=>{S.motion=!S.motion;applyMotion()};
window.addEventListener('resize',resizeBoard);new ResizeObserver(resizeBoard).observe(board);
setInterval(()=>{if(S.phase==='run'){if(S.ending){if(performance.now()>S.endAt)finish()}else if(performance.now()-lastStep>(S.mode==='water'?900:640))tick()}},80);
reset('water');resizeBoard();applyMotion();frame=requestAnimationFrame(draw);
// Transparent, read-only diagnostics are useful for reproducible browser QA; no mutation or shortcut controls.
window.afterTheStorm=Object.freeze({snapshot:()=>clone({mode:S.mode,wave:S.wave+1,phase:S.phase,fund:S.fund,health:S.health,defs:S.defs,forecast:S.forecast?{damage:S.forecast.damage,hp:S.forecast.hp,growth:S.forecast.growth,wakes:S.forecast.wakes,absorbed:S.forecast.absorbed}:null,history:S.history,crewUsed:S.crewUsed,sim:S.sim?{tick:S.sim.tick,active:S.sim.active,units:S.sim.units.map(u=>({type:u.type,idx:u.idx,pressure:u.pressure,finished:u.finished})),growth:S.sim.growth,wakes:S.sim.wakes,damage:S.sim.damage}:null,paths:[...S.paths],selected:S.selected,tool:S.tool,recommended:S.recommend,visualFlood:floodMetrics,upcoming:S.mode==='water'?[...upcomingWater()]:[],ending:!!S.ending}),inspect:()=>window.StormScene?.inspect?.()||{renderer:'Canvas fallback'},tilePoint:(x,y)=>{if(window.StormScene?.ready)return window.StormScene.projectCell(x,y);const r=board.getBoundingClientRect(),p=pt(x,y);return {x:r.left+(p.x*camera.zoom+camera.x)*r.width/1000,y:r.top+(p.y*camera.zoom+camera.y)*r.height/CH}}});
})();
