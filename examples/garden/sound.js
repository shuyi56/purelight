// The island heard from where you stand, made live from the same sliders and the same gusts that move the trees.
// Wind, leaves, rain and sea are all noise, so together they are eight loudness numbers for each ear, from 63 Hz to 8 kHz. Drops, bubbles and thunder have shapes of their own.
// Measured: leaves about 65 dBA at 1 m/s and 1.5 dB more per m/s; rain among trees 52.2 dB at 1.9 mm/h; wind in an open ear 84.9 dB at 4.5 m/s; a flash makes about 1 MW of sound.
// The river: a millionth of the power it loses at each place leaves as sound (guessed; a built fall 1 m high gives about 1e-5 close by, worked out from Galbrun and Ali's levels), pitched by the bubbles that power makes: a bubble of radius r rings at 3.26/r Hz (Minnaert), and their sizes follow breaking waves (Deane and Stokes 2002).
// Hills screen the river and leaves thin it on the way (ISO 9613-2).
// Guessed: how loud the sea is, how loud bare twigs are, and the balance between a forest and the speaker it is played on.
const SOUND=(()=>{
const B=[63,125,250,500,1000,2000,4000,8000],LEAFY=[0,.005,.02,.12,.38,.34,.12,.01],TWIG=[.02,.05,.13,.30,.30,.14,.05,.01],EAR=[.57,.2,.12,.06,.03,.012,.006,.002],RAIN=[0,.02,.10,.42,.32,.10,.035,.005],SEA=[.10,.15,.2,.22,.17,.10,.05,.01];
const p10=d=>Math.pow(10,d/10),db=p=>10*Math.log10(Math.max(p,1e-9)),R=44100;
let ac=null,on=false,out,bank=[],stream,drops,worker=null,timer=0,job=0,loud=0;
// iPads and iPhones mute sound made by a page while the silent switch is on, unless the page says it is playing something; older ones need a silent clip playing too. All of it has to start inside the tap.
let quiet=null;function wake(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
 if(!navigator.audioSession&&(/iP(ad|hone|od)/.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.userAgent)||self.AS_IPAD)){if(!quiet){const n=4000,d=new DataView(new ArrayBuffer(44+n)),w=(o,s)=>[...s].forEach((c,i)=>d.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');d.setUint32(4,36+n,true);w(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,8000,true);d.setUint32(28,8000,true);d.setUint16(32,1,true);d.setUint16(34,8,true);w(36,'data');d.setUint32(40,n,true);for(let i=0;i<n;i++)d.setUint8(44+i,128);quiet=new Audio(URL.createObjectURL(new Blob([d.buffer],{type:'audio/wav'})));quiet.loop=true;quiet.setAttribute('playsinline','');quiet.disableRemotePlayback=true}const p=quiet.play();if(p)p.catch(()=>{})}
 if(ac&&ac.state!=='running'){const p=ac.resume();if(p)p.catch(()=>{})}}
// loops of single rings: drops on leaves, bubbles in a stream
function rings(secs,count,pick){const n=secs*R,b=ac.createBuffer(2,n,R),L=b.getChannelData(0),Q=b.getChannelData(1);let e=0;for(let i=0;i<count;i++){const[f,d,a,rise]=pick(),i0=Math.random()*n|0,m=Math.min(n,d*7*R|0),pan=Math.random()-.5,l=a*Math.sqrt(.5-.8*pan),q=a*Math.sqrt(.5+.8*pan),w=6.2832*f/R;for(let j=0;j<m;j++){const u=j/R,v=Math.sin(w*j*(1+rise*u))*Math.exp(-u/d)*Math.min(1,j/12),k=(i0+j)%n;L[k]+=v*l;Q[k]+=v*q}}
 for(let i=0;i<n;i++)e+=L[i]*L[i]+Q[i]*Q[i];e=1/Math.sqrt(e/n/2);for(let i=0;i<n;i++){L[i]*=e;Q[i]*=e}return b}
const loop=b=>{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g).connect(out);s.start();return g.gain};
const nor=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(6.2832*Math.random());
function build(){out=ac.createGain();out.gain.value=0;const l=ac.createDynamicsCompressor();l.threshold.value=-4;l.ratio.value=20;l.attack.value=.003;const soft=ac.createWaveShaper(),cv=new Float32Array(1025);for(let i=0;i<1025;i++)cv[i]=Math.tanh((i/512-1)*1.6)/1.0*.92;soft.curve=cv;const pre=ac.createGain();pre.gain.value=.625;out.connect(l).connect(pre).connect(soft).connect(ac.destination);
 const n=11*R,b=ac.createBuffer(2,n,R);for(let c=0;c<2;c++){const x=b.getChannelData(c);for(let i=0;i<n;i++)x[i]=Math.random()*2-1}const s=ac.createBufferSource();s.buffer=b;s.loop=true;const sp=ac.createChannelSplitter(2),me=ac.createChannelMerger(2);s.connect(sp);me.connect(out);
 bank=[0,1].map(c=>B.map(f=>{const q=ac.createBiquadFilter(),g=ac.createGain();q.type='bandpass';q.frequency.value=f;q.Q.value=1.41;g.gain.value=0;sp.connect(q,c);q.connect(g);g.connect(me,0,c);g.gain.unit=1/Math.sqrt(1/3*(1.5708*f/1.41)/(R/2));return g.gain}));s.start();
 drops=loop(rings(7,2600,()=>{const f=500*Math.pow(11,Math.random());return[f,1.2/f,Math.exp(.8*nor())/Math.max(.35,2.5*Math.sqrt(Math.random()))*Math.pow(1e3/f,.6),0]}));
 stream=loop(rings(9,5200,()=>{const f=350*Math.pow(9,Math.random());return[f,5/f,Math.exp(.7*nor())*Math.pow(1e3/f,.8),1.5*Math.random()]}));
 fetch('storm.js').then(r=>r.text()).then(t=>{const u=URL.createObjectURL(new Blob([t+';onmessage=e=>{const a=stormSound(e.data.r);postMessage({job:e.data.job,a},[a.left.buffer,a.right.buffer])}'],{type:'text/javascript'}));worker=new Worker(u);worker.onmessage=e=>{roll(e.data.job,e.data.a)}}).catch(e=>console.log('no thunder: '+e.message))}
// each flash the air makes is worked out as it leaves, and joined partway if that took longer than the sound did to arrive
function thunder(km,deg){if(!on||!worker||km>15)return;km=Math.max(.15,km);const id=++job;waits.set(id,{km,t:ac.currentTime});worker.postMessage({job:id,r:{seed:id*7919+(km*1e4|0),secs:Math.ceil(km/.337+22),rain:[0,0],strikes:[[.02,km,(deg%360+360)%360]],sky:Array(36).fill(22)}})}
const waits=new Map();function roll(id,a){const w=waits.get(id);waits.delete(id);if(!w||!on)return;const t=ac.currentTime,b=ac.createBuffer(2,a.left.length,R);b.getChannelData(0).set(a.left);b.getChannelData(1).set(a.right);const s=ac.createBufferSource(),g=ac.createGain(),top=Math.max(...a.level);s.buffer=b;g.gain.value=5*p10((loud+.3*Math.max(0,top-loud))/2);s.connect(g).connect(out);s.start(t+.02,t-w.t)}
function step(){if(!on)return;const e=SOUND.here();const pw=[0,1].map(c=>B.map(()=>0));let sum=0;
 for(let c=0;c<2;c++){const g=e.gust[c],w=e.wind*g,add=(d,s)=>{const p=p10(d);sum+=p/2;for(let k=0;k<8;k++)pw[c][k]+=p*s[k]};
  if(e.breath)add(e.breath.l,e.breath.in?[0,.01,.04,.13,.27,.3,.17,.08]:[0,.03,.11,.26,.32,.19,.07,.02]);
  if(e.wind>.2){const up=w>3.5?50:25,far=-10*Math.log10(1+(e.above/25)**2);if(e.trees>.02){const l=65.25+1.5*(e.wind-1)+up*Math.log10(g)+10*Math.log10(e.trees)+far+Math.min(0,20*Math.log10(e.wind/2));add(l+10*Math.log10(Math.max(.001,e.leafy)),LEAFY);add(l-13,TWIG)}
   add(84.9+45.5*Math.log10(Math.max(.02,w*e.head/4.47))-12,EAR)}
  if(e.rain>0)add(52.2+10*Math.log10(e.rain/1.9)+far0(e),RAIN);
  for(let k=0;k<8;k++){const p=e.water[c][k];pw[c][k]+=p;sum+=p/2}
  if(e.sea<1500)add(66+10*Math.log10(.2+e.wind/6)-10*Math.log10(Math.max(12,e.sea)/12)-e.sea*.006+4*Math.sin(e.t*6.283/(2+.6*e.wind)+c*.5),SEA)}
 const st=.5*(e.water[0][2]+e.water[0][3]+e.water[0][4]+e.water[1][2]+e.water[1][3]+e.water[1][4])*.35,dr=e.rain>0?p10(49+10*Math.log10(e.rain/1.9)+far0(e)):0;sum+=dr;
 const lv=db(sum);loud=lv;const m=Math.pow(10,(-28+.6*(lv-70)-lv)/20),t=ac.currentTime;out.gain.setTargetAtTime(m,t,.6);
 for(let c=0;c<2;c++)for(let k=0;k<8;k++)bank[c][k].setTargetAtTime(Math.sqrt(pw[c][k])*bank[c][k].unit,t,.12);stream.setTargetAtTime(Math.sqrt(st),t,.3);drops.setTargetAtTime(Math.sqrt(dr),t,.3)}
const far0=e=>-10*Math.log10(1+(e.above/60)**2);
// one footfall, x as heard at the ear, a strength in the page's own units
function foot(x,a,pan){if(!on||!ac)return;const b=ac.createBuffer(1,x.length,R),s=ac.createBufferSource(),g=ac.createGain();b.getChannelData(0).set(x);s.buffer=b;g.gain.value=a;s.connect(g);if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p).connect(out)}else g.connect(out);s.start()}
return{thunder,foot,here:null,level:()=>loud,ctx:()=>ac,
 set(v){on=v;if(v){const made=!ac;if(made)ac=new(window.AudioContext||window.webkitAudioContext)();wake();if(made)build()}clearInterval(timer);if(!ac)return;if(v){timer=setInterval(step,100);step()}else{out.gain.setTargetAtTime(0,ac.currentTime,.1);setTimeout(()=>{if(!on){ac.suspend();if(quiet)quiet.pause()}},500)}},wake,get on(){return on}}})();
document.addEventListener('visibilitychange',()=>{const a=SOUND.ctx();if(a&&SOUND.on)document.hidden?a.suspend():SOUND.wake()});
// a call, another app or a locked screen can stop it; the next touch brings it back
for(const k of['touchend','click'])document.addEventListener(k,()=>{const a=SOUND.ctx();if(a&&SOUND.on&&a.state!=='running')SOUND.wake()},{passive:true});
