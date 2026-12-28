/* May Budget V2 — genuine deterministic card duel; separate fictional fiscal draft. */
(function(global){
'use strict';
const F=global.BudgetFiscal || (typeof require==='function'&&require('./fiscal.js'));
const stat={
 rail:[4,5,6,'investment'], apprenticeships:[2,2,5,'workforce'], tax_relief:[3,3,4,'guard'],
 company_levy:[2,2,3,'revenue'], regional_clinics:[3,3,6,'guard'], upper_levy:[1,1,3,'revenue'],
 medicines:[2,2,3,'health'], alpine:[3,4,3,'investment'], efficiency:[2,3,2,'revenue'], drought_relief:[3,3,5,'guard']
};
const names={Growth:'Growth',Jobs:'Jobs',Services:'Access',Resilience:'Resilience',Portfolio:'Your portfolio'};
const combos=[
 {ids:['rail','apprenticeships'],name:'Rail + skills',desc:'Both programs gain +1 Persuasion while deployed.'},
 {ids:['regional_clinics','medicines'],name:'Care network',desc:'Restore 2 Government Resolve at each new round while both are deployed.'},
 {ids:['company_levy','upper_levy'],name:'Revenue shield',desc:'Both policies gain +1 Persuasion while deployed.'}
];
const policies=F.CARDS.map(c=>{const [cost,atk,hp,kind]=stat[c.id];return {...c,cost,atk,hp,kind,faction:'government',type:'policy',category:c.type,guard:kind==='guard',text:c.desc}});
const motions=[
 {id:'audit',title:'Independent Audit',art:'files',cost:2,type:'motion',target:'enemy',damage:4,text:'Deal 4 Resolve damage to one Opposition challenge.'},
 {id:'costings',title:'Credible Costings',art:'coins',cost:1,type:'motion',target:'friend',heal:4,text:'Restore 4 Resolve to an active policy.'},
 {id:'urgency',title:'Urgency Motion',art:'rail',cost:2,type:'motion',target:'friendUsed',text:'Give one exhausted policy another challenge this round.'},
 {id:'committee',title:'Committee Findings',art:'hospital',cost:3,type:'motion',target:'none',text:'Deal 2 damage to every Opposition challenge.'},
 {id:'address',title:'Public Address',art:'basket',cost:2,type:'motion',target:'none',text:'Restore 5 Government Resolve.'},
 {id:'brief',title:'Evidence Brief',art:'tools',cost:1,type:'motion',target:'none',text:'Draw two cards.'}
].map(c=>({...c,faction:'government',category:'Motion'}));
const opponents=[
 {id:'overrun',title:'Cost Overrun',cost:2,atk:2,hp:4,art:'factory',guard:true,text:'Guard. +1 Persuasion against Investment policies.'},
 {id:'delay',title:'Delivery Delay',cost:1,atk:2,hp:2,art:'rail',text:'A cheap challenge to project credibility.'},
 {id:'shortage',title:'Skills Shortage',cost:2,atk:3,hp:3,art:'tools',text:'Counter: +2 against Investments unless Apprenticeships is active.'},
 {id:'squeeze',title:'Revenue Squeeze',cost:2,atk:2,hp:5,art:'coins',text:'Counter: +1 Persuasion against Revenue policies.'},
 {id:'tax_burden',title:'Tax Burden',cost:3,atk:4,hp:4,art:'basket',text:'Counter: +1 Persuasion against Revenue policies.'},
 {id:'service_gap',title:'Service Gap',cost:3,atk:3,hp:6,art:'hospital',guard:true,text:'Guard: defend services before attacking the leader.'},
 {id:'drought_claim',title:'Drought Exposure',cost:3,atk:4,hp:5,art:'drought',text:'Argue that the budget leaves farms unprepared.'},
 {id:'debt_claim',title:'Debt Alarm',cost:4,atk:5,hp:6,art:'files',guard:true,text:'Guard: question the long-term financing plan.'},
 {id:'industry_loss',title:'Industry Alarm',cost:4,atk:5,hp:4,art:'factory',text:'Argue firms will cut investment.'},
 {id:'mounting',title:'Mounting Scrutiny',cost:1,atk:1,hp:3,art:'files',text:'A cheap follow-up question.'}
].map(c=>({...c,type:'policy',faction:'opposition',category:'Challenge'}));
const all=[...policies,...motions,...opponents],byId=Object.fromEntries(all.map(c=>[c.id,c]));
const clone=x=>JSON.parse(JSON.stringify(x));
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const note=(s,txt,kind='neutral')=>{s.events.unshift({round:s.round,txt,kind});s.events=s.events.slice(0,70)};
function rnd(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
function shuffle(s,a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(rnd(s)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function unit(s,id,ready=false){const c=byId[id];return {uid:'u'+(++s.serial),id,hp:c.hp,max:c.hp,ready};}
function draw(s,n=1){for(let i=0;i<n;i++)if(s.deck.length&&s.hand.length<10)s.hand.push(s.deck.shift())}
function activeCombo(s,pair){return pair.ids.every(id=>s.gov.some(u=>u.id===id))}
function attackValue(s,u){let n=byId[u.id].atk;if(combos[0].ids.includes(u.id)&&activeCombo(s,combos[0]))n++;if(combos[2].ids.includes(u.id)&&activeCombo(s,combos[2]))n++;return n}
function counterAttack(s,u,target){
 const c=byId[u.id];if(!target||target==='leader')return c.atk;
 const k=byId[target.id].kind;
 if(u.id==='overrun'&&k==='investment')return c.atk+1;
 if(u.id==='shortage'&&k==='investment'&&!s.gov.some(x=>x.id==='apprenticeships'))return c.atk+2;
 if((u.id==='tax_burden'||u.id==='squeeze')&&k==='revenue')return c.atk+1;
 return c.atk;
}
function fiscal(s){return F.assess({selected:s.slate,shock:s.shock})}
function fresh(seed=20261228){
 const s={seed:seed>>>0,rng:seed>>>0,round:1,energy:2,opEnergy:0,serial:0,govHP:30,oppHP:30,gov:[],opp:[],hand:['apprenticeships','upper_levy','rail','audit','medicines'],deck:[],opDeck:[],tabled:[],slate:[],shock:false,events:[],phase:'player',winner:null,reason:null,selected:null,attacks:0,played:0};
 s.deck=shuffle(s,[...policies.map(c=>c.id).filter(id=>!s.hand.includes(id)&&id!=='drought_relief'),...motions.map(c=>c.id).filter(id=>!s.hand.includes(id))]);
 // Guarantee a second fiscal revenue policy before the shock without scripting every choice.
 const j=s.deck.indexOf('company_levy');s.deck.splice(j,1);s.deck.unshift('company_levy');
 s.opDeck=['delay','shortage','squeeze',...shuffle(s,['tax_burden','service_gap','drought_claim','debt_claim','industry_loss','mounting','delay','shortage'])];
 s.opp.push(unit(s,'overrun',true));
 note(s,'Cost Overrun enters as your first challenge.','opposition');
 note(s,'You have 2 Influence. Table a policy now; it argues from next round.','government');
 return s;
}
function check(s){if(s.phase==='finished')return true;if(s.govHP<=0||s.oppHP<=0){finish(s,s.govHP<=0?(s.oppHP<=0?'draw':'opposition'):'government','Resolve exhausted');return true}return false}
function finish(s,winner,reason){s.phase='finished';s.winner=winner;s.reason=reason;note(s,winner==='draw'?'The debate ends level.':(winner==='government'?'Government wins the debate.':'Opposition wins the debate.'),'result')}
function hurt(s,side,n){const key=side==='gov'?'govHP':'oppHP';s[key]=clamp(s[key]-n,0,30)}
function prune(s){for(const side of ['gov','opp'])s[side]=s[side].filter(u=>{if(u.hp>0)return true;note(s,byId[u.id].title+' leaves the debate.',side==='gov'?'opposition':'government');return false})}
function eligibleTargets(s,id){
 const c=byId[id];if(!c||!s.hand.includes(id)||s.phase!=='player'||c.cost>s.energy)return [];
 if(c.target==='enemy')return s.opp.map(u=>u.uid);
 if(c.target==='friend')return s.gov.filter(u=>u.hp<u.max).map(u=>u.uid);
 if(c.target==='friendUsed')return s.gov.filter(u=>!u.ready&&u.enteredRound!==s.round).map(u=>u.uid);
 return [];
}
function canPlay(s,id){const c=byId[id];return !!c&&s.phase==='player'&&s.hand.includes(id)&&s.energy>=c.cost&&(c.type==='policy'?s.gov.length<5:c.target==='none'||eligibleTargets(s,id).length>0)}
function toggleSlate(s,id){if(!stat[id])return false;if(s.phase!=='finished'&&!s.tabled.includes(id))return false;if(s.slate.includes(id)){s.slate=s.slate.filter(x=>x!==id);return true}if(s.slate.length>=4)return false;s.slate.push(id);return true}
function play(s,id,target){
 if(!canPlay(s,id))return false;
 const c=byId[id];if(c.type==='motion'&&c.target!=='none'&&!eligibleTargets(s,id).includes(target))return false;
 s.energy-=c.cost;s.hand.splice(s.hand.indexOf(id),1);s.played++;
 if(c.type==='policy'){
  const u=unit(s,id);u.enteredRound=s.round;s.gov.push(u);
  if(!s.tabled.includes(id))s.tabled.push(id);
  if(s.slate.length<4&&!s.slate.includes(id))s.slate.push(id);
  note(s,c.title+' tabled. '+(c.guard?'Guard protects Government.':'Ready next round.'),'government');
  if(id==='drought_relief'){s.govHP=clamp(s.govHP+3,0,30);note(s,'Emergency relief restores 3 Government Resolve.','government')}
 }else{
  note(s,c.title+' played.','government');
  if(id==='audit'){const u=s.opp.find(u=>u.uid===target);u.hp-=c.damage;note(s,c.damage+' damage to '+byId[u.id].title+'.','government')}
  if(id==='costings'){const u=s.gov.find(u=>u.uid===target);u.hp=clamp(u.hp+c.heal,0,u.max)}
  if(id==='urgency'){s.gov.find(u=>u.uid===target).ready=true}
  if(id==='committee'){for(const u of s.opp)u.hp-=2}
  if(id==='address')s.govHP=clamp(s.govHP+5,0,30);
  if(id==='brief')draw(s,2);
  prune(s);check(s)
 }
 return true;
}
function legalAttack(s,uid){
 if(s.phase!=='player')return [];
 let u=s.gov.find(x=>x.uid===uid);if(!u||!u.ready)return [];
 let guards=s.opp.filter(x=>byId[x.id].guard);return guards.length?guards.map(u=>u.uid):[...s.opp.map(u=>u.uid),'leader'];
}
function battle(s,a,d,side){
 const other=side==='gov'?'opp':'gov',aa=side==='gov'?attackValue(s,a):counterAttack(s,a,d);
 a.ready=false;
 if(d==='leader'){hurt(s,other,aa);note(s,byId[a.id].title+' challenges the '+(other==='gov'?'Government':'Opposition')+' leader for '+aa+'.',side==='gov'?'government':'opposition')}
 else{const dd=other==='gov'?attackValue(s,d):counterAttack(s,d,a);d.hp-=aa;a.hp-=dd;note(s,byId[a.id].title+' clashes with '+byId[d.id].title+' · '+aa+' / '+dd+'.',side==='gov'?'government':'opposition')}
 prune(s);check(s);
}
function attack(s,uid,target){if(!legalAttack(s,uid).includes(target))return false;const u=s.gov.find(x=>x.uid===uid),d=target==='leader'?'leader':s.opp.find(x=>x.uid===target);s.attacks++;battle(s,u,d,'gov');return true}
function ai(s){
 s.opEnergy=s.round;
 // Earlier cards attack before the opposition tables new challenges.
 for(const a of [...s.opp]){
  if(s.phase==='finished')return;if(!s.opp.some(u=>u.uid===a.uid))continue;
  const available=s.gov.filter(u=>byId[u.id].guard),targets=available.length?available:s.gov;
  let d=null,aa=byId[a.id].atk;
  if(targets.length){
   const score=x=>(x.hp<=counterAttack(s,a,x)?7:0)+attackValue(s,x)*1.25-x.hp*.2+(counterAttack(s,a,x)-aa);const ranked=[...targets].sort((x,y)=>score(y)-score(x));
   // Make opponents tactical without omniscience: guard mandatory, or trade when favorable.
   if(available.length||ranked[0].hp<=counterAttack(s,a,ranked[0])||rnd(s)<.50)d=ranked[0];
  }
  battle(s,a,d||'leader','opp');
 }
 if(s.phase==='finished')return;
 // Debate challenges are cards, not magical periodic damage: spend real AI influence.
 let count=0;
 while(s.opp.length<5&&s.opEnergy>0&&count<(s.round>=4?2:1)){let j=s.opDeck.findIndex(id=>byId[id].cost<=s.opEnergy);if(j<0)break;let id=s.opDeck.splice(j,1)[0],c=byId[id];s.opEnergy-=c.cost;s.opp.push(unit(s,id,true));count++;note(s,'Opposition tables '+c.title+' ('+c.cost+' Influence).','opposition')}
}
function end(s){
 if(s.phase!=='player')return false;s.phase='opposition';
 const f=fiscal(s);if(f.deficit>F.BASE.ceiling){hurt(s,'gov',2);note(s,'Over the A$30b borrowing ceiling: Government loses 2 Resolve.','opposition');if(check(s))return true}
 ai(s);if(s.phase==='finished')return true;
 if(s.round===6){let w=s.govHP===s.oppHP?'draw':s.govHP>s.oppHP?'government':'opposition';finish(s,w,'Six rounds complete');return true}
 s.round++;s.energy=s.round+1;s.gov.forEach(u=>u.ready=true);
 if(s.round===3){s.shock=true;if(s.hand.length<10)s.hand.push('drought_relief');else s.deck.unshift('drought_relief');note(s,'Queensland drought: A$4b emergency outlays; Drought Relief enters the hand.','opposition')}
 draw(s,2);
 if(activeCombo(s,combos[1])){s.govHP=clamp(s.govHP+2,0,30);note(s,'Care network restores 2 Government Resolve.','government')}
 s.phase='player';note(s,'Round '+s.round+': '+s.energy+' Influence replenished.','government');return true
}
function proposal(s){return F.proposal({selected:s.slate.slice(),shock:s.shock})}
const api={policies,motions,opponents,byId,combos,names,fresh,fiscal,play,canPlay,eligibleTargets,legalAttack,attack,end,toggleSlate,attackValue,counterAttack,activeCombo,proposal,clone};
global.BudgetDuel=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
