export const WAVES = [
 {title:'The opening service',wheat:20,power:10,closure:false,forecast:'Clear skies. The old bridge is open.',tip:'Try your existing northern railway and the power line. Save credits for the flood.'},
 {title:'A river in spate',wheat:35,power:15,closure:true,forecast:'Flood forecast: old bridge CLOSED this wave.',tip:'Build the southern viaduct, choose South (or Split), and increase feeder and grid capacity.'},
 {title:'The harvest rush',wheat:45,power:20,closure:false,forecast:'The old bridge reopens. Both routes can carry wheat.',tip:'Split the trains across the north and south tracks to meet the new target.'}
];
export const FEATURES={
 feeder:{name:'Wheatvale feeder',desc:'All trains share this line before reaching the junction.',cost:[2],bonus:[20]},
 north:{name:'Old iron bridge',desc:'The quick northern route. Floods shut it regardless of upgrades.',cost:[2],bonus:[10]},
 south:{name:'Copper viaduct',desc:'A higher southern bypass; usable even when the old iron bridge floods.',cost:[4,3],bonus:[35,15]},
 grid:{name:'Lakeside grid',desc:'A separate electrical circuit supplies Rivermere.',cost:[2,2],bonus:[10,10]},
 reserve:{name:'High Ridge intertie',desc:'An alternative ten-megawatt power circuit, parallel to the Lakeside grid.',cost:[3],bonus:[10]}
};
export const MODES=['north','south','split'];
export function initialState(){return {wave:0,credits:7,levels:{feeder:0,north:0,south:0,grid:0,reserve:0},route:'north',history:[],phase:'plan',last:null};}
export function caps(s){return {
 feeder:30+20*s.levels.feeder,north:WAVES[s.wave]?.closure?0:20+10*s.levels.north,
 south:s.levels.south===0?0:35+15*(s.levels.south-1),grid:10+10*s.levels.grid,reserve:10*s.levels.reserve
};}
export function upgradeCost(s,id){return FEATURES[id]?.cost[s.levels[id]]??null}
export function purchase(s,id){const cost=upgradeCost(s,id);if(s.phase!=='plan'||cost===null||s.credits<cost)return false;s.credits-=cost;s.levels[id]++;return true}
export function setRoute(s,mode){if(s.phase!=='plan'||!MODES.includes(mode))return false;s.route=mode;return true}
export function forecast(s){
 const demand=WAVES[s.wave];if(!demand)return null;
 const c=caps(s),needed=Math.min(demand.wheat,c.feeder);
 let n=0,so=0;
 if(s.route==='north')n=Math.min(needed,c.north);
 if(s.route==='south')so=Math.min(needed,c.south);
 if(s.route==='split'){n=Math.min(needed,c.north);so=Math.min(needed-n,c.south);}
 const p=Math.min(demand.power,c.grid+c.reserve);
 return {north:n,south:so,wheat:n+so,power:p,grid:Math.min(p,c.grid),reserve:Math.max(0,p-c.grid),met:n+so===demand.wheat&&p===demand.power,caps:c,shortWheat:demand.wheat-n-so,shortPower:demand.power-p,demand};
}
export function buildJobs(s){const p=forecast(s);if(!p)return[];let jobs=[];for(const [id,commodity,qty] of [['north','wheat',p.north],['south','wheat',p.south],['grid','power',p.grid],['reserve','power',p.reserve]]){for(let left=qty,i=0;left>0;i++){const amount=Math.min(left,5);left-=amount;jobs.push({id,commodity,amount,index:i});}}
 // Interleave train departures to prevent simultaneous loading on feeder when running two tracks.
 let trains=jobs.filter(j=>j.commodity==='wheat');let power=jobs.filter(j=>j.commodity==='power');
 let alternating=[];let ns=trains.filter(j=>j.id==='north'),ss=trains.filter(j=>j.id==='south');while(ns.length||ss.length){if(ns.length)alternating.push(ns.shift());if(ss.length)alternating.push(ss.shift())}
 alternating.forEach((j,i)=>{j.start=.8+i*1.18;j.duration=j.id==='south'?7.2:5.9});power.forEach((j,i)=>{j.start=.3+i*1.55;j.duration=3.6});
 return alternating.concat(power).map((j,i)=>({...j,key:i,arrived:false}));}
export function settle(s,actual){if(s.phase!=='run')return false;const d=WAVES[s.wave];const w=Math.min(d.wheat,actual.wheat||0),p=Math.min(d.power,actual.power||0);const met=w===d.wheat&&p===d.power;const record={wave:s.wave,wheat:w,power:p,targetWheat:d.wheat,targetPower:d.power,met,earned:met?2:(w>0||p>0?1:0)};s.history.push(record);s.last=record;s.credits+=record.earned;s.phase=s.wave===WAVES.length-1?'end':'report';return record}
export function advance(s){if(s.phase!=='report')return false;s.wave++;s.phase='plan';return true}
