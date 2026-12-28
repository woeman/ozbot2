'use strict';
const D=BudgetDuel,F=BudgetFiscal,$=id=>document.getElementById(id),modal=$('modal'),dialog=modal.querySelector('.dialog');
let state=D.fresh(),selected=null,mode=null,origin=null,seed=state.seed,flashId=null,announce='Choose a card costing 2 Influence or less.';
const money=n=>'A$'+Math.abs(n)+'b',snum=n=>n>0?'+'+n:n<0?'−'+Math.abs(n):'0',text=(id,v)=>{$(id).textContent=v},esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function fiscalLabel(c){return c.type==='motion'?{t:'NO $ COST',cls:''}:c.revenue>0?{t:'+'+money(c.revenue)+' rev.',cls:'raise'}:c.revenue<0?{t:'−'+money(c.revenue)+' rev.',cls:'spend'}:c.spending<0?{t:money(c.spending)+' saved',cls:'raise'}:{t:money(c.spending)+' spend',cls:'spend'}}
function art(c){return 'art/'+c.art+'.jpg'}
function targets(){if(!selected)return [];return selected.kind==='attack'?D.legalAttack(state,selected.id):D.eligibleTargets(state,selected.id)}
function statBadge(atk,hp,hurt=false){return '<span class="icon-stat" title="Persuasion">⚒ '+atk+'</span><span class="icon-stat health '+(hurt?'hurt':'')+'" title="Resolve">♥ '+hp+'</span>'}
function unitHTML(u,side){const c=D.byId[u.id],target=targets().includes(u.uid),sel=selected?.kind==='attack'&&selected.id===u.uid,ready=side==='gov'&&u.ready&&state.phase==='player',atk=side==='gov'?D.attackValue(state,u):c.atk;
 return '<button type="button" class="unit '+(ready?'ready ':'')+(side==='gov'&&!ready?'used ':'')+(target?'target ':'')+(sel?'selected ':'')+(flashId===u.uid?'flash':'')+'" data-unit="'+u.uid+'" data-side="'+side+'" title="'+esc(c.text)+'" aria-label="'+esc(c.title+', persuasion '+atk+', resolve '+u.hp+(c.guard?', guard':'')+(ready?', ready to attack':'')+(target?', valid target':''))+'"><div class="unit-art"><img src="'+art(c)+'" alt=""><span class="badge">'+(c.guard?'GUARD':ready?'READY':side==='gov'?'WAIT':c.text.startsWith('Counter')?'COUNTER':'CHALLENGE')+'</span></div><div class="unit-title">'+esc(c.title)+'</div><div class="unit-stats">'+statBadge(atk,u.hp,u.hp<u.max)+'</div></button>';
}
function blank(){return '<div class="slot-empty" aria-hidden="true"><span>✧</span><small>open desk</small></div>'}
function renderBoard(id,units,side){$(id).innerHTML=units.map(u=>unitHTML(u,side)).join('')+Array.from({length:5-units.length},blank).join('')}
function cardHTML(id){
 const c=D.byId[id],aff=D.canPlay(state,id),target=c.type==='motion'&&c.target!=='none',sel=selected?.kind==='card'&&selected.id===id,f=fiscalLabel(c);
 const short=c.type==='motion'?c.text:c.guard?'Guard · protects your leader.':c.id==='drought_relief'?'Emergency relief · Restore 3 Government Resolve.':(D.combos.find(p=>p.ids.includes(c.id))?.name||Object.entries(c.effects).filter(([k,n])=>n>0&&k!=='Portfolio').map(([k,n])=>D.names[k]+' +'+n).slice(0,2).join(' · '));
 const detail=esc(short);
 return '<button type="button" class="hand-card '+(c.type==='motion'?'motion ':'')+(aff?'playable ':'unavailable ')+(sel?'selected':'')+'" data-card="'+id+'" aria-label="'+esc(c.title+', '+c.cost+' influence, '+(c.type==='motion'?c.text:c.atk+' persuasion, '+c.hp+' resolve, '+f.t))+'" title="'+esc(c.text)+'"><div class="cost">'+c.cost+'</div><div class="card-title">'+esc(c.title)+'</div><div class="card-art"><img src="'+art(c)+'" alt=""><span class="card-type">'+esc(c.category)+'</span></div><div class="card-details">'+detail+'</div><div class="card-bottom">'+(c.type==='motion'?'<span>'+ (target?'Choose target':'Immediate')+'</span>':'<span class="icon-stat">⚒ '+c.atk+'</span>')+'<span class="card-money '+f.cls+'">'+f.t+'</span>'+(c.type==='motion'?'':'<span class="icon-stat health">♥ '+c.hp+'</span>')+'</div></button>';
}
function setAnn(msg){announce=msg;text('status',msg)}
function render(){
 if(selected&&(!targets().length||state.phase==='finished'))selected=null;
 const f=D.fiscal(state);
 text('round',state.round+' / 6');text('revenue',money(f.revenue));text('spending',money(f.spending));text('balance-label',f.balance<0?'Deficit':f.balance>0?'Surplus':'Balance');text('balance',(f.balance>0?'+':'')+money(f.balance));$('balance').className=f.balance<0?'bad':'good';
 text('room',f.room<0?money(f.room)+' over':money(f.room)+' left');$('room').className=f.room<0?'bad':'good';text('votes',f.projectedVotes+'/76');$('votes').className=f.projectedVotes>=76?'good':'';text('draft-count',state.slate.length+' / 4');text('enemyHP',state.oppHP);text('playerHP',state.govHP);
 $('enemyHpBar').style.width=state.oppHP/30*100+'%';$('playerHpBar').style.width=state.govHP/30*100+'%';
 $('enemyLeader').classList.toggle('target',targets().includes('leader'));$('enemyLeader').title='Opposition Resolve '+state.oppHP+' / 30. '+(state.opp.some(u=>D.byId[u.id].guard)?'Guard blocks attacks.':'Select a ready policy to challenge the leader.');
 renderBoard('opponents',state.opp,'opp');renderBoard('policies',state.gov,'gov');
 $('crisis').hidden=!state.shock;let combos=D.combos.filter(p=>D.activeCombo(state,p));text('combo',combos.length?'✦ '+combos.map(p=>p.name).join(' + '):'COMBOS · Rail + skills · Care network');$('combo').classList.toggle('lit',combos.length>0);
 text('handCount',state.hand.length+' cards');text('deckCount','Draw pile '+state.deck.length);text('influenceText',state.energy+'/'+(state.round+1));$('influencePips').innerHTML=Array.from({length:state.round+1},(_,i)=>'<span class="pip '+(i>=state.energy?'spent':'')+'"></span>').join('');
 let oldScroll=$('hand').scrollLeft;$('hand').innerHTML=state.hand.map(cardHTML).join('')||'<p>Hand empty · End turn to draw cards.</p>';$('hand').scrollLeft=oldScroll;
 $('endTurn').innerHTML=state.phase==='finished'?'REVIEW BUDGET <span>›</span>':'END TURN <span>›</span>';$('endTurn').classList.toggle('finish',state.phase==='finished');$('cancel').hidden=!selected;
 let msg=state.phase==='finished'?(state.winner==='government'?'Government wins the debate!':state.winner==='opposition'?'Opposition wins the debate.':'The debate is tied.')+' · Review your proposal.':selected?(selected.kind==='attack'?'Choose a highlighted challenge or the leader.':'Choose a highlighted target.'):(state.round===1&&state.played===0?'Table a policy to begin the debate.':state.events[0]?.txt||'Your turn.');
 text('centerMessage',msg);text('status',announce);
}
// Presentation-only motion: preserve inputs and deterministic duel state.
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function movement(from,to,card,label=''){
 if(reduced()||!from||!to)return;
 const ghost=document.createElement('div');
 ghost.className='flight-card';ghost.setAttribute('aria-hidden','true');
 Object.assign(ghost.style,{left:from.left+'px',top:from.top+'px',width:from.width+'px',height:from.height+'px'});
 ghost.innerHTML='<img src="'+art(card)+'" alt="">';document.body.append(ghost);
 const dx=to.left+to.width/2-from.left-from.width/2,dy=to.top+to.height/2-from.top-from.height/2;
 let seq=ghost.animate([{transform:'translate(0,0) scale(.94)',opacity:.92},{transform:'translate('+dx*.72+'px,'+dy*.70+'px) rotate(-5deg) scale(.8)',opacity:.97,offset:.56},{transform:'translate('+dx+'px,'+dy+'px) scale(.45)',opacity:0}],{duration:390,easing:'cubic-bezier(.2,.7,.22,1)'});
 seq.onfinish=()=>ghost.remove();seq.oncancel=()=>ghost.remove();
 if(label){const f=document.createElement('div');f.className='hit-effect';f.textContent=label;f.setAttribute('aria-hidden','true');f.style.left=(to.left+to.width/2-20)+'px';f.style.top=(to.top+to.height/2-12)+'px';document.body.append(f);let a=f.animate([{opacity:0,transform:'scale(.7)'},{opacity:1,transform:'scale(1.18) translateY(-8px)',offset:.3},{opacity:0,transform:'scale(.98) translateY(-28px)'}],{delay:200,duration:620,easing:'ease-out'});a.onfinish=()=>f.remove();a.oncancel=()=>f.remove();}
}
function unitRect(uid){return document.querySelector('[data-unit="'+uid+'"]')?.getBoundingClientRect()}
function handRect(id){return document.querySelector('[data-card="'+id+'"]')?.getBoundingClientRect()}
function getUnit(uid){return [...state.gov,...state.opp].find(u=>u.uid===uid)}
function playCard(id){const c=D.byId[id];if(state.phase==='finished'){setAnn('The debate has ended. Review your budget.');return}
 if(selected?.kind==='card'&&selected.id===id){selected=null;setAnn('Target cancelled.');render();return}
 if(!D.canPlay(state,id)){setAnn(c.cost>state.energy?'Not enough Influence for '+c.title+'.':c.type==='policy'&&state.gov.length===5?'Your policy desk is full. Challenge opponents first.':'No eligible target for '+c.title+'.');return}
 if(c.type==='motion'&&c.target!=='none'){selected={kind:'card',id};setAnn(c.text+' Select a highlighted card.');render();return}
 const from=handRect(id);selected=null;if(D.play(state,id)){setAnn(c.type==='policy'?c.title+' tabled. It can challenge next round.':c.title+' resolved.');render();if(c.type==='policy'){const u=state.gov.find(u=>u.id===id);movement(from,unitRect(u.uid),c)}else movement(from,$('centerMessage').getBoundingClientRect(),c,'✦')}showFinishedIfNeeded();
}
function chooseUnit(uid,side){const u=getUnit(uid);if(!u)return;const c=D.byId[u.id];
 if(selected&&targets().includes(uid)){
  if(selected.kind==='card'){const id=selected.id,from=handRect(id),to=unitRect(uid);if(D.play(state,id,uid)){selected=null;flashId=uid;setAnn(D.byId[id].title+' resolved.');render();movement(from,to,D.byId[id],D.byId[id].damage?'−'+D.byId[id].damage:D.byId[id].heal?'+'+D.byId[id].heal:'✦');flashId=null;showFinishedIfNeeded()}return}
  const a=getUnit(selected.id),from=unitRect(selected.id),to=unitRect(uid),n=D.attackValue(state,a);if(D.attack(state,selected.id,uid)){selected=null;flashId=uid;setAnn('Challenge resolved.');render();movement(from,to,D.byId[a.id],'−'+n);flashId=null;showFinishedIfNeeded()}return
 }
 if(side==='gov'&&u.ready&&state.phase==='player'){selected=selected?.kind==='attack'&&selected.id===uid?null:{kind:'attack',id:uid};setAnn(selected?(D.legalAttack(state,uid).includes('leader')?'Choose any challenge or the opposing leader.':'Answer the opposing Guard first.'):'Attack cancelled.');render();return}
 setAnn(c.title+' · '+(side==='gov'&&!u.ready?'Wait until next round. ':c.guard?'Guard blocks direct attacks. ':'')+c.text);
}
function challengeLeader(){const a=selected?.kind==='attack'?getUnit(selected.id):null,from=a?unitRect(a.uid):null,to=$('enemyLeader').getBoundingClientRect(),n=a?D.attackValue(state,a):0;if(selected?.kind==='attack'&&D.attack(state,selected.id,'leader')){selected=null;setAnn('The Opposition leader loses Resolve.');render();movement(from,to,D.byId[a.id],'−'+n);showFinishedIfNeeded()}else{setAnn(state.opp.some(u=>D.byId[u.id].guard)?'An active Guard must be answered before the leader.':'Select a ready policy, then the Opposition leader.');}}
function endTurn(){if(state.phase==='finished'){openDraft();return}
 selected=null;D.end(state);setAnn(state.phase==='finished'?'Debate ended. Finish the fiscal proposal.':'Opposition has responded. Round '+state.round+' begins.');render();showFinishedIfNeeded()
}
function showFinishedIfNeeded(){if(state.phase==='finished'){$('endTurn').focus({preventScroll:true});}}
function openModal(kind){origin=document.activeElement;mode=kind;modal.hidden=false;document.body.style.overflow='hidden';dialog.focus()}
function closeModal(){modal.hidden=true;document.body.style.overflow='';mode=null;origin?.focus?.({preventScroll:true})}
function help(){
 openModal('help');$('modalBody').innerHTML='<p class="eyebrow">A fictional Australian budget game</p><h2>Argue a good budget.</h2><p>Win the six-round debate against Kerr, while assembling four policies that fit an annual A$30b borrowing ceiling. The duel is a forecast, not Parliament passing the budget.</p><div class="guide-steps">'+
 '<article class="guide-step"><img src="art/rail.jpg" alt=""><div><strong>1 · Table cards</strong><p>Influence replenishes and grows each round. Buy permanent policies or play immediate motions; Influence is not money.</p></div></article>'+
 '<article class="guide-step"><img src="art/files.jpg" alt=""><div><strong>2 · Challenge</strong><p>Click a ready green outlined policy, then an opposing card or leader. Cards exchange damage. Guards must be beaten first.</p></div></article>'+
 '<article class="guide-step"><img src="art/coins.jpg" alt=""><div><strong>3 · Draft and seal</strong><p>End turn for opposition to act. Deficits over A$30b cost 2 Resolve. At the end, choose four legal policies and export the existing Parliament-compatible proposal.</p></div></article></div>'+
 '<p><b>Combos:</b> Regional Rail + Apprenticeships give each +1 Persuasion. Regional Clinics + Cheaper Medicines restore 2 Government Resolve per round. Both levies gain +1 Persuasion. Opposition counters target particular sectors; Apprenticeships disables the Skills Shortage bonus. In round 3, drought adds A$4b of costs.</p><p><b>Controls:</b> click or tap. Ready policies attack once per turn, unless refreshed by Urgency Motion. New policies wait until next round. Escape cancels a target. No real-world predictions or enacted budget.</p><div class="action-row"><button class="primary" data-close>Back to the debate ›</button></div>';
}
function openDraft(){openModal('draft');renderDraft()}
function renderDraft(){
 const f=D.fiscal(state),finished=state.phase==='finished',legal=f.canReview, outcome=finished?'<div class="outcome '+(state.winner==='opposition'?'loss':'')+'">'+(state.winner==='government'?'Government wins':state.winner==='opposition'?'Opposition wins':'A tied debate')+' · '+state.govHP+' : '+state.oppHP+'<div style="font:12px system-ui; margin-top:4px">'+esc(state.reason)+'. Political and fiscal outcomes are assessed separately.</div></div>':'';
 $('modalBody').innerHTML='<p class="eyebrow">Treasury · budget papers</p><h2>'+ (finished?'Seal your proposal':'Review the working draft')+'</h2>'+outcome+
 '<div class="fiscal-summary"><div><span>Revenue</span><strong>'+money(f.revenue)+'</strong></div><div><span>Spending</span><strong>'+money(f.spending)+'</strong></div><div><span>Annual '+(f.balance<0?'deficit':'surplus')+'</span><strong class="'+(f.room<0?'bad':'')+'">'+money(f.balance)+'</strong></div><div><span>Projected seats</span><strong>'+f.projectedVotes+'/76</strong></div></div>'+
 '<p><b>'+state.slate.length+' / 4</b> policies · '+(f.room<0?money(f.room)+' over borrowing ceiling':money(f.room)+' borrowing room remaining')+'. '+(finished?'You may revise any policy now, including those not tabled during debate.':'Only tabled policies are eligible during the debate. Retired cards remain in the working draft.')+'</p>'+
 '<div class="draft-grid">'+D.policies.filter(c=>finished||state.tabled.includes(c.id)).map(c=>{let active=state.slate.includes(c.id);return '<button class="draft-card '+(active?'active':'')+'" data-draft-id="'+c.id+'" '+(!active&&state.slate.length===4?'disabled':'')+' aria-label="'+esc((active?'Remove ':'Add ')+c.title)+'"><img alt="" src="'+art(c)+'"><div><strong>'+esc(c.title)+'</strong><small>'+esc(fiscalLabel(c).t)+' · '+(state.tabled.includes(c.id)?'Tabled in debate':'Not tabled')+'</small></div><span>'+(active?'✓':'+')+'</span></button>'}).join('')+'</div>'+
 '<h3>Illustrative economic effects</h3><p>'+Object.entries(f.effects).map(([k,v])=>esc(D.names[k])+' <b>'+snum(v)+'</b>').join(' · ')+'</p><p class="export-note">'+(finished?(legal?'Ready to export: the proposal remains unpassed. Import the JSON into The Division.':'Select exactly four policies and a deficit of A$30b or less.'):'Finish the debate to export. Your deficit at each End turn is a gameplay pressure.')+'</p>'+
 '<div class="action-row"><button class="secondary" data-close>Return</button>'+(finished?'<button class="secondary" id="copy" '+(!legal?'disabled':'')+'>Copy proposal</button><button class="primary" id="export" '+(!legal?'disabled':'')+'>Download proposal JSON</button><a class="secondary" href="../the-division/">Open Parliament ›</a>':'')+'</div><p id="exportStatus" role="status"></p>';
 if(finished&&legal){$('export').onclick=exportProposal;$('copy').onclick=copyProposal}
}
function exportProposal(){try{const p=D.proposal(state),blob=new Blob([JSON.stringify(p,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ausvote-budget-proposal.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);text('exportStatus','Proposal downloaded. Import it in The Division.')}catch(e){text('exportStatus',e.message)}}
async function copyProposal(){let p=JSON.stringify(D.proposal(state),null,2);try{await navigator.clipboard.writeText(p);text('exportStatus','Proposal JSON copied.')}catch{let area=document.createElement('textarea');area.value=p;area.setAttribute('aria-label','Copy proposal JSON');area.style.width='100%';area.rows=6;$('exportStatus').replaceChildren(area);area.select()}}
function showLog(){openModal('log');$('modalBody').innerHTML='<p class="eyebrow">Treasury · debate record</p><h2>Debate notes</h2><p>Latest events first. This is a fictional pre-Parliament debate.</p><div class="log-list">'+state.events.map(e=>'<div class="log-line '+e.kind+'"><b>R'+e.round+'</b><span>'+esc(e.txt)+'</span></div>').join('')+'</div><div class="action-row"><button class="primary" data-close>Return to desk</button></div>'}
function restart(){openModal('restart');$('modalBody').innerHTML='<p class="eyebrow">Treasury · another draft</p><h2>Start a new debate?</h2><p>The current game will be replaced. No files or saves are affected.</p><div class="action-row"><button class="secondary" data-close>Keep playing</button><button class="secondary" id="sameSeed">Replay same deck</button><button class="primary" id="newSeed">New shuffled deck</button></div>';$('sameSeed').onclick=()=>reset(seed);$('newSeed').onclick=()=>reset((Date.now()>>>0)||1)}
function reset(n){seed=n;state=D.fresh(n);selected=null;announce='Choose a card that costs 2 Influence or less.';closeModal();render();$('hand').scrollLeft=0}
$('hand').addEventListener('click',e=>{let el=e.target.closest('[data-card]');if(el)playCard(el.dataset.card)});
for(const id of ['opponents','policies'])$(id).addEventListener('click',e=>{let el=e.target.closest('[data-unit]');if(el)chooseUnit(el.dataset.unit,el.dataset.side)});
$('enemyLeader').onclick=challengeLeader;$('endTurn').onclick=endTurn;$('draft').onclick=openDraft;$('openLog').onclick=showLog;$('help').onclick=help;$('restart').onclick=restart;$('cancel').onclick=()=>{selected=null;setAnn('Target cancelled.');render()};
modal.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeModal();let card=e.target.closest('[data-draft-id]');if(card&&D.toggleSlate(state,card.dataset.draftId)){render();renderDraft()}})
document.addEventListener('keydown',e=>{
 if(!modal.hidden){if(e.key==='Escape'){closeModal();e.preventDefault()}if(e.key==='Tab'){let nodes=[...dialog.querySelectorAll('button:not(:disabled),a[href],textarea')];if(!nodes.length)return;if(e.shiftKey&&(document.activeElement===nodes[0]||document.activeElement===dialog)){e.preventDefault();nodes.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0].focus()}}return}
 if(e.key==='Escape'&&selected){selected=null;setAnn('Target cancelled.');render();e.preventDefault()}
 if(e.key.toLowerCase()==='e'&&e.target.tagName!=='TEXTAREA'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){endTurn();e.preventDefault()}
})
window.AusVoteBudgetV2={get state(){return D.clone(state)},get fiscal(){return D.fiscal(state)},get proposal(){try{return D.proposal(state)}catch{return null}},rules:D};
render();
