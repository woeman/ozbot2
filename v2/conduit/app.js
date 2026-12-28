import {WAVES,FEATURES,initialState,caps,upgradeCost,purchase,setRoute,forecast,buildJobs,settle,advance} from './engine.js';
let state=initialState(),selected='north',speed=1,elapsed=0,jobs=[],actual={wheat:0,power:0},total=0,last=performance.now(),toastTimer=null;
const $=id=>document.getElementById(id);
let world=null;
const labels={feeder:'Feeder',north:'Old bridge',south:'Viaduct',grid:'Grid',reserve:'Intertie'};
function select(id){if(!FEATURES[id])return;selected=id;render();}
function toast(msg){$('deliveryToast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('deliveryToast').textContent='',1400);}
function render(){
 const wave=WAVES[state.wave],plan=forecast(state),c=plan.caps;
 $('round').textContent=(state.wave+1)+' / '+WAVES.length;$('credits').textContent=state.credits;$('total').textContent=state.history.filter(r=>r.met).length+' / 3';
 $('waveTitle').textContent=wave.title;
 $('wheatGoal').textContent=actual.wheat+' / '+wave.wheat+' t';$('powerGoal').textContent=actual.power+' / '+wave.power+' MW';
 $('wheatProgress').style.width=actual.wheat/wave.wheat*100+'%';$('powerProgress').style.width=actual.power/wave.power*100+'%';
 $('forecast').textContent=wave.forecast;$('forecast').classList.toggle('alert',wave.closure);
 let msg=plan.met?'✓ Full contract achievable':'Shortfall: '+[plan.shortWheat?plan.shortWheat+' t wheat':'',plan.shortPower?plan.shortPower+' MW power':''].filter(Boolean).join(' + ');
 $('prediction').textContent=state.phase==='run'?'Delivering '+plan.wheat+' t · '+plan.power+' MW':msg+' · '+plan.wheat+' t / '+plan.power+' MW forecast';
 $('prediction').className=plan.met?'good':'bad';
 $('coach').textContent=state.phase==='plan'?wave.tip:state.phase==='run'?'Freight and electricity are moving through your network.':'Contract settled.';
 $('modeNote').textContent=state.route==='split'?'Split: north first, south carries the balance':'Selected: '+(state.route==='north'?'North railway':'South railway');
 $('northCap').textContent=c.north===0?'Flood closed':c.north+' t';$('southCap').textContent=c.south===0?'Not built':c.south+' t';
 $('splitCap').textContent=Math.min(c.feeder,c.north+c.south)+' t maximum';
 document.querySelectorAll('[data-route]').forEach(b=>{b.classList.toggle('chosen',state.route===b.dataset.route);b.disabled=state.phase!=='plan';b.setAttribute('aria-pressed',String(state.route===b.dataset.route))});
 $('features').replaceChildren(...Object.keys(FEATURES).map(id=>{let b=document.createElement('button'),cost=upgradeCost(state,id),value=c[id];b.dataset.feature=id;b.type='button';b.className=(selected===id?'chosen ':'')+(cost!=null&&state.credits>=cost?'available':'');b.disabled=state.phase!=='plan';let action=cost==null?'Maxed':value===0&&id!=='north'?'Build '+cost+' cr':'Upgrade '+cost+' cr';b.innerHTML='<b>'+labels[id]+' · '+(id==='north'&&wave.closure?'Closed':value+(id==='grid'||id==='reserve'?' MW':' t'))+'</b><small class="cost">'+action+'</small>';b.setAttribute('aria-label',labels[id]+', '+action);b.addEventListener('click',()=>select(id));return b}));
 const f=FEATURES[selected],cost=upgradeCost(state,selected),level=state.levels[selected];$('selectedInfo').replaceChildren();
 const desc=document.createElement('span');let more=cost!=null?' +' +f.bonus[level]+(selected==='grid'||selected==='reserve'?' MW':' t'):'';desc.innerHTML='<strong>'+f.name+'</strong> · '+f.desc+more;$('selectedInfo').append(desc);
 if(cost!=null){let buy=document.createElement('button');buy.id='purchase';buy.type='button';buy.textContent=(state.levels[selected]===0&&(selected==='south'||selected==='reserve')?'Build':'Upgrade')+' · '+cost+' cr';buy.disabled=state.phase!=='plan'||state.credits<cost;buy.addEventListener('click',()=>{if(purchase(state,selected)){toast('+'+f.bonus[level]+(selected==='grid'||selected==='reserve'?' MW':' t')+' capacity');render()}});$('selectedInfo').append(buy)}
 else{let end=document.createElement('strong');end.textContent='Fully upgraded';$('selectedInfo').append(end)}
 $('launch').disabled=state.phase!=='plan';$('dispatchHint').textContent=state.phase==='run'?'En route…':state.phase==='plan'?(plan.met?'Full contract ready':'Dispatch with shortfall?'):'Complete';
 $('speed').textContent=speed+'×';
 try{world?.status(c,state,selected)}catch(err){console.warn(err)}
}
function start(){
 if(state.phase!=='plan')return;
 jobs=buildJobs(state);actual={wheat:0,power:0};elapsed=0;state.phase='run';render();
 if(!jobs.length){finish();}
}
function finish(){
 const record=settle(state,actual);if(!record)return;
 total=state.history.reduce((n,v)=>n+v.wheat+v.power,0);
 render();
 $('summary').hidden=false;let done=state.phase==='end',perfect=state.history.every(r=>r.met);
 $('summaryTitle').textContent=done?(perfect?'The Copper Coast thrives.':'The network held — or fell short.'):(record.met?'Contract fulfilled.':'A short service.');
 $('summaryText').textContent=done?(perfect?'All three contracts delivered. Your railway and grid kept Rivermere running through the flood and harvest.':'Your infrastructure delivered '+state.history.reduce((n,r)=>n+r.wheat,0)+' / 100 t and '+state.history.reduce((n,r)=>n+r.power,0)+' / 45 MW. Try another routing or investment plan for a perfect contract.'):(record.met?'Full delivery earned two credits.':'Partial service earned '+record.earned+' credit'+(record.earned===1?'':'s')+'. Review the forecast before the next dispatch.');
 $('summaryStats').innerHTML=done?state.history.map((r,i)=>'<div class="reportRow"><b>Wave '+(i+1)+' · '+(r.met?'✓':'Partial')+'</b><span>'+r.wheat+'/'+r.targetWheat+' t · '+r.power+'/'+r.targetPower+' MW</span></div>').join(''):'<div class="reportRow"><b>Wheat delivered</b><span>'+record.wheat+' / '+record.targetWheat+' t</span></div><div class="reportRow"><b>Power supplied</b><span>'+record.power+' / '+record.targetPower+' MW</span></div><div class="reportRow"><b>Credits earned</b><span>+'+record.earned+'</span></div>';
 $('next').textContent=done?'Play again':'Plan next wave ›';
}
function resetGame(){state=initialState();jobs=[];actual={wheat:0,power:0};total=0;elapsed=0;selected='north';$('summary').hidden=true;render();world?.reset()}
$('next').addEventListener('click',()=>{if(state.phase==='end')resetGame();else if(advance(state)){jobs=[];actual={wheat:0,power:0};elapsed=0;selected=state.wave===1?'south':'feeder';$('summary').hidden=true;render();}});
$('launch').addEventListener('click',start);$('tryAgain').addEventListener('click',resetGame);
$('reset').addEventListener('click',resetGame);$('view').addEventListener('click',()=>world?.reset());
$('speed').addEventListener('click',()=>{speed=speed===1?2:speed===2?4:1;render()});
$('help').addEventListener('click',()=>{$('guide').hidden=false});$('closeGuide').addEventListener('click',()=>{$('guide').hidden=true});
document.querySelectorAll('[data-route]').forEach(b=>b.addEventListener('click',()=>{if(setRoute(state,b.dataset.route))render()}));
window.addEventListener('keydown',e=>{if(e.key==='Escape')$('guide').hidden=true;if(e.key.toLowerCase()==='r')world?.reset()});
function frame(now){
 const raw=Math.max(0,(now-last)/1000),dt=Math.min(.15,raw);last=now;
 if(state.phase==='run'){
  elapsed+=Math.min(1.2,raw)*speed;
  let changed=false;
  for(let j of jobs){if(!j.arrived&&elapsed>=j.start+j.duration){j.arrived=true;actual[j.commodity]+=j.amount;changed=true;toast(j.commodity==='wheat'?'+'+j.amount+' t to Rivermere':'+'+j.amount+' MW supplied')}}
  if(changed)render();
  if(jobs.every(j=>j.arrived))finish();
 }
 if(world){try{world.tick(dt,now/1000,jobs,elapsed,actual.power)}catch(e){console.error('3D drawing stopped',e);world=null;$('fallback').hidden=false}}
 requestAnimationFrame(frame)
}
render();
try{const {createWorld}=await import('./world.js');world=createWorld($('world'),$('mapLabels'),select);render()}catch(err){console.warn('3D view unavailable',err);$('fallback').hidden=false;}
document.addEventListener('visibilitychange',()=>{last=performance.now()});
requestAnimationFrame(frame);
// Read-only debug interface for deterministic browser verification. Normal play uses the rendered controls.
window.Conduit={snapshot:()=>JSON.parse(JSON.stringify({state,actual,total,selected,plan:forecast(state),jobs,renderer:!!world})),sceneStats:()=>world?{calls:world.renderer.info.render.calls,triangles:world.renderer.info.render.triangles,meshes:world.scene.children.length}:null};
