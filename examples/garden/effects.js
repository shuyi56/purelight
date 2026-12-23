'use strict';
// WHAT EACH WORLD IS MADE OF. One card for each effect and one list for each world. Used by the page (view.js asks FX.on) and by effects_check.cjs, which stops the build on a list that cannot work.
// A card says what an effect
//   gives   quantities no other effect in the same world may give
//   needs   its causes: without every one of them it is left out, and the page says which was missing
//   uses    quantities it reads if they are there, and does without if not
//   bound   a place where the land itself ends the problem (a shore, a ledge): where the land has it, this effect cannot be left out
//   solver  effects that push back on each other are one solve, and carry the same name here
//   files   what is fetched for it alone
//   later   quantities read from the year before: what they close is a loop in time, not one solve
//   fixed   not separable in the page yet: always on, whatever the list says
const FX=(()=>{
const CARDS={
 sun:      {gives:['sunlight','skylight'],needs:['day','hour'],uses:['cloud'],fixed:1},
 air:      {gives:['cloud','rain','wind','storm water','charge'],needs:['day','hour','warmth','yearly rain','ground','warmth of the day'],fixed:1},
 lightning:{gives:['flash'],needs:['charge'],fixed:1},
 year:     {gives:['leaf season','snow','warmth of the day'],needs:['day','warmth','yearly rain'],fixed:1},
 trees:    {gives:['shade','runoff'],needs:['warmth','yearly rain','ground'],uses:['leaf season','wind','snow'],fixed:1},
 gaps:     {gives:['shade in gaps'],needs:['shade'],uses:['leaf season','grass']},
 grass:    {gives:['grass'],needs:['warmth','yearly rain','shade'],uses:['water level','days under water','river pull','snow','warmth of the day','wind']},
 flowers:  {gives:['flowers'],needs:['warmth'],uses:['shade','days under water','river pull','warmth of the day','snow','wind']},
 seep:     {gives:['seeping water'],needs:['warmth','yearly rain','ground'],uses:['spray','moss'],fixed:1},
 // its table (moss/bake.py) already holds the dew, mist and rain of the land's own year, so it must not ask for them again. Seep on rock feeds moss only where it comes out, at cracks and between layers; the page does not know those places yet, so moss does not hear it
 moss:     {gives:['moss'],needs:['warmth','yearly rain','shade'],uses:['water level','days under water','river pull','spray','snow','grass']},
 river:    {gives:['water level','river pull','days under water','air in water'],needs:['riverbed','runoff'],uses:['storm water','falling water'],solver:'river'},
 flood:    {gives:['water level','river pull','days under water','reeds'],needs:['plain','day'],uses:['wind','yearly rain','shade'],bound:'plain'},
 fall:     {gives:['falling water','pool waves'],needs:['ledge','water level'],uses:['wind','rain'],bound:'ledge',solver:'river'},
 spray:    {gives:['spray'],needs:['falling water'],uses:['wind']},
 sea:      {gives:['sea water'],needs:['shore','day','warmth','sunlight'],uses:['wind','cloud'],bound:'shore'},
 reef:     {gives:['coral'],needs:['sea water','warmth','sunlight'],files:['coral.json']},
 bounce:   {gives:['light off the ground'],needs:['sunlight','skylight','ground'],uses:['moss','shade','leaf season'],fixed:1},
 eye:      {gives:['picture'],needs:['sunlight','skylight'],uses:['flash','light off the ground','cloud','shade','leaf season'],fixed:1},
 sound:    {gives:['sound'],needs:['wind'],uses:['rain','charge','shade','leaf season','water level','falling water','sea water'],fixed:1},
 "petals":{"gives":["petal fall"],"needs":["blossom","wind","day","sunlight","skylight"],"uses":["water level","shade","river pull"]},
 "rainbow":{"gives":["bow"],"needs":["sunlight","rain"],"uses":[]},
 "sakura":{"gives":["blossom"],"needs":["sunlight","skylight","day","warmth"],"uses":["wind","cloud","shade","warmth of the day"]},
 "visitors":{"gives":["flower visits"],"needs":["blossom","day","hour"],"uses":["warmth of the day","rain","wind","sunlight","skylight","shade"]},
 "walker":{"gives":["steps","breath"],"needs":["ground"],"uses":["shade","leaf season","water level","sunlight","skylight"]}};
// what each quantity is counted in. One name is one quantity: two effects that mean different things need two names
const UNITS={'air in water':'share of the water that is bubbles, mean over the depth, 0 to 1',
 day:'day of the year',hour:'h',warmth:'mean of the year, C','yearly rain':'m a year',ground:'height, m',riverbed:'line, m',shore:'height 0 m',ledge:'place, m',
 sunlight:'light on a white wall that faces it, 1 is about 1/2.75 of full sun',skylight:'as sunlight, on level ground',cloud:'share of sky, 0 to 1',rain:'mm/h',wind:'m/s','storm water':'share over the usual flow',charge:'lightning in waiting',flash:'light, for ms',
 'leaf season':'share of leaves up, 0 to 1','warmth of the day':'C',snow:'depth, m',shade:'share of open sky, 0 to 1','shade in gaps':'share of the light round it',runoff:'m3/s',grass:'leaf area, m2/m2',flowers:'plants a square metre','seeping water':'mm/day',moss:'g/m2',
 'water level':'height, m','river pull':'Pa at the fullest flow','days under water':'days a year','falling water':'m3/s','pool waves':'height, m',spray:'mm/day','sea water':'height, m',coral:'share of bed, 0 to 1',
 'light off the ground':'as sunlight',picture:'light on the screen',sound:'W/m2 in 8 bands',
 plain:'low ground that a big river can flood',reeds:'where reeds, sedge and lilies stand, and how tall',
 "petal fall":"petals that let go in all the trees, a second",
 "bow":"light added along a line of sight, in units of the sun's light on a white wall",
 "blossom":"share of the cherry flowers that are open, 0 to 1",
 "flower visits":"visits to one open flower in a day",
 "steps":"a second",
 "breath":"l/min"};
// what every world has whatever its water; one giver of 'water level' goes on top: the river, or something that takes its place (patch161.py says what that has to bring)
const LAND=['sun','air','lightning','year','trees','gaps','grass','flowers','seep','moss','bounce','eye','sound','walker'],INLAND=[...LAND,'river'];
const SCENES={
 isle:[...INLAND,'fall','spray','sea','reef'],
 tropics:[...INLAND,'sea','reef'],
 wetvolcano:[...INLAND,'fall','spray','sea','reef'],dryvolcano:[...INLAND,'sea'],redisle:[...INLAND,'sea'],chalkisle:[...INLAND,'sea'],arccoast:[...INLAND,'sea','sakura','petals','visitors'],
 wetland:[...LAND,'flood'],watergarden:[...LAND,'flood'],forest:INLAND,grassland:INLAND,steppe:INLAND,tundra:INLAND};
// what the land and the sliders bring by themselves
const landGives=land=>['day','hour','warmth','yearly rain','ground','riverbed',...(land.sea?['shore']:[]),...(land.fall?['ledge']:[]),...(land.flood?['plain']:[])];
// from a list to what runs. wrong: what the world should be told
function plan(list,land,cards=CARDS){const have=landGives(land),wrong=[],on=new Set();
 for(const n of list)if(cards[n])on.add(n);else wrong.push('There is no effect called '+n+'.');
 for(const n in cards)if(!on.has(n)){if(cards[n].fixed){on.add(n);wrong.push(n+' cannot be left out yet, so it stays.')}else if(have.includes(cards[n].bound)){on.add(n);wrong.push('This land has a '+cards[n].bound+', so '+n+' stays.')}}
 for(let again=true;again;){again=false;for(const n of on)for(const q of[...cards[n].needs,...(cards[n].uses||[]),...(cards[n].later||[]),...cards[n].gives])if(!UNITS[q]&&!wrong.some(w=>w.includes('"'+q+'"')))wrong.push('"'+q+'" ('+n+') has no unit. Is the name right?');const all=new Set([...have,...[...on].flatMap(n=>cards[n].gives)]);for(const n of on){const miss=cards[n].needs.filter(q=>!all.has(q));if(miss.length){on.delete(n);again=true;wrong.push(n+' is left out: nothing here gives '+miss.join(' or ')+'.');break}}}
 const by={};for(const n of on)for(const q of cards[n].gives)(by[q]??=[]).push(n);for(const q in by)if(by[q].length>1)wrong.push(by[q].join(' and ')+' both give '+q+'. Pick one.');
 // effects that reach each other both ways, by any road, are one solve
 const next=n=>[...on].filter(m=>[...cards[m].needs,...(cards[m].uses||[])].some(q=>cards[n].gives.includes(q))),reach={};for(const n of on){const s=new Set(),todo=next(n);while(todo.length){const m=todo.pop();if(!s.has(m)){s.add(m);todo.push(...next(m))}}reach[n]=s}
 const loops=[];for(const n of on)if(reach[n].has(n)&&!loops.some(l=>l.includes(n)))loops.push([...on].filter(m=>m===n||reach[n].has(m)&&reach[m].has(n)));
 for(const l of loops)if(!cards[l[0]].solver||l.some(n=>cards[n].solver!==cards[l[0]].solver))wrong.push(l.join(', ')+' push on each other but are not solved together.');
 return{have,on,wrong,loops,files:[...on].flatMap(n=>cards[n].files||[])}}
let now=null;
// a world without a list gets all that its land can carry
return{CARDS,SCENES,UNITS,plan,landGives,start(name,land){const all=Object.keys(CARDS),can=n=>!CARDS[n].bound||landGives(land).includes(CARDS[n].bound),list=SCENES[name]||[...plan(all.filter(can),land).on];now=plan(list,land);for(const w of now.wrong)console.warn(name+': '+w);return now},on:n=>{if(!CARDS[n])throw Error('No effect called '+n);return now.on.has(n)},now:()=>now,giver:q=>[...now.on].find(n=>CARDS[n].gives.includes(q))}})();
