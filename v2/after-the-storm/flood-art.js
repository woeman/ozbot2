'use strict';
/* The flood's illustrated surfaces are cropped from the approved concept art, then
   sampled inside a moving union of its actual routed lobes. No static gameplay fake. */
(() => {
 const img={},names=['mass','current','crest','wet','ink'];
 for(const n of names){const a=new Image();a.src='assets/deluge-'+n+'.webp';img[n]=a}
 const layer=document.createElement('canvas'),L=layer.getContext('2d'),texture=document.createElement('canvas'),T=texture.getContext('2d');
 const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
 const ready=a=>a&&a.complete&&a.naturalWidth>0;
 const sprites={};for(const n of ['mass','lobe','foam']){const a=new Image();a.src='assets/deluge-sprite-'+n+'.webp';sprites[n]=a}
 let atlas=null,atlasParts=null;
 function registerAtlas(url,parts){const a=new Image();a.src=url;atlas=a;atlasParts=parts}
 function poly(c,points,fill){c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.fillStyle=fill;c.fill()}
 function path(c,pts){if(pts.length<2)return false;c.beginPath();c.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];c.quadraticCurveTo(a.x,a.y,(a.x+b.x)/2,(a.y+b.y)/2)}const z=pts[pts.length-1];c.lineTo(z.x,z.y);return true}
 function stroke(c,pts,w,color,dash=[],offset=0){if(!path(c,pts))return;c.lineWidth=w;c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';c.setLineDash(dash);c.lineDashOffset=offset;c.stroke();c.setLineDash([])}
 function ellipse(c,x,y,rx,ry,rot,fill,outline=null){c.beginPath();c.ellipse(x,y,Math.max(1,rx),Math.max(1,ry),rot,0,Math.PI*2);c.fillStyle=fill;c.fill();if(outline){c.strokeStyle=outline;c.lineWidth=1.5;c.stroke()}}
 // Irregular connected shape (not a rectangle): broad back, rolling eye-bearing crest, tapered front.
 function lobeShape(c,w,h,t){const s=Math.sin(t)*.06;c.beginPath();c.moveTo(-w*.54,h*.22);c.bezierCurveTo(-w*.62,-h*.33,-w*.19,-h*(.68+s),w*.02,-h*.47);c.bezierCurveTo(w*.24,-h*.68,w*.41,-h*.24,w*.56,h*.02);c.bezierCurveTo(w*.66,h*.30,w*.25,h*.49,w*.06,h*.52);c.bezierCurveTo(-w*.22,h*.40,-w*.4,h*.56,-w*.54,h*.22);c.closePath()}
 function lobe(c,p,w,h,angle,t,type='crest',opacity=1,direction=0,scale=1){
  if(opacity<.05)return;
  c.save();c.translate(p.x,p.y-h*.25);c.rotate(angle*.45);c.scale(1+Math.sin(t*2.1)*.025*scale,1+Math.cos(t*2.8)*.045*scale);c.globalAlpha=opacity;
  const selected=img[type]||img.crest;let spriteUsed=false;
  // Original transparent atlas, if available, animates the crest itself over its connected branch.
  const sprite=sprites[type==='mass'?'mass':'lobe'];if(ready(sprite)){const dw=w*1.26,dh=h*1.17;c.drawImage(sprite,-dw*.54,-dh*.66,dw,dh);spriteUsed=true;}
  else if(ready(atlas)&&atlasParts){const part=atlasParts[type==='mass'?'mass':'lobe'];if(part){const [sx,sy,sw,sh]=part;
   c.drawImage(atlas,sx*atlas.naturalWidth,sy*atlas.naturalHeight,sw*atlas.naturalWidth,sh*atlas.naturalHeight,-w*.68,-h*.68,w*1.36,h*1.36);spriteUsed=true;
  }}
  if(!spriteUsed){
   lobeShape(c,w,h,t);c.save();c.clip();
   const g=c.createLinearGradient(0,-h*.55,0,h*.6);g.addColorStop(0,'#a0bbb9');g.addColorStop(.25,'#346873');g.addColorStop(.65,'#234f5b');g.addColorStop(1,'#9abdb8');c.fillStyle=g;c.fillRect(-w*.7,-h*.7,w*1.4,h*1.4);
   if(ready(selected)){const cropW=selected.naturalWidth*.90,cropH=selected.naturalHeight,slide=(selected.naturalWidth-cropW)*(.5+Math.sin(t*.65)*.4);c.drawImage(selected,slide,0,cropW,cropH,-w*.68,-h*.66,w*1.36,h*1.32)}
   // Variable translucent surface passes across the original ink lines.
   c.globalAlpha=.23;const shimmer=c.createLinearGradient(-w*.6,-h*.5,w*.55,h*.5);shimmer.addColorStop(0,'#eef1e888');shimmer.addColorStop(.35,'#edf7f000');shimmer.addColorStop(.7,'#0e344941');shimmer.addColorStop(1,'#d6ece989');c.fillStyle=shimmer;c.fillRect(-w*.7,-h*.7,w*1.4,h*1.4);c.restore();
   lobeShape(c,w,h,t);c.strokeStyle='#d4e5ddbc';c.lineWidth=1.6;c.stroke();
  }
  // Delicate pale wake: several ink crests move through the same lobe instead of static face tokens.
  c.globalAlpha=opacity*.75;
  for(let j=0;j<4;j++){const f=(t*.22+j*.25)%1,xx=-w*.32+f*w*.63,yy=-h*.10+Math.sin(f*5.4+j)*h*.15;c.beginPath();c.moveTo(xx-w*.16,yy+h*.15);c.bezierCurveTo(xx-w*.08,yy-h*.13,xx+w*.13,yy-h*.18,xx+w*.22,yy);c.strokeStyle=j%2?'#eef6e9b5':'#91b9b9b3';c.lineWidth=j%2?1.8:.9;c.stroke()}
  // Small spectral pupils are embedded in the travelling crest and biased toward its next route segment.
  if(type==='mass'&&!spriteUsed){c.globalAlpha=opacity*.8;for(let i=0;i<3;i++){const xx=-w*.16+i*w*.16,yy=-h*.11-Math.abs(i-1)*h*.06,ew=w*.041,eh=h*.026;c.beginPath();c.moveTo(xx-ew,yy+eh);c.quadraticCurveTo(xx,yy-eh*2,xx+ew,yy-eh*.3);c.quadraticCurveTo(xx,yy+eh*1.8,xx-ew,yy+eh);c.fillStyle='#bee3da';c.fill();ellipse(c,xx+Math.cos(direction)*ew*.2,yy+Math.sin(direction)*eh*.35,ew*.26,eh*.65,0,'#285d65')}}
  c.restore()
 }
 function dimensions(u,wave,sim,interp){
  const since=Math.max(0,sim.tick-(u.reachedTick??sim.tick)+interp);
  // An absorbed lobe contracts on the exact cell at which it met a work; a travelling lobe follows current residual pressure.
  const q=u.idx<0?u.base:(u.finished?Math.max(u.pressure,(u.beforePressure||u.base)*(1-clamp(since/2.2,0,1))):u.pressure+(Math.max(0,(u.beforePressure??u.pressure)-u.pressure))*(1-interp));
  return {q:Math.max(0,q),radius:12+q*3.2+wave*3.0,fade:u.finished?.22+.78*(1-clamp(since/2.6,0,1)):1}
 }
 function routeShape(u,sim,pt,interp,wave,motion){
  const start=pt(...u.route[0]),next=pt(...u.route[Math.min(1,u.route.length-1)]),dx=next.x-start.x,dy=next.y-start.y;
  const inlet={x:start.x-dx*1.35,y:start.y-dy*1.35};
  const idx=Math.max(0,Math.min(u.idx,u.route.length-1));
  // Movement advances *toward* the next simulation cell between ticks; the next absorption event then fires
  // exactly where the travelling art crest arrives. Inactive branches shrink in place where they stopped.
  const prev=u.idx<0?inlet:pt(...u.route[idx]),nextTile=pt(...u.route[Math.min(idx+1,u.route.length-1)]);
  const dest=u.idx<0?start:u.finished?prev:nextTile;
  const f=!motion||u.idx<0&&sim.tick<u.start-1?0:u.finished?0:interp,head={x:prev.x+(dest.x-prev.x)*f,y:prev.y+(dest.y-prev.y)*f};
  const pts=[inlet];if(u.idx>=0)for(const p of u.route.slice(0,idx+1))pts.push(pt(...p));pts.push(head);
  const future=pt(...u.route[Math.min(idx+1,u.route.length-1)]);
  const d=dimensions(u,wave,sim,interp);return {u,pts,head,inlet,start,angle:Math.atan2(dest.y-prev.y,dest.x-prev.x||.001),direction:Math.atan2(future.y-head.y,future.x-head.x||.001),...d}
 }
 function clearLayers(w,h){if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h;texture.width=w;texture.height=h}L.clearRect(0,0,w,h);T.clearRect(0,0,w,h)}
 function render(c,sim,pt,t,interp,wave,width,height,motion){
  const units=sim.units.filter(u=>u.type==='water');if(!units.length)return {active:0};
  const time=motion?t:sim.tick*.33;const route=units.map(u=>routeShape(u,sim,pt,interp,wave,motion));
  const start=route[0].inlet,root=route[0].start,leader=route.filter(r=>!r.u.finished).sort((a,b)=>b.q-a.q||b.u.idx-a.u.idx)[0]||route[0],strength=route.reduce((a,r)=>a+r.q,0);
  // All water paths are a single union. The shared ingress swells and remains connected as branches travel.
  clearLayers(width,height);const baseR=50+Math.min(45,strength*1.8)+wave*7,rootMid={x:(root.x+start.x)/2,y:(root.y+start.y)/2};
  ellipse(L,rootMid.x,rootMid.y-24,baseR*1.35,baseR*.87,leader.angle*.24,'#fff');
  for(const r of route){
   if(r.u.idx<0&&sim.tick>=0&&sim.tick<r.u.start)continue;
   const span=Math.max(18,r.radius*2*r.fade);
   stroke(L,r.pts,span,'#fff');
   for(let j=0;j<r.pts.length;j++){const p=r.pts[j],a=r.pts[Math.max(0,j-1)],ang=Math.atan2(p.y-a.y,p.x-a.x||1);ellipse(L,p.x,p.y-r.radius*.18,r.radius*1.05*r.fade,r.radius*.66*r.fade,ang*.32,'#fff')}
   ellipse(L,r.head.x,r.head.y-r.radius*.27,r.radius*1.32*r.fade,r.radius*.79*r.fade,r.angle*.28,'#fff');
  }
  // Fill the continuous mask with moving approved manga water; the alpha remains the live branch footprint.
  let g=T.createLinearGradient(0,70,width,height);g.addColorStop(0,'#143c4a');g.addColorStop(.42,'#487b83');g.addColorStop(1,'#98bfbb');T.fillStyle=g;T.fillRect(0,0,width,height);
  const bodyTex=img.current,foamTex=img.wet,inkTex=img.crest;
  if(ready(bodyTex)){const shift=motion?((time*18)%310):0;T.globalAlpha=.95;for(let y=-70;y<height+200;y+=125){for(let x=-360;x<width+350;x+=310){T.drawImage(bodyTex,x+shift+(y%2?20:0),y,360,150)}}}
  if(ready(foamTex)){T.globalAlpha=.30;const shift=motion?((time*23)%260):0;for(let y=0;y<height+150;y+=110)for(let x=-280;x<width+280;x+=260)T.drawImage(foamTex,x+shift,y,290,135)}
  if(ready(inkTex)){T.globalAlpha=.20;T.drawImage(inkTex,0,0,width,height*.7)}
  if(wave===4&&ready(img.ink)){T.globalAlpha=.13;T.drawImage(img.ink,0,0,width,height)}
  T.globalAlpha=1;T.globalCompositeOperation='destination-in';T.drawImage(layer,0,0);T.globalCompositeOperation='source-over';
  // Shadow and fine wet edge use the same dynamic alpha, not a generic rectangular effect.
  c.save();c.shadowColor='#132e36bb';c.shadowBlur=14;c.shadowOffsetY=8;c.drawImage(texture,0,0);c.restore();c.drawImage(texture,0,0);
  // Root uses an actual eye-bearing crop, swelled by remaining pressure and visually joined to the route union.
  const rootScale=clamp(strength/18,.20,1),rootW=128+rootScale*160+wave*20,rootH=78+rootScale*102+wave*14;
  lobe(c,{x:rootMid.x,y:rootMid.y-17},rootW,rootH,leader.angle,time*.7,'mass',.95,leader.direction,motion?1:0);
  for(const r of route){if(r.u.idx<0)continue;const alpha=r.fade;
   // Flowing ink lines follow each pressure sleeve, branching from the same origin.
   for(let j=0;j<4;j++){const off=(j-1.5)*r.radius*.22;const shifted=r.pts.map((p,k)=>({x:p.x+Math.sin(k*.9+j)*5,y:p.y+off+Math.sin(time*1.2+k+j)*3}));stroke(c,shifted,j===0?2:1.3,j===0?'#e5f0e4af':'#bfdcda91',[11+j*2,9+j*3],motion?-(time*39+j*11):0)}
   const w=52+r.q*10+wave*12,h=34+r.q*6+wave*9;
   lobe(c,r.head,w,h,r.angle,time+r.u.id*.8,'crest',alpha,r.direction,motion?1:0);
   // White churning leading edge; a crest shrinks as the actual residual pressure falls.
   c.save();c.translate(r.head.x,r.head.y-4);c.rotate(r.angle);c.globalAlpha=alpha;
   for(let j=0;j<3;j++){const rr=9+r.radius*.28+j*6,phase=(motion?time*2+j*.6:0);c.beginPath();c.ellipse(4,Math.sin(phase)*2,rr,rr*.43,0,-1.4,1.4);c.strokeStyle=j===0?'#eff5e6':'#c4ddd4b5';c.lineWidth=2-j*.4;c.stroke()}c.restore();
  }
  return {tick:sim.tick,active:route.filter(r=>!r.u.finished).length,connected:route.length,heads:route.map(r=>({id:r.u.id,x:Math.round(r.head.x),y:Math.round(r.head.y),pressure:Math.round(r.q*10)/10,opacity:Math.round(r.fade*100)/100})),strength:Math.round(strength*10)/10,textureReady:ready(bodyTex)&&ready(img.mass)&&ready(img.crest),atlasReady:ready(sprites.mass)&&ready(sprites.lobe)&&ready(sprites.foam)};
 }
 function splash(c,p,age,amount,motion,impact){if(age>=1)return;c.save();c.translate(p.x,p.y);const f=clamp(age,0,1),s=1+amount*.13;c.globalAlpha=(1-f)*.92;
  if(ready(sprites.foam)){c.drawImage(sprites.foam,-53*s,-65*s,106*s,75*s)}else if(ready(atlas)&&atlasParts?.foam){const [sx,sy,sw,sh]=atlasParts.foam;c.drawImage(atlas,sx*atlas.naturalWidth,sy*atlas.naturalHeight,sw*atlas.naturalWidth,sh*atlas.naturalHeight,-53*s,-65*s,106*s,75*s)}
  for(let j=0;j<18;j++){const a=Math.PI*(.08+j/19),r=(10+f*62)*(1+(j%3)*.13)*s,xx=Math.cos(a)*r,yy=-Math.sin(a)*r*.72;c.beginPath();c.moveTo(xx*.38,yy*.38);c.quadraticCurveTo(xx*.67,yy-7*s,xx,yy);c.lineWidth=1.5+(j%3)*.8;c.strokeStyle=impact?'#e2b6a0':'#edf3df';c.stroke()}
  c.beginPath();c.ellipse(0,0,(12+f*40)*s,(6+f*13)*s,0,0,Math.PI*2);c.strokeStyle='#d6ede0';c.lineWidth=2.3;c.stroke();c.restore()
 }
 window.FloodArt={render,splash,registerAtlas}
})();
