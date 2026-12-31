'use strict';
// Which land this is, and its files. A new world is a new land: the page starts afresh on it, keeping only the day and the hour. The address keeps the land's name alone; the day and hour wait in this browser until the next start. The rest of the page (sound.js, view.js) is started once its ground is here.
{
const CODE=self.CODE=new URL('.',document.currentScript.src).href; // the scripts lie beside this one; the land's files lie beside the page
const NAMES=['isle','forest','grassland','wetland','watergarden','steppe','tundra','tropics','wetvolcano','dryvolcano','redisle','chalkisle','arccoast'],$=i=>document.getElementById(i),kept=()=>{try{const k=(sessionStorage.getItem('land')||'').split(' ');sessionStorage.removeItem('land');return k}catch{return[]}},[last,day,hour]=kept(),before=(()=>{try{return localStorage.getItem('garden land')}catch{return null}})(),name=[last,location.hash.slice(1),before,NAMES[0]].find(n=>NAMES.includes(n)),dir='lands/'+name+'/';
const go=n=>{if(n===name)return;$('load').hidden=false;$('msg').textContent='Growing another land';try{sessionStorage.setItem('land',[n,$('month').value,$('hour').value].join(' '))}catch{}location.hash=n;location.reload()};
// everything the land needs is asked for now, all at once. PRE keeps what is on its way: view.js takes it from there
try{localStorage.setItem('garden land',name)}catch{}
const PRE=self.PRE={carried:!!day,get:{},img:{}},ask=u=>PRE.get[u]=fetch(u),pic=u=>PRE.img[u]=new Promise((r,x)=>{const i=new Image();i.onload=()=>r(i);i.onerror=x;i.src=u});
for(const u of['effects.js','sound.js','air.js','eddies.js','view.js']){const l=document.createElement('link');l.rel='preload';l.as='script';l.href=CODE+u;document.head.append(l)}
const pack_=ask(dir+'pack.json');for(const u of['clim.json','rills.json','forces.json'])ask(u==='clim.json'?dir+u:u);for(const u of[dir+'near.jpg',dir+'far.jpg',dir+'light.png','leaf.png','bark.webp','stones.png'])pic(u);
if(name!=='watergarden'){ask(dir+'hills.bin.png');ask(dir+'hills-trees.bin.png');pic(dir+'hills.jpg')}
if(name==='isle'){for(const u of['wall.bin.png','surf.bin.png'])ask(dir+u);for(const u of['fine.png','near.jpg','lit.jpg'])pic(dir+'hills.'+u)}if(name==='wetland')pic(dir+'hills.sill.webp');
for(const o of[PRE.get,PRE.img])for(const u in o)o[u].catch(()=>{});
const script=u=>new Promise((r,x)=>{const s=document.createElement('script');s.onload=r;s.onerror=()=>x(Error('A part of the page did not arrive.'));s.src=CODE+u;document.body.append(s)});
(async()=>{const r=await pack_;if(!r.ok)throw Error('The land did not arrive ('+r.status+').');const rd=r.body.getReader(),part=[];let got=0;for(;;){const{done,value}=await rd.read();if(done)break;part.push(value);got+=value.length;$('msg').textContent='Loading the land: '+(got/1e6).toFixed(1)+' MB'}
 const pack=JSON.parse(await new Blob(part).text());self.LAND={...pack.land,dir,pack,go};
 $('warm').step=.1;$('wet').step=.01;$('wet').max=Math.max(3.02,LAND.rain);$('wet').value=LAND.rain;$('warm').value=LAND.warm;if(day)$('month').value=day;if(hour)$('hour').value=hour;
 await script('effects.js');FX.start(name,{sea:LAND.sea,fall:!pack.fall.none,flood:!!pack.flood});await script('sound.js');await script('air.js');await script('eddies.js');await EDDIES.open();await script('view.js')})().catch(e=>{console.error(e);$('msg').textContent=e.message})
}
