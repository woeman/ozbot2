const RULES = (() => {
 const BASE={revenue:650,spending:660,ceiling:30,slots:4,requiredVotes:76,blocThreshold:6,coreVotes:54,totalSeats:150};
 const BLOCS=[{id:'Regional', label:'Regional',seats:20},{id:'Workers',label:'Workers',seats:24},{id:'Enterprise',label:'Enterprise',seats:18},{id:'Services',label:'Public services',seats:18},{id:'Fiscal',label:'Fiscal caucus',seats:16}];
 const KEYS=['Growth','Jobs','Services','Resilience','Portfolio'];
 const CARDS=[
 {id:'rail',title:'Regional Rail',type:'Investment',art:'rail',glyph:'↗',spending:16,revenue:0,desc:'Lower freight costs over time. Construction boosts jobs now.',effects:{Growth:3,Jobs:2,Portfolio:2},blocs:{Regional:3,Enterprise:2,Fiscal:-1}},
 {id:'apprenticeships',title:'Apprenticeships',type:'Workforce',art:'tools',glyph:'✧',spending:10,revenue:0,desc:'Train workers today, so projects have the skills tomorrow.',effects:{Growth:1,Jobs:4,Portfolio:1},blocs:{Workers:3,Enterprise:2}},
 {id:'tax_relief',title:'Cost-of-Living Relief',type:'Tax relief',art:'basket',glyph:'⊙',spending:0,revenue:-12,desc:'Households keep more income. Public receipts fall now.',effects:{Growth:1,Services:2,Portfolio:1},blocs:{Workers:3,Services:1,Fiscal:-2}},
 {id:'company_levy',title:'Company Levy',type:'Revenue',art:'factory',glyph:'◇',spending:0,revenue:18,desc:'Raise revenue from profitable firms. Squeeze your own margins.',effects:{Growth:-1,Portfolio:-3,Services:1},blocs:{Workers:2,Enterprise:-3,Fiscal:2}},
 {id:'regional_clinics',title:'Regional Clinics',type:'Health',art:'hospital',glyph:'✚',spending:14,revenue:0,desc:'Expand health access and local jobs. Benefits build slowly.',effects:{Jobs:2,Services:4,Portfolio:1},blocs:{Regional:2,Services:3,Workers:1,Fiscal:-1}},
 {id:'upper_levy',title:'High-Income Levy',type:'Revenue',art:'coins',glyph:'◈',spending:0,revenue:14,desc:'Raise tax from higher incomes. Some spending power falls.',effects:{Growth:-1,Services:1,Portfolio:-1},blocs:{Workers:2,Enterprise:-1,Fiscal:2}},
 {id:'medicines',title:'Cheaper Medicines',type:'Health',art:'pharmacy',glyph:'✚',spending:8,revenue:0,desc:'Subsidise medicines; access rises and pharmacy visits may grow.',effects:{Services:3,Portfolio:2},blocs:{Services:3,Workers:1,Regional:1}},
 {id:'alpine',title:'Regional Tourism',type:'Industry',art:'mountains',glyph:'△',spending:8,revenue:0,desc:'Support accommodation and travel. Your Snowy Mountains lodge gains.',effects:{Growth:2,Jobs:2,Portfolio:3},blocs:{Regional:2,Enterprise:2,Fiscal:-1}},
 {id:'efficiency',title:'Freeze Admin Growth',type:'Savings',art:'files',glyph:'≡',spending:-13,revenue:0,desc:'Trim administrative spending. Less capacity for public services.',effects:{Jobs:-1,Services:-2,Portfolio:0},blocs:{Fiscal:3,Services:-2,Workers:-1}},
 {id:'drought_relief',title:'Drought Relief',type:'Emergency',art:'drought',glyph:'☀',spending:12,revenue:0,desc:'Repair drought damage and protect farms. Immediate cost, lasting relief.',effects:{Jobs:1,Resilience:5,Portfolio:2},blocs:{Regional:4,Workers:1,Fiscal:-1},shock:true}
 ];
 const get=id=>CARDS.find(c=>c.id===id);
 function fresh(){return{selected:[],order:[],revealed:CARDS.slice(0,6).map(c=>c.id),shock:false,submitted:false}}
 function assess(s){
  let spending=BASE.spending+(s.shock?4:0),revenue=BASE.revenue;
  const effects=Object.fromEntries(KEYS.map(k=>[k,0]));
  const leaning=Object.fromEntries(BLOCS.map(k=>[k.id,0]));
  if(s.shock){effects.Resilience=-3;effects.Portfolio=-1;}
  for(const id of s.selected){const c=get(id);if(!c)continue;spending+=c.spending;revenue+=c.revenue;for(const k of KEYS)effects[k]+=c.effects[k]||0;for(const b of BLOCS)leaning[b.id]+=c.blocs[b.id]||0}
  const combo=s.selected.includes('rail')&&s.selected.includes('apprenticeships');
  if(combo){effects.Growth+=2;effects.Jobs+=2;leaning.Enterprise+=1;leaning.Workers+=1}
  const balance=revenue-spending,deficit=Math.max(0,-balance);
  if(deficit>20)leaning.Fiscal-=2;
  if(deficit>BASE.ceiling)leaning.Fiscal-=2;
  const blocSupport=Object.fromEntries(BLOCS.map(b=>[b.id,leaning[b.id]]));
  let projectedVotes=BASE.coreVotes;
  for(const b of BLOCS)if(blocSupport[b.id]>=BASE.blocThreshold)projectedVotes+=b.seats;
  return{revenue,spending,balance,deficit,room:BASE.ceiling-deficit,effects,blocSupport,projectedVotes,requiredVotes:BASE.requiredVotes,combo,canReview:s.selected.length===BASE.slots&&deficit<=BASE.ceiling}
 }
 function pick(s,id){
  if(s.submitted||s.selected.length>=BASE.slots||!s.revealed.includes(id)||s.selected.includes(id)||!get(id))return false;
  s.selected.push(id);s.order.push(id);
  const next=CARDS.find(c=>!c.shock&&!s.revealed.includes(c.id));
  if(next)s.revealed.push(next.id);
  if(s.selected.length>=2&&!s.shock){s.shock=true;s.revealed.push('drought_relief')}
  return true;
 }
 function remove(s,id){if(s.submitted||!s.selected.includes(id))return false;s.selected=s.selected.filter(x=>x!==id);s.order=s.order.filter(x=>x!==id);return true}
 function undo(s){return s.order.length?remove(s,s.order[s.order.length-1]):false}
 function hand(s){return s.revealed.filter(id=>!s.selected.includes(id)).map(get)}
 function proposal(s){const a=assess(s);if(!a.canReview)throw Error('Select four policies within the borrowing limit.');return{schema:'ausvote.budget.v1',scenario:'may-budget-year-1',year:1,fictional:true,units:'AUD billions, illustrative',policyIds:s.selected.slice(),policies:s.selected.map(id=>{const c=get(id);return{id:c.id,title:c.title,spending:c.spending,revenue:c.revenue,effects:c.effects,blocs:c.blocs}}),fiscal:{revenue:a.revenue,spending:a.spending,balance:a.balance,deficit:a.deficit,ceiling:BASE.ceiling},blocSupport:a.blocSupport,projectedVotes:a.projectedVotes,requiredVotes:a.requiredVotes,shock:s.shock?'queensland-drought':null,combo:a.combo?'rail-apprenticeships':null,impact:a.effects,stage:'proposal-not-passed'}}
 return{BASE,BLOCS,KEYS,CARDS,get,fresh,assess,pick,remove,undo,hand,proposal}
})();

globalThis.BudgetFiscal=RULES;
if(typeof module!=="undefined")module.exports=RULES;
