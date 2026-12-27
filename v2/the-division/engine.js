(function(root){
'use strict';
const W=8,H=6,ROUNDS=5,MAXBENCH=6;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rng=s=>{let x=(s>>>0)||1;return()=>((x=(Math.imul(1664525,x)+1013904223)>>>0)/4294967296)};
const defs=[
{id:'treasurer',name:'Treasurer',title:'The Budget Slam',cost:3,traits:['Heavyweight','Cabinet'],role:'centre',hp:580,atk:56,range:1,pace:.94,shape:1.34,skin:'#b78f73',hair:'#50483a',art:'treasurer',line:'The Treasurer moves the appropriation amendment.'},
{id:'whip',name:'Whip',title:'Party Line',cost:2,traits:['Whips','Cabinet','Tag Team'],role:'apron',hp:365,atk:40,range:2,pace:.86,shape:.93,skin:'#bd937c',hair:'#292624',art:'whip',line:'The Whip calls the party to support the motion.'},
{id:'regional',name:'Regional',title:'Hold the Floor',cost:2,traits:['Heavyweight','Crossbench','Scrutiny'],role:'centre',hp:525,atk:42,range:1,pace:1.02,shape:1.22,skin:'#b17c5f',hair:'#51382b',art:'regional',line:'The Member for the Regions holds the floor.'},
{id:'rebuttal',name:'Rebuttal',title:'Rope Reversal',cost:1,traits:['Rebuttal','Crossbench'],role:'ropes',hp:320,atk:40,range:1,pace:.65,shape:1.04,skin:'#bd997b',hair:'#262a2a',art:'rebuttal',line:'A point of order turns the argument back.'},
{id:'reformer',name:'Reformer',title:'Across the Floor',cost:3,traits:['Rebuttal','Cabinet','Tag Team'],role:'ropes',hp:410,atk:52,range:2,pace:.79,shape:1.03,skin:'#976243',hair:'#322f2a',art:'reformer',line:'The Reformer challenges the opposing proposal.'},
{id:'speaker',name:'Mediator',title:'Order!',cost:2,traits:['Whips','Crossbench','Tag Team'],role:'apron',hp:390,atk:39,range:2,pace:.89,shape:1.05,skin:'#b59b82',hair:'#a3a29d',art:'speaker',line:'A negotiated concession steadies the benches.'},
{id:'kingmaker',name:'Kingmaker',title:'The Confidence Throw',cost:4,traits:['Heavyweight','Opposition'],role:'centre',hp:720,atk:67,range:1,pace:1.03,shape:1.50,skin:'#b18b70',hair:'#524638',art:'kingmaker',line:'A challenge to confidence shakes the opposition.'},
{id:'auditor',name:'Auditor',title:'Forensic Question',cost:1,traits:['Rebuttal','Whips','Opposition','Scrutiny'],role:'ropes',hp:285,atk:43,range:2,pace:.88,shape:.93,skin:'#c49e80',hair:'#56554e',art:'auditor',line:'The Auditor demands the figures be tabled.'},
{id:'sorrell',name:'Sorrell',title:'Shadow Slam',cost:3,traits:['Heavyweight','Opposition','Scrutiny'],role:'centre',hp:560,atk:55,range:1,pace:.98,shape:1.35,skin:'#b98261',hair:'#302b24',art:'sorrell',line:'The Shadow Treasurer opposes the appropriation.'},
{id:'minister',name:'Minister',title:'Motion Carried',cost:5,traits:['Cabinet','Whips'],role:'apron',hp:555,atk:63,range:2,pace:.76,shape:1.15,skin:'#ad7e55',hair:'#34352d',art:'minister',line:'The Minister rallies the frontbench.'}
];
const units=Object.fromEntries(defs.map(x=>[x.id,x]));
// Traits count distinct deployed champion IDs, never copies or rank stars.
const traitDefs={
 Cabinet:{id:'cabinet',category:'Faction',thresholds:[
  {n:2,short:'+1 starting charge',description:'Cabinet members start each battle with 1 charge.'},
  {n:3,short:'+2 starting charge',description:'Cabinet members start each battle with 2 charge.'},
  {n:4,short:'+2 charge · first cast refunds 2',description:'Cabinet members start with 2 charge; each refunds 2 charge on their first special.'}]},
 Crossbench:{id:'crossbench',category:'Faction',thresholds:[
  {n:2,short:'+12% impact',description:'Crossbench members gain 12% impact.'},
  {n:3,short:'+24% impact · concession shield',description:'Crossbench members gain 24% impact. The first time each survives a hit below half resolve, they gain a 20% max-resolve shield and clear stun.'}]},
 Opposition:{id:'opposition',category:'Faction',thresholds:[
  {n:2,short:'+18% vs charged rivals',description:'Opposition attacks deal 18% more impact against rivals holding at least 2 charge.'},
  {n:3,short:'+28% vs charged · first drain',description:'Opposition attacks deal 28% more impact against charged rivals. Each Opposition member also drains 1 charge from the first charged rival they hit.'}]},
 Heavyweight:{id:'heavyweight',category:'Style',thresholds:[
  {n:2,short:'+18% maximum resolve',description:'Heavyweights gain 18% maximum resolve.'},
  {n:3,short:'+35% resolve · 8% basic guard',description:'Heavyweights gain 35% maximum resolve and take 8% less damage from basic attacks.'},
  {n:4,short:'+52% resolve · 15% basic guard',description:'Heavyweights gain 52% maximum resolve and take 15% less damage from basic attacks.'}]},
 Whips:{id:'whips',category:'Style',thresholds:[
  {n:2,short:'Team: 28 heal on special',description:'Every allied special heals all living allies for up to 28 resolve.'},
  {n:3,short:'Team: 42 heal on special',description:'Every allied special heals all living allies for up to 42 resolve.'},
  {n:4,short:'Team: 52 heal · clear stun',description:'Every allied special heals all living allies for up to 52 resolve and clears the longest active allied stun.'}]},
 Rebuttal:{id:'rebuttal',category:'Style',thresholds:[
  {n:2,short:'16% shorter attack interval',description:'Rebuttal members attack at 16% shorter intervals.'},
  {n:3,short:'29% shorter interval · special drain',description:'Rebuttal members attack at 29% shorter intervals; their specials drain 1 charge from the target.'}]},
 'Tag Team':{id:'tag-team',category:'Tactic',thresholds:[
  {n:2,short:'First special passes +1 charge',description:'Each Tag Team member passes 1 charge to the nearest other living ally that is not fully charged within 2 tiles on their first special.'},
  {n:3,short:'Every special passes +1 charge',description:'Every Tag Team special passes 1 charge to the nearest other living ally that is not fully charged within 3 tiles.'}]},
 Scrutiny:{id:'scrutiny',category:'Tactic',thresholds:[
  {n:2,short:'Focus lowest-health rival',description:'Scrutiny members prioritize the lowest resolve percentage opponent within their attack range.'},
  {n:3,short:'Focus · expose targets',description:'Scrutiny members focus wounded rivals in range and mark targets on specials: marked opponents take 15% more damage from subsequent hits for 2.4 seconds.'}]}
};
const traitText=Object.fromEntries(Object.entries(traitDefs).map(([name,d])=>[name,d.thresholds.map(t=>t.n+': '+t.description).join(' · ')]));
const augments=[
{id:'floor',name:'Floor Discipline',text:'All members gain +14% resolve and +7% impact.'},
{id:'fresh',name:'Fresh Benches',text:'All members restore 28 resolve when using a special.'},
{id:'accord',name:'Crossbench Accord',text:'Crossbench units start with 2 extra charge.'},
{id:'rally',name:'Grassroots Campaign',text:'Gain 4 recruitment gold now and +1 each later round.'},
{id:'rope',name:'Rope Academy',text:'Rebuttal units have 20% shorter attack and movement intervals.'},
{id:'pin',name:'Standing Orders',text:'Centre slams stun for an extra second.'},
{id:'committee',name:'Forensic Committee',text:'Scrutiny members start with +1 charge. At Scrutiny 3, marks last 3.6s instead of 2.4s.'},
{id:'tag',name:'Across the Aisle',text:'Tag Team members start with +1 charge and can pass charge an extra tile farther.'},
{id:'shadow',name:'Shadow Cabinet',text:'Active Opposition charged-rival impact bonus rises by 10 percentage points.'}
];
const rivals=[
{name:'The Independents',roster:[['regional',4,2],['auditor',6,1],['rebuttal',6,4]]},
{name:'The Crossbench Bloc',roster:[['regional',4,1],['speaker',6,1],['rebuttal',5,4],['auditor',7,3]]},
{name:'Shadow Frontbench',roster:[['sorrell',4,2],['whip',6,2],['reformer',6,4],['auditor',5,0]]},
{name:'The Coalition',roster:[['kingmaker',4,3],['sorrell',4,1],['regional',5,4],['speaker',7,1],['auditor',7,4]]},
{name:'The Great Division',roster:[['kingmaker',4,2],['sorrell',4,4],['minister',6,2],['whip',7,5],['reformer',5,0],['regional',5,3]]}
];
function traits(roster){let t={};const unique=new Set;for(const u of roster){if(unique.has(u.id))continue;unique.add(u.id);for(const name of units[u.id].traits)t[name]=(t[name]||0)+1}return t}
function traitSummary(roster){
 roster=Array.isArray(roster)?roster:active(roster);
 let t=traits(roster);
 return Object.entries(traitDefs).map(([name,d])=>{
  let count=t[name]||0, tiers=d.thresholds, selected=tiers.filter(v=>v.n<=count).at(-1),next=tiers.find(v=>v.n>count);
  let members=[...new Set(roster.filter(u=>units[u.id].traits.includes(name)).map(u=>u.id))];
  return{name,id:d.id,category:d.category,count,thresholds:tiers,activeTier:selected?.n||0,nextTier:next?.n||null,activeDescription:selected?.description||'Inactive',activeShort:selected?.short||'Inactive',members}
 })
}
const level=xp=>xp>=20?6:xp>=12?5:xp>=4?4:3;
const xpNext=xp=>xp<4?4:xp<12?12:xp<20?20:20;
const systemBudget={id:'default-budget',name:'Supply Bill',spending:690,revenue:682,projectedVotes:78,policyIds:['rail','apprenticeships','levy'],summary:'Rail links · Apprenticeships · Revenue measures'};
let uid=0;
function newUnit(id,star=1){return{uid:'p'+(++uid),id,star,col:null,row:null}}
function newCampaign(seed=27,proposal=systemBudget){uid=0;const c={seed,proposal:structuredClone(proposal),round:1,gold:12,xp:0,units:[],shop:['treasurer','treasurer','whip','rebuttal','auditor'],roll:0,locked:false,augments:[],augmentationRound:0,history:[],momentum:0,selected:null,state:'prep',message:'Recruit, then place your members on the green tiles.'};for(const [id,col,row] of [['treasurer',3,2],['whip',1,2],['regional',3,4]]){let u=newUnit(id);u.col=col;u.row=row;c.units.push(u)}return c}
const active=c=>c.units.filter(u=>u.col!==null),bench=c=>c.units.filter(u=>u.col===null),cap=c=>level(c.xp);
function assertPrep(c){return c.state==='prep'}
function roll(c){let random=rng(c.seed+Math.imul(c.round+1,917)+Math.imul(++c.roll,6197));c.shop=Array.from({length:5},()=>{let pool=defs.filter(d=>d.cost<=Math.min(5,level(c.xp)));let total=pool.reduce((s,d)=>s+(6-d.cost),0),v=random()*total;for(let d of pool){v-=6-d.cost;if(v<0)return d.id}return pool[0].id});c.locked=false}
function combine(c,id){let n=0;for(let star=1;star<3;star++){while(true){let same=c.units.filter(u=>u.id===id&&u.star===star);if(same.length<3)break;same.sort((a,b)=>(a.col===null)-(b.col===null));let keep=same[0];keep.star=star+1;let remove=new Set(same.slice(1,3).map(u=>u.uid));c.units=c.units.filter(u=>!remove.has(u.uid));n=keep.star}}return n}
function buy(c,i){if(!assertPrep(c))return false;let id=c.shop[i],d=units[id];if(!d||c.gold<d.cost)return false;let copies=c.units.filter(u=>u.id===id&&u.star===1).length;if(bench(c).length>=MAXBENCH&&copies<2){c.message='Your bench is full. Sell or deploy a reserve.';return false}c.gold-=d.cost;c.units.push(newUnit(id));c.shop[i]=null;let star=combine(c,id);c.message=star?d.name+' upgraded to '+('★'.repeat(star))+'!':d.name+' recruited to your reserve.';return true}
function reroll(c){if(!assertPrep(c)||c.gold<2)return false;c.gold-=2;roll(c);c.message='Five fresh offers.';return true}
function train(c){if(!assertPrep(c)||c.gold<4||cap(c)>=6)return false;c.gold-=4;c.xp=Math.min(20,c.xp+4);c.message='Training complete. Capacity '+cap(c)+'.';return true}
function move(c,id,col,row){if(!assertPrep(c))return false;let u=c.units.find(u=>u.uid===id);if(!u)return false;if(col===null){if(u.col!==null&&bench(c).length>=MAXBENCH)return false;u.col=u.row=null;return true}if(col<0||col>=4||row<0||row>=H)return false;let other=active(c).find(v=>v.col===col&&v.row===row&&v.uid!==u.uid);if(u.col===null&&!other&&active(c).length>=cap(c)){c.message='Your level limits the ring to '+cap(c)+'.';return false}if(other){other.col=u.col;other.row=u.row;}u.col=col;u.row=row;return true}
function sell(c,id){if(!assertPrep(c))return false;let i=c.units.findIndex(u=>u.uid===id);if(i<0)return false;let u=c.units[i];c.gold+=units[u.id].cost*(u.star===1?1:u.star===2?2:6);c.units.splice(i,1);c.message=units[u.id].name+' sold.';return true}
function pendingAugment(c){return [2,4].includes(c.round)&&c.augmentationRound!==c.round}
function offers(c){let a=augments.filter(x=>!c.augments.includes(x.id));let rand=rng(c.seed+c.round*2777);return a.map(x=>[x,rand()]).sort((a,b)=>a[1]-b[1]).slice(0,3).map(x=>x[0])}
function augment(c,id){if(!pendingAugment(c)||!offers(c).some(a=>a.id===id))return false;c.augments.push(id);c.augmentationRound=c.round;if(id==='rally')c.gold+=4;c.message=augments.find(a=>a.id===id).name+' selected.';return true}
function rival(c){let r=rivals[c.round-1],team=r.roster.map(([id,col,row],i)=>({id,col,row,uid:'r'+c.round+'-'+i,star:c.round===5&&i===0?2:c.round===4&&i===1?2:1}));return{name:r.name,team}}
const dist=(a,b)=>Math.abs(a.col-b.col)+Math.abs(a.row-b.row);
function prepareUnit(u,side,t,aug,round){
 const d=units[u.id], mult=[0,1,1.67,2.73][u.star],
  tier=(name)=>d.traits.includes(name)?traitDefs[name].thresholds.filter(v=>v.n<=(t[name]||0)).at(-1)?.n||0:0,
  heavy=tier('Heavyweight'),reb=tier('Rebuttal'),cross=tier('Crossbench'),cab=tier('Cabinet'),opp=tier('Opposition'),tag=tier('Tag Team'),scr=tier('Scrutiny'),
  whips=traitDefs.Whips.thresholds.filter(v=>v.n<=(t.Whips||0)).at(-1)?.n||0;
 let hp=Math.round(d.hp*mult*(heavy>=4?1.52:heavy>=3?1.35:heavy>=2?1.18:1)*(aug.includes('floor')?1.14:1));
 let atk=Math.round(d.atk*mult*(cross>=3?1.24:cross>=2?1.12:1)*(aug.includes('floor')?1.07:1));
 let pace=d.pace*(reb>=3?.71:reb>=2?.84:1)*(aug.includes('rope')&&d.traits.includes('Rebuttal')?.8:1);
 let chargeThreshold=u.star===3?3:4;
 let charge=Math.min(chargeThreshold,(cab>=3?2:cab>=2?1:0)+(d.traits.includes('Crossbench')&&aug.includes('accord')?2:0)+(d.traits.includes('Tag Team')&&aug.includes('tag')?1:0)+(d.traits.includes('Scrutiny')&&aug.includes('committee')?1:0));
 let traitEffects=Object.entries(traitDefs).filter(([name])=>d.traits.includes(name)||name==='Whips'&&whips>=2).map(([name,def])=>{
   let count=t[name]||0,selected=def.thresholds.filter(v=>v.n<=count).at(-1);
   return{name,count,activeTier:selected?.n||0,description:selected?.description||'Inactive',short:selected?.short||'Inactive',teamWide:name==='Whips'}
 });
 return{...u,side,hp,maxHp:hp,atk,range:d.range,pace,charge,chargeThreshold,ready:.28,stun:0,pose:'idle',poseUntil:0,target:null,healPulse:0,fromCol:u.col,fromRow:u.row,moveAt:0,actionAt:0,whips,
  traitEffects,heavyTier:heavy,rebuttalTier:reb,crossTier:cross,cabinetTier:cab,oppositionTier:opp,tagTier:tag,scrutinyTier:scr,
  guard:heavy>=4?.15:heavy>=3?.08:0,shield:0,exposed:0,concessionUsed:false,oppositionUsed:false,specials:0,
  oppositionBonus:opp>=2?(opp>=3?.28:.18)+(aug.includes('shadow')?.10:0):0,
  tagRadius:tag>=2?(tag>=3?3:2)+(aug.includes('tag')?1:0):0,
  markDuration:aug.includes('committee')?3.6:2.4,
  moveInterval:.36*(d.role==='ropes'?.84:1)*(aug.includes('rope')&&d.traits.includes('Rebuttal')?.8:1)
 }
}
function describeSpecial(a){
 const d=units[a.id],pieces=[d.role==='centre'?'212% impact, knockback when space is open, and '+(.85+(a.extraStun||0)).toFixed(2)+'s stun.':d.role==='apron'?'135% impact, heals lowest-resolve ally for '+55*a.star+'.':'180% impact and 0.35s stun.'];
 if(a.whips>=2)pieces.push('Whips: heals all living allies for '+(a.whips>=4?52:a.whips>=3?42:28)+(a.whips>=4?' and clears longest allied stun.':'.'));
 if(a.cabinetTier>=4)pieces.push('Cabinet: first special refunds 2 charge.');
 if(a.rebuttalTier>=3)pieces.push('Rebuttal: drains 1 rival charge.');
 if(a.tagTier>=2)pieces.push('Tag Team: '+(a.tagTier===2?'first special':'every special')+' passes 1 charge within '+a.tagRadius+' tiles.');
 if(a.scrutinyTier>=3)pieces.push('Scrutiny: marks rival for '+a.markDuration+'s (+15% damage from later hits).');
 if(a.freshHeal)pieces.push('Fresh Benches: restores 28 to this member.');
 return pieces.join(' ')
}
function battle(c){
 let own=active(c),opp=rival(c),ownTraits=traits(own),oppTraits=traits(opp.team);
 return{seed:c.seed+c.round*3017,rand:rng(c.seed+c.round*3017),time:0,round:c.round,actors:[...own.map(u=>({...prepareUnit(u,0,ownTraits,c.augments,c.round),extraStun:c.augments.includes('pin')?1:0,freshHeal:c.augments.includes('fresh')})),...opp.team.map(u=>prepareUnit(u,1,oppTraits,[],c.round))],events:[],done:false,winner:null,augments:[...c.augments],lastMove:0,rival:opp.name,
 traitSummary:[traitSummary(own),traitSummary(opp.team)],synergyTriggers:{}}
}
function cellOpen(a,col,row,bs){return col>=0&&col<W&&row>=0&&row<H&&!bs.actors.some(u=>u.uid!==a.uid&&u.hp>0&&u.col===col&&u.row===row)}
const steps=[[1,0],[-1,0],[0,1],[0,-1]];
function route(a,target,bs){let queue=[{col:a.col,row:a.row,first:null}],seen=new Set([a.col+','+a.row]);for(let i=0;i<queue.length;i++){let node=queue[i];if(node.first&&dist(node,target)<=a.range)return node.first;let neighbors=steps.map(([dx,dy])=>({col:node.col+dx,row:node.row+dy})).sort((j,k)=>dist(j,target)-dist(k,target));for(let n of neighbors){let key=n.col+','+n.row;if(seen.has(key)||!cellOpen(a,n.col,n.row,bs))continue;seen.add(key);queue.push({...n,first:node.first||n})}}return null}
function record(bs,e){bs.eventSeq=(bs.eventSeq||0)+1;bs.events.push({seq:bs.eventSeq,time:Math.round(bs.time*100)/100,...e});if(bs.events.length>200)bs.events.shift();return bs.events.at(-1)}
function effect(bs,list,trait,u,target,amount,text){
 const e={trait,side:u.side,uid:u.uid,target:target?.uid||null,amount,text};
 list.push(e);let key=u.side+':'+trait;bs.synergyTriggers[key]=(bs.synergyTriggers[key]||0)+1;
}
function giveCharge(u,n){let was=u.charge;u.charge=Math.min(u.chargeThreshold,u.charge+n);return u.charge-was}
function drainCharge(u,n){let was=u.charge;u.charge=Math.max(0,u.charge-n);return was-u.charge}
function hurt(u,n,special,bs,source,fx){
 if(u.exposed>0){let boost=Math.round(n*.15);n+=boost;effect(bs,fx,'Scrutiny',source,u,boost,'Exposed rival takes extra impact.')}
 if(!special&&u.guard){let saved=Math.round(n*u.guard);n-=saved;if(saved)effect(bs,fx,'Heavyweight',u,source,saved,'Heavyweight guards a basic attack.')}
 n=Math.max(0,Math.round(n));let absorbed=Math.min(u.shield,n);u.shield-=absorbed;
 if(absorbed)effect(bs,fx,'Crossbench',u,source,absorbed,'Concession shield absorbs impact.');
 const hpBefore=u.hp;
 u.hp=Math.max(0,u.hp-(n-absorbed));
 if(u.crossTier>=3&&!u.concessionUsed&&u.hp>0&&u.hp<u.maxHp/2){
  u.concessionUsed=true;u.shield+=Math.round(u.maxHp*.20);u.stun=0;
  effect(bs,fx,'Crossbench',u,u,u.shield,'Concession: emergency shield and cleared stun.');
 }
 return{damage:hpBefore-u.hp,absorbed}
}
function heal(u,n){let before=u.hp;u.hp=Math.min(u.maxHp,u.hp+n);if(u.hp>before)u.healPulse=.65;return u.hp-before}
function stepBattle(bs,dt=.12){
 if(bs.done)return bs;bs.time+=dt;
 const ordered=bs.actors.filter(u=>u.hp>0).sort((a,b)=>a.ready-b.ready||a.uid.localeCompare(b.uid));
 for(let u of ordered){
  if(u.hp<=0)continue;
  u.ready-=dt;u.stun=Math.max(0,u.stun-dt);u.healPulse=Math.max(0,u.healPulse-dt);u.exposed=Math.max(0,u.exposed-dt);
  if(u.poseUntil<bs.time){u.pose='idle';u.target=null}
  if(u.ready>0||u.stun>0)continue;
  let enemies=bs.actors.filter(v=>v.hp>0&&v.side!==u.side).sort((v,w)=>dist(u,v)-dist(u,w)||v.hp-w.hp||v.uid.localeCompare(w.uid));if(!enemies.length)break;
  let inRange=enemies.filter(v=>dist(u,v)<=u.range),target=u.scrutinyTier>=2&&inRange.length?inRange.sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||dist(u,a)-dist(u,b)||a.uid.localeCompare(b.uid))[0]:enemies[0],d=units[u.id];
  if(dist(u,target)>u.range){let p=null;for(let e of enemies){p=route(u,e,bs);if(p){target=e;break}}if(p){u.fromCol=u.col;u.fromRow=u.row;u.col=p.col;u.row=p.row;u.moveAt=bs.time;u.pose='walk';u.poseUntil=bs.time+.34;u.target=target.uid;u.ready=u.moveInterval;bs.lastMove++}else u.ready=.20;continue}
  u.target=target.uid;u.actionAt=bs.time;
  let special=u.charge>=u.chargeThreshold,damage=Math.round(u.atk*(.91+bs.rand()*.18)),kind='strike',title=d.name+' · challenge',line='The argument is contested.',fx=[];
  let aug=u.side===0?bs.augments:[],allies=()=>bs.actors.filter(v=>v.side===u.side&&v.hp>0);
  if(u.scrutinyTier>=2&&target!==enemies[0])effect(bs,fx,'Scrutiny',u,target,0,'Focus shifts to the weakest rival in range.');
  // Charge-dependent damage is a genuine counter to Cabinet/Tag formations.
  if(u.oppositionBonus>0&&target.charge>=2){
    let boost=Math.round(damage*u.oppositionBonus);damage+=boost;
    effect(bs,fx,'Opposition',u,target,boost,'Charged rival challenged for bonus impact.');
    if(u.oppositionTier>=3&&!u.oppositionUsed){u.oppositionUsed=true;let lost=drainCharge(target,1);if(lost)effect(bs,fx,'Opposition',u,target,lost,'First charged-rival hit drains charge.')}
  }
  if(special){
    u.charge=0;u.specials++;title=d.title;line=d.line;
    kind=d.role==='centre'?'slam':d.role==='apron'?'rally':'rope';
    if(kind==='slam'){
      damage*=2.12;target.stun=Math.max(target.stun,.85+(aug.includes('pin')?1:0));
      let dx=Math.sign(target.col-u.col),dy=Math.sign(target.row-u.row);if(dx&&dy)dy=0;
      if(cellOpen(target,target.col+dx,target.row+dy,bs)){target.fromCol=target.col;target.fromRow=target.row;target.col+=dx;target.row+=dy;target.moveAt=bs.time}
      target.pose='air';target.poseUntil=bs.time+.82;target.actionAt=bs.time;target.target=u.uid;u.pose='slam'
    }else if(kind==='rally'){
      damage*=1.35;const ally=allies().sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||a.uid.localeCompare(b.uid))[0];
      if(ally)heal(ally,Math.round(55*u.star));u.pose='tag'
    }else{damage*=1.8;u.pose='rope';target.stun=Math.max(target.stun,.35)}
    if(u.whips>=2){
      let healed=0;for(let a of allies())healed+=heal(a,u.whips>=4?52:u.whips>=3?42:28);
      let cleansed=null;if(u.whips>=4){cleansed=allies().sort((a,b)=>b.stun-a.stun||a.uid.localeCompare(b.uid))[0];if(cleansed?.stun>0)cleansed.stun=0;else cleansed=null}
      if(healed||cleansed)effect(bs,fx,'Whips',u,cleansed||u,healed,'Whips heal the team'+(cleansed?' and clear stun.':'.'));
    }
    if(aug.includes('fresh'))heal(u,28);
    if(u.cabinetTier>=4&&u.specials===1){let gain=giveCharge(u,2);if(gain)effect(bs,fx,'Cabinet',u,u,gain,'First Cabinet special refunds charge.')}
    if(u.rebuttalTier>=3){let lost=drainCharge(target,1);if(lost)effect(bs,fx,'Rebuttal',u,target,lost,'Special drains rival charge.')}
    if(u.tagTier>=2&&(u.tagTier>=3||u.specials===1)){
      let buddy=allies().filter(a=>a!==u&&dist(a,u)<=u.tagRadius&&a.charge<a.chargeThreshold).sort((a,b)=>dist(a,u)-dist(b,u)||b.charge/a.chargeThreshold-a.charge/b.chargeThreshold||a.uid.localeCompare(b.uid))[0];
      if(buddy){let gain=giveCharge(buddy,1);if(gain)effect(bs,fx,'Tag Team',u,buddy,gain,'A nearby ally receives charge.')}
    }
  }else{
    giveCharge(u,1);
    if(d.role==='ropes'&&(u.row===0||u.row===H-1)){damage=Math.round(damage*1.25);kind='rope';u.pose='rope';line='A reply from the rope-side bench.'}else u.pose=d.range===2?'tag':'grapple'
  }
  u.poseUntil=bs.time+(special?.82:.35);u.ready=Math.max(u.pace,special?.87:0);
  let out=hurt(target,damage,special,bs,u,fx);
  if(special&&u.scrutinyTier>=3&&target.hp>0){target.exposed=Math.max(target.exposed,u.markDuration);effect(bs,fx,'Scrutiny',u,target,u.markDuration,'Special exposes the rival to further hits.')}
  if(target.hp>0&&target.pose!=='air'&&target.pose!=='slam'){target.pose='stagger';target.poseUntil=bs.time+.25;target.actionAt=bs.time;target.target=u.uid}
  record(bs,{kind,special,uid:u.uid,target:target.uid,side:u.side,damage:out.damage,absorbed:out.absorbed,rawDamage:Math.round(damage),effects:fx,title,line,defeated:target.hp===0,id:u.id});
 }
 let yes=bs.actors.filter(a=>a.hp>0&&a.side===0),no=bs.actors.filter(a=>a.hp>0&&a.side===1);
 if(!yes.length||!no.length||bs.time>=32){
   let score=s=>bs.actors.filter(a=>a.side===s).reduce((t,a)=>t+a.hp,0),p=score(0),o=score(1),total=bs.actors.reduce((t,a)=>t+a.maxHp,0);
   bs.winner=p>o?0:o>p?1:2;bs.margin=clamp((p-o)/Math.max(1,total*.5),-1,1);bs.done=true
 }return bs
}
function whipCount(p){let n=Number.isFinite(p.projectedVotes)?clamp(Math.round((p.projectedVotes-75)*.22),-7,7):0;return{ayes:62+n,noes:62-n,undecided:26}}
function vote(c,b){let w=whipCount(c.proposal),diff=b.winner===0?6:b.winner===1?-6:0,carry=clamp(Math.round(13+diff+b.margin*5+c.momentum*.8),0,26);return{ayes:w.ayes+carry,noes:w.noes+26-carry,undecided:0,passed:w.ayes+carry>=76}}
function finish(c,bs){let v=vote(c,bs),result={round:c.round,winner:bs.winner,votes:v,margin:bs.margin,events:bs.events.slice(),duration:bs.time,moves:bs.lastMove,opponent:bs.rival,synergyTriggers:{...bs.synergyTriggers}};c.history.push(result);c.momentum=clamp(c.momentum+(bs.winner===0?1:bs.winner===1?-1:0),-4,4);c.state=c.round===ROUNDS?'finished':'result';c.message=bs.winner===0?'Round won. Recruit for the next reply.':bs.winner===1?'Round lost. Adjust formation and recruit.':'Draw. Rebuild for the next reply.';return result}
function next(c){if(c.state!=='result')return false;c.round++;let last=c.history.at(-1),interest=Math.min(3,Math.floor(c.gold/5));c.gold+=7+(last.winner===0?2:1)+interest+(c.augments.includes('rally')?1:0);c.xp=Math.min(20,c.xp+1);if(!c.locked)roll(c);else c.locked=false;c.state='prep';c.message='Round '+c.round+' · income +'+(7+(last.winner===0?2:1)+interest+(c.augments.includes('rally')?1:0))+' including interest '+interest;return true}
function simulate(c){let bs=battle(c);while(!bs.done)stepBattle(bs);return bs}
function acceptBudget(p){if(p?.schema!=='ausvote.budget.v1')throw Error('Choose an AusVote May Budget v1 JSON file.');const f=p.fiscal||{},rev=Number(f.revenue),sp=Number(f.spending),pv=Number(p.projectedVotes);if(!Number.isFinite(rev)||!Number.isFinite(sp)||rev<0||sp<0||!Array.isArray(p.policyIds)||p.policyIds.some(x=>typeof x!=='string'))throw Error('Budget needs revenue, spending and policy IDs.');return{id:'imported-may-budget',name:'Your May Budget',revenue:rev,spending:sp,projectedVotes:Number.isFinite(pv)?clamp(Math.round(pv),0,150):null,policyIds:p.policyIds.slice(0,30),summary:Array.isArray(p.policies)?p.policies.slice(0,8).map(x=>String(x.title||x.name||x.id)).join(' · '):p.policyIds.slice(0,8).join(' · ')}}
const E={W,H,ROUNDS,MAXBENCH,defs,units,traits,traitText,traitDefs,traitSummary,describeSpecial,augments,rivals,systemBudget,level,xpNext,newCampaign,active,bench,cap,buy,roll,reroll,train,move,sell,pendingAugment,offers,augment,rival,battle,stepBattle,whipCount,vote,finish,next,simulate,acceptBudget};
if(typeof module==='object')module.exports=E;else root.DivisionEngine=E;
})(typeof window!=='undefined'?window:globalThis);
